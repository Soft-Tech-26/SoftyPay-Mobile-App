/*
# Transactions, wallet funding, and money transfers

1. Plain-English summary
Every wallet movement is recorded as a transaction row: funding the wallet,
money received, and money sent. Two SECURITY DEFINER functions do the actual
money work server-side: fund_own_wallet credits the signed-in user's wallet and
records the funding; transfer_own_funds moves money between Softypay accounts —
checking the sender really has the balance, debiting them, crediting the
recipient, and writing both sides of the trail in one atomic operation.

2. New tables
- `transactions`
  - id (uuid), user_id (references profiles)
  - type: 'funding' | 'transfer_in' | 'transfer_out' | 'payment'
  - amount (numeric(14,2), always positive; direction comes from the type)
  - currency (default NGN), status (default 'successful')
  - method ('bank_transfer' | 'card' | 'transfer')
  - counterparty_name / counterparty_email, note, reference
  - created_at

3. Security
- RLS on transactions: users SELECT only their own rows; no client writes —
  money changes only through the two functions, which re-check every value
  server-side (amount bounds, balance sufficiency, recipient existence).
- transfer_own_funds debits with a guarded UPDATE (... AND balance >= amount)
  so a concurrent send can never overdraw.
- Functions pin search_path and run as definer; EXECUTE only for authenticated.
*/

CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('funding', 'transfer_in', 'transfer_out', 'payment')),
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'NGN',
  status text NOT NULL DEFAULT 'successful' CHECK (status IN ('pending', 'successful', 'failed')),
  method text,
  counterparty_name text,
  counterparty_email text,
  note text,
  reference text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS transactions_user_created_idx
  ON public.transactions (user_id, created_at DESC);

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.transactions FROM anon, authenticated;
GRANT SELECT (id, user_id, type, amount, currency, status, method, counterparty_name, counterparty_email, note, reference, created_at)
  ON public.transactions TO authenticated;
GRANT SELECT, INSERT ON public.transactions TO service_role;

DROP POLICY IF EXISTS "Users can view own transactions" ON public.transactions;
CREATE POLICY "Users can view own transactions"
ON public.transactions FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.fund_own_wallet(p_amount numeric, p_method text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF p_amount IS NULL OR p_amount < 100 OR p_amount > 10000000 THEN
    RAISE EXCEPTION 'Fund between 100 and 10,000,000 naira.';
  END IF;
  IF p_method NOT IN ('bank_transfer', 'card') THEN
    RAISE EXCEPTION 'Choose a funding method.';
  END IF;

  INSERT INTO public.wallets (user_id) VALUES (v_user) ON CONFLICT (user_id) DO NOTHING;

  UPDATE public.wallets
  SET balance = balance + p_amount, updated_at = now()
  WHERE user_id = v_user;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'We could not find your wallet. Log in again.';
  END IF;

  INSERT INTO public.transactions (user_id, type, amount, status, method, reference)
  VALUES (v_user, 'funding', p_amount, 'successful', p_method, 'fund-' || v_user || '-' || floor(extract(epoch from now()) * 1000)::bigint);
END;
$$;

CREATE OR REPLACE FUNCTION public.transfer_own_funds(p_recipient text, p_amount numeric, p_note text DEFAULT '')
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
  IF p_amount IS NULL OR p_amount < 100 OR p_amount > 10000000 THEN
    RAISE EXCEPTION 'Send between 100 and 10,000,000 naira.';
  END IF;
  IF p_recipient IS NULL OR btrim(p_recipient) = '' THEN
    RAISE EXCEPTION 'Enter the recipient email.';
  END IF;

  SELECT id, first_name || ' ' || last_name, lower(email)
    INTO v_recipient_id, v_recipient_name, v_recipient_email
  FROM public.profiles
  WHERE lower(email) = lower(btrim(p_recipient));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No Softypay account uses that email.';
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

REVOKE EXECUTE ON FUNCTION public.fund_own_wallet(numeric, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.transfer_own_funds(text, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fund_own_wallet(numeric, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transfer_own_funds(text, numeric, text) TO authenticated;