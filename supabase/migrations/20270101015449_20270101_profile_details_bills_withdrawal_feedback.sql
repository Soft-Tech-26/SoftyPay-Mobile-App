/*
# Profile details, bill payments, withdrawals, account-number transfers, feedback

1. Schema changes (additive only)
- `profiles` gains optional detail columns: gender, date_of_birth, address,
  avatar_url. No existing column is altered or removed.
- New table `feedback` for user suggestions (insert-only for users).

2. Security
- `profiles` column grants: clients can read only the display columns. Writes
  go through `update_own_profile_details`, which scopes every write to
  `auth.uid()` and never touches identity_verified, biometric_enabled or
  account_type.
- `pay_own_bill` debits the caller's wallet for airtime/data/TV/electricity and
  records a payment transaction. Server-side amount bounds and balance check.
- `request_own_withdrawal` debits the caller's wallet and records a pending
  transfer_out to their bank account. Server-side validation of account number
  and bounds.
- `transfer_own_funds` now resolves the recipient by email OR by 10-digit
  Softypay account number (virtual account), so users can send with either.
- `feedback`: RLS on; users insert their own rows and read only their own.

3. Important Notes
- Wallet balances can never go negative (existing balance >= 0 check holds).
- No data is deleted; all changes are additive or function redefinitions.
*/

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS gender text NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS date_of_birth text NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS address text NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url text;

GRANT SELECT (
  id, first_name, last_name, email, phone, account_type,
  identity_verified, biometric_enabled, gender, date_of_birth, address, avatar_url
) ON public.profiles TO authenticated;

CREATE TABLE IF NOT EXISTS public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own feedback" ON public.feedback;
CREATE POLICY "Users can read own feedback"
ON public.feedback FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can write own feedback" ON public.feedback;
CREATE POLICY "Users can write own feedback"
ON public.feedback FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id AND length(trim(message)) BETWEEN 5 AND 2000);

GRANT SELECT, INSERT ON public.feedback TO authenticated;

CREATE OR REPLACE FUNCTION public.update_own_profile_details(
  p_first_name text,
  p_last_name text,
  p_phone text,
  p_gender text,
  p_date_of_birth text,
  p_address text,
  p_avatar_url text
)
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
  SET first_name = left(trim(coalesce(p_first_name, first_name)), 60),
      last_name = left(trim(coalesce(p_last_name, last_name)), 60),
      phone = left(trim(coalesce(p_phone, phone)), 20),
      gender = left(trim(coalesce(p_gender, gender)), 20),
      date_of_birth = left(trim(coalesce(p_date_of_birth, date_of_birth)), 20),
      address = left(trim(coalesce(p_address, address)), 200),
      avatar_url = CASE WHEN p_avatar_url IS NULL THEN avatar_url ELSE left(p_avatar_url, 500000) END
  WHERE id = auth.uid();
END;
$$;

