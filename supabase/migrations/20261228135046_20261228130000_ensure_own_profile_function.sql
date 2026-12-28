/*
# ensure_own_profile: complete registration data for older accounts

1. Plain-English summary
Some Softypay accounts were created before the profiles and wallets tables were
added. Those users sign in and see no name, phone, or balance. This function
lets a signed-in user fill in their OWN missing profile and wallet rows using
the signup metadata (full name, phone, account type) that was already stored on
their auth account at registration. It never lets anyone touch another user's
rows and never changes existing data.

2. Changes
- New SECURITY DEFINER function public.ensure_own_profile().
- Grants: EXECUTE for authenticated users only; revoked from anon and PUBLIC.

3. Security
- The user id comes from auth.uid(), never from a parameter, so a caller can
  only ever complete their own account.
- Inserts are ON CONFLICT DO NOTHING: the function cannot overwrite an existing
  profile or wallet, so client calls cannot tamper with real data.
- account_type is re-validated against the allowed values; anything unexpected
  falls back to 'user'.
- search_path is pinned so a caller cannot shadow the referenced tables.
*/

CREATE OR REPLACE FUNCTION public.ensure_own_profile()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user auth.users;
  v_full_name text;
  v_first text;
  v_last text;
  v_type text;
BEGIN
  SELECT * INTO v_user FROM auth.users WHERE id = auth.uid();
  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_full_name := COALESCE(NULLIF(TRIM(v_user.raw_user_meta_data->>'full_name'), ''), '');
  v_first := split_part(v_full_name, ' ', 1);
  v_last := NULLIF(TRIM(substring(v_full_name FROM position(' ' in v_full_name) + 1)), '');
  IF v_last IS NULL OR v_last = '' THEN
    v_last := v_first;
  END IF;

  v_type := COALESCE(v_user.raw_user_meta_data->>'account_type', 'user');
  IF v_type NOT IN ('user', 'transporter') THEN
    v_type := 'user';
  END IF;

  INSERT INTO public.profiles (id, first_name, last_name, email, phone, account_type)
  VALUES (
    v_user.id,
    v_first,
    v_last,
    COALESCE(v_user.email, ''),
    COALESCE(NULLIF(v_user.raw_user_meta_data->>'phone', ''), ''),
    v_type
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.wallets (user_id) VALUES (v_user.id)
  ON CONFLICT (user_id) DO NOTHING;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.ensure_own_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_own_profile() TO authenticated;