/*
# Grants for the Paystack webhook (service role)

1. Plain-English summary
The paystack-webhook Edge Function runs with the service role. The service role
bypasses row-level security but NOT table/column grants, so the earlier
migrations left it unable to do its job: it could not mark a profile as identity
verified, could not fill in an assigned virtual bank account, and could not
filter by the customer email column it matches on. This migration grants exactly
those writes and lookups — nothing broader.

2. Changes
- `profiles`: service role may UPDATE only `identity_verified` (it already has
  SELECT on the columns it filters by, including email).
- `virtual_accounts`: service role may UPDATE only the assignment columns, and
  gets SELECT on `customer_email` because both assign webhooks locate the row
  with `.eq('customer_email', ...)`.

3. Security
- No new client-facing grants. anon and authenticated keep read-only access to
  their own rows; verification flags and account details stay server-controlled.
*/

GRANT UPDATE (identity_verified) ON public.profiles TO service_role;

GRANT SELECT (customer_email) ON public.virtual_accounts TO service_role;
GRANT UPDATE (paystack_customer_code, paystack_customer_id, bank_name, bank_slug, account_name, account_number, currency, assigned, active, assignment_status, customer_email, updated_at)
  ON public.virtual_accounts TO service_role;