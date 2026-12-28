/*
# Insert grant for create-virtual-account (service role)

1. Plain-English summary
The create-virtual-account Edge Function saves a "pending" bank-account request
row for the signed-in user. The service role (which the function runs as) could
only read virtual_accounts, not insert into them, so the request would fail.
This grants INSERT on exactly the columns that function writes.

2. Security
- Server-only: anon and authenticated still have no write access of any kind.
- user_id is always taken from the verified auth token inside the function,
  never from the client.
*/

GRANT INSERT (user_id, customer_email, bank_slug, assignment_status)
  ON public.virtual_accounts TO service_role;