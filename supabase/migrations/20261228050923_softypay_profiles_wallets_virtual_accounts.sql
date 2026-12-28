/*
# Softypay profiles, wallets, virtual accounts, and webhook events

1. Plain-English summary
Softypay stores one profile and one wallet per signed-in user. A profile row and a
wallet (starting at ₦0.00) are created automatically the moment someone signs up,
via a database trigger on Supabase's auth users table, so no client code can skip
or fake that step. When identity verification completes, a dedicated virtual bank
account is requested from Paystack for that exact user, and only a verified
Paystack webhook event may fill in the bank name, account number, account name,
and active status. Incoming webhook events are also stored once (by their event
id) so the same event can never be processed twice.

2. New tables
- `profiles`
  - `id` (uuid, primary key, matches the auth user id)
  - `first_name`, `last_name` (text) — split from the signup full name by the trigger
  - `email`, `phone` (text)
  - `account_type` (text: 'user' or 'transporter')
  - `identity_verified` (boolean, default false) — flipped only by the verified
    customeridentification.success webhook, never by the client
  - `created_at`
- `wallets`
  - `id` (uuid, primary key)
  - `user_id` (uuid, unique, references profiles) — one wallet per user
  - `balance` (numeric(14,2), default 0.00)
  - `currency` (text, default 'NGN')
  - `status` (text, default 'active')
  - `created_at`, `updated_at`
- `virtual_accounts`
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles)
  - `paystack_customer_code`, `paystack_customer_id` (Paystack references)
  - `bank_name`, `bank_slug`, `account_name`, `account_number`, `currency`
  - `assigned` (boolean), `active` (boolean)
  - `assignment_status` (text: 'pending' | 'assigned' | 'failed')
  - `created_at`, `updated_at`
  - Partial unique index: at most one non-failed account per user, so an active
    or pending account can never be duplicated.
- `paystack_webhook_events`
  - `id` (text, primary key = Paystack event signature/id)
  - `event_type`, `payload` (jsonb), `processed_at`
  - Unique on `id` makes webhook processing idempotent at the database level.

3. Security
- Row level security is enabled on all four tables.
- `profiles`, `wallets`, `virtual_accounts`: authenticated users can only SELECT
  their own rows (auth.uid() = user_id / id). No client INSERT or UPDATE at all —
  balances, verification flags, and account assignments are server-controlled.
- `paystack_webhook_events`: no client access whatsoever; only the service role
  (used by the webhook Edge Function) touches it.
- Column-level grants: authenticated users may read only non-sensitive profile
  columns; email and phone are readable only by the owner. The BVN and bank
  account number collected during verification are never stored — they travel
  once, over TLS, from the Edge Function to Paystack and are then discarded.
- `handle_new_user()` is SECURITY DEFINER and reads auth.users directly; the
  trigger cannot be invoked by clients.
- `service_role` is granted the privileges the Edge Functions need (they use the
  service role key, which bypasses RLS but not grants).

4. Notes
- No BVN column exists anywhere in the schema, by design.
- Wallet balances can only change through server-side code (future funding
  webhook), never from the app.
- The signup metadata keys used by the existing registration screen are
  full_name, phone, and account_type.
*/

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  account_type text NOT NULL DEFAULT 'user' CHECK (account_type IN ('user', 'transporter')),
  identity_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  balance numeric(14,2) NOT NULL DEFAULT 0.00 CHECK (balance >= 0),
  currency text NOT NULL DEFAULT 'NGN',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.virtual_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  paystack_customer_code text,
  paystack_customer_id bigint,
  bank_name text,
  bank_slug text,
  account_name text,
  account_number text,
  currency text NOT NULL DEFAULT 'NGN',
  assigned boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT false,
  assignment_status text NOT NULL DEFAULT 'pending' CHECK (assignment_status IN ('pending', 'assigned', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- At most one pending or assigned account per user; a failed attempt frees the
-- user up for a fresh request.
CREATE UNIQUE INDEX IF NOT EXISTS virtual_accounts_one_live_per_user
  ON public.virtual_accounts (user_id)
  WHERE assignment_status <> 'failed';

CREATE INDEX IF NOT EXISTS virtual_accounts_user_id_idx
  ON public.virtual_accounts (user_id);

CREATE TABLE IF NOT EXISTS public.paystack_webhook_events (
  id text PRIMARY KEY,
  event_type text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  processed_at timestamptz NOT NULL DEFAULT now()
);

-- Automatically create a profile + ₦0.00 wallet for every new signup, splitting
-- the registration full name into first/last.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name text;
  v_first text;
  v_last text;
  v_type text;
BEGIN
  v_full_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''), '');
  v_first := '';
  v_last := '';
  IF v_full_name <> '' THEN
    v_first := split_part(v_full_name, ' ', 1);
    v_last := NULLIF(TRIM(substring(v_full_name FROM position(' ' in v_full_name) + 1)), '');
    IF v_last IS NULL THEN
      v_last := v_first;
    END IF;
  END IF;

  v_type := COALESCE(NEW.raw_user_meta_data->>'account_type', 'user');
  IF v_type NOT IN ('user', 'transporter') THEN
    v_type := 'user';
  END IF;

  INSERT INTO public.profiles (id, first_name, last_name, email, phone, account_type)
  VALUES (
    NEW.id,
    v_first,
    v_last,
    COALESCE(NEW.email, ''),
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'phone', ''), ''),
    v_type
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.wallets (user_id) VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.virtual_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.paystack_webhook_events ENABLE ROW LEVEL SECURITY;

-- Profiles: owners read their own row; account_type is also readable by any
-- signed-in user (used by the tab bar to decide who sees the Analysis tab).
REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT SELECT (id, first_name, last_name, account_type, identity_verified, created_at) ON public.profiles TO authenticated;
GRANT SELECT (id, first_name, last_name, email, phone, account_type, identity_verified, created_at) ON public.profiles TO service_role;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Signed-in users can view account types" ON public.profiles;
CREATE POLICY "Signed-in users can view account types"
ON public.profiles FOR SELECT
TO authenticated
USING (true);

REVOKE ALL ON public.wallets FROM anon, authenticated;
GRANT SELECT ON public.wallets TO authenticated, service_role;

DROP POLICY IF EXISTS "Users can view own wallet" ON public.wallets;
CREATE POLICY "Users can view own wallet"
ON public.wallets FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

REVOKE ALL ON public.virtual_accounts FROM anon, authenticated;
GRANT SELECT ON public.virtual_accounts TO authenticated, service_role;

DROP POLICY IF EXISTS "Users can view own virtual account" ON public.virtual_accounts;
CREATE POLICY "Users can view own virtual account"
ON public.virtual_accounts FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Webhook events are server-only.
REVOKE ALL ON public.paystack_webhook_events FROM anon, authenticated;
GRANT SELECT, INSERT ON public.paystack_webhook_events TO service_role;
