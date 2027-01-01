/*
# Tighten function execute rights and device-session grants

1. Purpose
- The security advisor flagged callable security-definer functions. A trigger
  function must never be callable through the data API, and default privileges
  expose new functions to PUBLIC unless explicitly revoked.

2. Changes
- `handle_new_user` is only ever fired by the auth.users signup trigger; triggers
  do not consult EXECUTE at fire time, so revoking it from every role is safe.
- The six `*_own_*` functions are the app's intentional privileged API: each one
  derives the actor from `auth.uid()` and is granted only to `authenticated`.
  Their execute rights are re-revoked from PUBLIC and `anon` for defense in depth.
- `device_sessions` held blanket client write grants that the app never uses
  (writes go through the security-definer functions). Clients keep SELECT only.
- `set_own_biometric_enabled` now raises when there is no session instead of
  silently updating zero rows.
- `paystack_webhook_events` keeps RLS with no policies on purpose: no client role
  has grants, and the webhook writes through `service_role`, which bypasses RLS.
  A comment documents that intent.

3. Important Notes
- No table data, columns, or types are changed.
- Existing user, wallet, and transaction flows are unaffected.
*/

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.ensure_own_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_own_profile() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.fund_own_wallet(numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fund_own_wallet(numeric, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.transfer_own_funds(text, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transfer_own_funds(text, numeric, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.set_own_biometric_enabled(boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_own_biometric_enabled(boolean) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.record_own_device_session(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_own_device_session(text, text, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.revoke_own_device_session(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_own_device_session(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_own_biometric_enabled(p_enabled boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.profiles
  SET biometric_enabled = p_enabled
  WHERE id = auth.uid();
END;
$$;

REVOKE ALL ON public.device_sessions FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.device_sessions FROM authenticated;
GRANT SELECT ON public.device_sessions TO authenticated;

COMMENT ON TABLE public.paystack_webhook_events IS
  'Paystack webhook audit log. Intentionally has no RLS policies and no grants for anon/authenticated; the edge function writes with service_role, which bypasses RLS. Client roles have no access by design.';