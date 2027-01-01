/*
# Tighten grants + security alert on new device sign-in

1. Plain-English explanation
- The new `notifications` and `biometric_devices` tables were reachable by
  signed-out visitors because Postgres grants every new table to the anon key
  by default. Their policies were already owner-scoped, so no data was exposed;
  this removes the unused anon grants so the tables are authenticated-only.
- `record_own_device_session` (the function the app calls at login to register
  this phone) now also appends a security notification, "New device signed in",
  the first time it sees a device key. The unique index on
  (user_id, reference) keeps repeated logins from the same device quiet.

2. Modified Tables
- none (grants and one function only)

3. Security
- REVOKE the blanket anon grants on `notifications` and `biometric_devices`.
- `record_own_device_session` is replaced with a version that inserts a
  'security' notification row when the device session is new. INSERT on
  notifications is done as the definer (service path), so no extra grant is
  needed for the caller beyond EXECUTE, which stays authenticated-only.
*/

REVOKE ALL ON notifications FROM anon;
REVOKE ALL ON biometric_devices FROM anon;

CREATE OR REPLACE FUNCTION record_own_device_session(
  p_device_key text,
  p_device_name text,
  p_device_type text
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid;
  v_session_id uuid;
  v_is_new boolean;
BEGIN
  v_user := auth.uid();
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'You must be signed in to record a device session';
  END IF;

  SELECT id INTO v_session_id
  FROM device_sessions
  WHERE user_id = v_user AND device_key = p_device_key;

  v_is_new := v_session_id IS NULL;

  IF v_session_id IS NULL THEN
    INSERT INTO device_sessions (user_id, device_key, device_name, device_type)
    VALUES (v_user, p_device_key, p_device_name, p_device_type)
    RETURNING id INTO v_session_id;
  ELSE
    UPDATE device_sessions
    SET device_name = p_device_name,
        device_type = p_device_type,
        last_seen_at = now(),
        revoked_at = NULL
    WHERE id = v_session_id;
  END IF;

  IF v_is_new THEN
    INSERT INTO notifications (user_id, kind, title, body, reference)
    VALUES (
      v_user,
      'security',
      'New device signed in',
      p_device_name || ' was signed in to your Softypay wallet. If this was not you, change your password and remove the device in Device Management.',
      'device:' || v_user::text || ':' || p_device_key
    )
    ON CONFLICT (user_id, reference) WHERE reference IS NOT NULL DO NOTHING;
  END IF;

  RETURN v_session_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION record_own_device_session(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION record_own_device_session(text, text, text) TO authenticated;
