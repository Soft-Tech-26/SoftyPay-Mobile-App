/*
# Add customer_email to virtual_accounts

1. Plain-English summary
Paystack's asynchronous account-assignment webhooks identify the customer by
email address (the /dedicated_account/assign endpoint returns no customer
reference), so Softypay stores the requesting user's email on each virtual
account row and matches incoming webhook events on it.

2. Modified tables
- `virtual_accounts`: new nullable `customer_email` text column.

3. Security
- No policy changes: the column is only written by the service-role Edge
  Functions, and SELECT for the owning user was already granted.
*/

ALTER TABLE public.virtual_accounts ADD COLUMN IF NOT EXISTS customer_email text;

CREATE INDEX IF NOT EXISTS virtual_accounts_customer_email_idx
  ON public.virtual_accounts (lower(customer_email));
