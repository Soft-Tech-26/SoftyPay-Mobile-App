/*
# Per-account biometric device bindings

1. New Tables
- `biometric_devices` records which of a user's devices have fingerprint login
  enabled for that account.
- `user_id` is filled from `auth.uid()`; it is never client-supplied.
- `device_key` matches the device session identifier for this installation.
- `enabled` is the binding state.
- `credential_reference` names the kind of local secure credential; no biometric
  data or token material is ever stored here.
- `created_at` / `updated_at` timestamps.

2. Security
- Row-level security is enabled; users read only their own bindings.
- Writes go through the security-definer functions below, which derive the
  owner from `auth.uid()` and use a fixed search path.

3. Functions
- `link_own_biometric_device` enables or refreshes the caller's binding.
- `unlink_own_biometric_device` disables the caller's binding for a device.

4. Important Notes
- Existing tables and flows are unchanged; `profiles.biometric_enabled` remains
  the account-level preference.
*/

CREATE TABLE IF NOT EXISTS public.biometric_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  device_key text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  credential_reference text NOT NULL DEFAULT 'secure_store_unlock_token',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, device_key)
);

ALTER TABLE public.biometric_devices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own biometric devices" ON public.biometric_devices;
CREATE POLICY "Users can view own biometric devices"
ON public.biometric_devices FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

GRANT SELECT ON public.biometric_devices TO authenticated;

CREATE OR REPLACE FUNCTION public.link_own_biometric_device(p_device_key text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_device_key IS NULL OR length(trim(p_device_key)) < 8 THEN
    RAISE EXCEPTION 'Invalid device key';
  END IF;

  INSERT INTO public.biometric_devices (user_id, device_key, enabled)
  VALUES (auth.uid(), trim(p_device_key), true)
  ON CONFLICT (user_id, device_key)
  DO UPDATE SET enabled = true, updated_at = now();
END;
$$;

CREATE OR REPLACE FUNCTION public.unlink_own_biometric_device(p_device_key text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_device_key IS NULL OR length(trim(p_device_key)) < 8 THEN
    RAISE EXCEPTION 'Invalid device key';
  END IF;

  UPDATE public.biometric_devices
  SET enabled = false, updated_at = now()
  WHERE user_id = auth.uid()
    AND device_key = trim(p_device_key);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.link_own_biometric_device(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.link_own_biometric_device(text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.unlink_own_biometric_device(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.unlink_own_biometric_device(text) TO authenticated;