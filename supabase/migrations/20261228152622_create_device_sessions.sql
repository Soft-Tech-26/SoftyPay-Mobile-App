/*
# Create active device session history

1. New Tables
- `device_sessions` stores a user's signed-in device records.
- `id` is the session record identifier.
- `user_id` is the authenticated owner and is filled from `auth.uid()`.
- `device_key` is an installation-specific identifier used to refresh the same device record.
- `device_name` and `device_type` describe the device shown to the user.
- `login_at` records the first sign-in for the device.
- `last_seen_at` records the latest authenticated app activity.
- `revoked_at` marks a device record as removed.

2. Security
- Row-level security is enabled.
- Authenticated users can select only their own session records.
- Direct writes are blocked by the frontend grants; controlled writes use the security-definer functions below.
- The session functions derive ownership from `auth.uid()`, set a fixed search path, and are not callable by anonymous users.

3. Functions
- `record_own_device_session` creates or refreshes the caller's device record.
- `revoke_own_device_session` removes only a session owned by the caller.

4. Important Notes
- Revocation removes the device from the active list and invalidates the app's local remembered session flow; full server token invalidation remains controlled by Supabase Auth.
- Existing user, wallet, and transaction data is not changed.
*/

CREATE TABLE IF NOT EXISTS public.device_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  device_key text NOT NULL,
  device_name text NOT NULL,
  device_type text NOT NULL,
  login_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  UNIQUE (user_id, device_key)
);

CREATE INDEX IF NOT EXISTS device_sessions_user_last_seen_idx
  ON public.device_sessions (user_id, last_seen_at DESC);

ALTER TABLE public.device_sessions ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.device_sessions TO authenticated;

DROP POLICY IF EXISTS "Users can view own device sessions" ON public.device_sessions;
CREATE POLICY "Users can view own device sessions"
ON public.device_sessions FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own device sessions" ON public.device_sessions;
CREATE POLICY "Users can insert own device sessions"
ON public.device_sessions FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own device sessions" ON public.device_sessions;
CREATE POLICY "Users can update own device sessions"
ON public.device_sessions FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own device sessions" ON public.device_sessions;
CREATE POLICY "Users can delete own device sessions"
ON public.device_sessions FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.record_own_device_session(
  p_device_key text,
  p_device_name text,
  p_device_type text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_device_key IS NULL OR length(trim(p_device_key)) < 8 THEN
    RAISE EXCEPTION 'Invalid device key';
  END IF;
  IF p_device_name IS NULL OR length(trim(p_device_name)) = 0 THEN
    RAISE EXCEPTION 'Invalid device name';
  END IF;

  INSERT INTO public.device_sessions (user_id, device_key, device_name, device_type)
  VALUES (auth.uid(), trim(p_device_key), left(trim(p_device_name), 120), left(trim(coalesce(p_device_type, 'unknown')), 40))
  ON CONFLICT (user_id, device_key)
  DO UPDATE SET
    device_name = EXCLUDED.device_name,
    device_type = EXCLUDED.device_type,
    last_seen_at = now(),
    revoked_at = NULL
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.revoke_own_device_session(p_session_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.device_sessions
  SET revoked_at = now()
  WHERE id = p_session_id
    AND user_id = auth.uid()
    AND revoked_at IS NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_own_device_session(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_own_device_session(text, text, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.revoke_own_device_session(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_own_device_session(uuid) TO authenticated;
