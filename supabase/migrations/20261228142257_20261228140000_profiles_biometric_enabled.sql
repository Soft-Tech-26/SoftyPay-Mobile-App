/*
# Per-account fingerprint login preference

1. Plain-English summary
Softypay is multi-user: each account decides separately whether fingerprint
login is enabled. That choice is stored on the user's profile row in the
database (like their other account settings), while the actual fingerprint
stays on the phone — the database never sees biometric data. When the flag is
on, the app offers fingerprint login for that account on this device.

2. Changes
- `profiles`: new `biometric_enabled` boolean column (default false).
- New SECURITY DEFINER function `set_own_biometric_enabled(boolean)` so the
  signed-in user can flip ONLY their own flag.
- Column SELECT grant for authenticated users.

3. Security
- The function updates the row matching auth.uid() only; a caller cannot change
  another account's flag.
- No biometric data is stored anywhere in the database.
*/

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS biometric_enabled boolean NOT NULL DEFAULT false;

GRANT SELECT (biometric_enabled) ON public.profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.set_own_biometric_enabled(p_enabled boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET biometric_enabled = p_enabled
  WHERE id = auth.uid();
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_own_biometric_enabled(boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_own_biometric_enabled(boolean) TO authenticated;