CREATE OR REPLACE FUNCTION public.pay_own_bill(
  p_kind text,
  p_target text,
  p_amount numeric
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_kind NOT IN ('airtime', 'data', 'tv', 'electricity') THEN
    RAISE EXCEPTION 'Choose a valid bill type.';
  END IF;
  IF p_amount IS NULL OR p_amount < 50 OR p_amount > 1000000 THEN
    RAISE EXCEPTION 'Enter an amount between 50 and 1,000,000 naira.';
  END IF;
  IF p_target IS NULL OR length(btrim(p_target)) < 5 THEN
    RAISE EXCEPTION 'Enter the valid number or ID for this bill.';
  END IF;

  UPDATE public.wallets
  SET balance = balance - p_amount, updated_at = now()
  WHERE user_id = v_user AND balance >= p_amount;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Not enough balance in your wallet.';
  END IF;

  INSERT INTO public.transactions (user_id, type, amount, status, method, counterparty_name, note, reference)
  VALUES (
    v_user,
    'payment',
    p_amount,
    'successful',
    p_kind,
    CASE p_kind
      WHEN 'airtime' THEN 'Airtime purchase'
      WHEN 'data' THEN 'Data purchase'
      WHEN 'tv' THEN 'TV subscription'
      ELSE 'Electricity bill'
    END,
    btrim(p_target),
    'bill-' || v_user || '-' || floor(extract(epoch from now()) * 1000)::bigint
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.request_own_withdrawal(
  p_bank_name text,
  p_bank_code text,
  p_account_number text,
  p_account_name text,
  p_amount numeric
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_amount IS NULL OR p_amount < 500 OR p_amount > 10000000 THEN
    RAISE EXCEPTION 'Withdraw between 500 and 10,000,000 naira.';
  END IF;
  IF p_account_number IS NULL OR p_account_number !~ '^\d{10}$' THEN
    RAISE EXCEPTION 'Enter a valid 10-digit bank account number.';
  END IF;
  IF p_bank_name IS NULL OR length(btrim(p_bank_name)) = 0 THEN
    RAISE EXCEPTION 'Choose a bank.';
  END IF;

  UPDATE public.wallets
  SET balance = balance - p_amount, updated_at = now()
  WHERE user_id = v_user AND balance >= p_amount;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Not enough balance in your wallet.';
  END IF;

  INSERT INTO public.transactions (user_id, type, amount, status, method, counterparty_name, counterparty_email, note, reference)
  VALUES (
    v_user,
    'transfer_out',
    p_amount,
    'pending',
    'withdrawal',
    left(trim(coalesce(p_account_name, '')), 120),
    left(trim(p_bank_name), 60),
    'Withdrawal to ' || left(trim(p_bank_name), 60) || ' · ' || p_account_number,
    'wd-' || v_user || '-' || floor(extract(epoch from now()) * 1000)::bigint
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.transfer_own_funds(p_recipient text, p_amount numeric, p_note text DEFAULT ''::text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sender uuid := auth.uid();
  v_recipient_id uuid;
  v_recipient_name text;
  v_recipient_email text;
  v_sender_name text;
  v_sender_email text;
BEGIN
  IF v_sender IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_amount IS NULL OR p_amount < 100 OR p_amount > 10000000 THEN
    RAISE EXCEPTION 'Send between 100 and 10,000,000 naira.';
  END IF;
  IF p_recipient IS NULL OR btrim(p_recipient) = '' THEN
    RAISE EXCEPTION 'Enter the recipient account number or email.';
  END IF;

  IF btrim(p_recipient) ~ '^\d{10}$' THEN
    SELECT va.user_id, pr.first_name || ' ' || pr.last_name, lower(pr.email)
    INTO v_recipient_id, v_recipient_name, v_recipient_email
    FROM public.virtual_accounts va
    JOIN public.profiles pr ON pr.id = va.user_id
    WHERE va.account_number = btrim(p_recipient)
      AND va.assigned = true
      AND va.active = true;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'No Softypay account uses that account number.';
    END IF;
  ELSE
    SELECT id, first_name || ' ' || last_name, lower(email)
    INTO v_recipient_id, v_recipient_name, v_recipient_email
    FROM public.profiles
    WHERE lower(email) = lower(btrim(p_recipient));
    IF NOT FOUND THEN
      RAISE EXCEPTION 'No Softypay account uses that email.';
    END IF;
  END IF;

  IF v_recipient_id = v_sender THEN
    RAISE EXCEPTION 'You cannot send money to yourself.';
  END IF;

  SELECT first_name || ' ' || last_name, lower(email)
  INTO v_sender_name, v_sender_email
  FROM public.profiles
  WHERE id = v_sender;

  UPDATE public.wallets
  SET balance = balance - p_amount, updated_at = now()
  WHERE user_id = v_sender AND balance >= p_amount;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Not enough balance in your wallet.';
  END IF;

  UPDATE public.wallets
  SET balance = balance + p_amount, updated_at = now()
  WHERE user_id = v_recipient_id;

  INSERT INTO public.transactions (user_id, type, amount, status, method, counterparty_name, counterparty_email, note)
  VALUES (v_sender, 'transfer_out', p_amount, 'successful', 'transfer', v_recipient_name, v_recipient_email, p_note);

  INSERT INTO public.transactions (user_id, type, amount, status, method, counterparty_name, counterparty_email, note)
  VALUES (v_recipient_id, 'transfer_in', p_amount, 'successful', 'transfer', v_sender_name, v_sender_email, p_note);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.update_own_profile_details(text, text, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_own_profile_details(text, text, text, text, text, text, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.pay_own_bill(text, text, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pay_own_bill(text, text, numeric) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.request_own_withdrawal(text, text, text, text, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_own_withdrawal(text, text, text, text, numeric) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.transfer_own_funds(text, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transfer_own_funds(text, numeric, text) TO authenticated;