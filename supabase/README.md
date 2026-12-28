# Softypay backend (Supabase)

All backend code lives in this folder: SQL migrations in `migrations/` and Edge
Functions in `functions/`.

## Edge Functions

| Function | Purpose |
| --- | --- |
| `create-virtual-account` | Called by the app after identity details are submitted. Authenticates the user, checks for an existing account, picks a bank provider from Paystack's `available_providers` endpoint, and calls `POST https://api.paystack.co/dedicated_account/assign`. Never returns or stores a BVN. |
| `get-virtual-account` | Returns only the calling user's virtual account (bank name, account name, account number, currency, status). |
| `paystack-webhook` | Receives Paystack events. Verifies the `x-paystack-signature` HMAC-SHA512 header against the raw body using `PAYSTACK_WEBHOOK_SECRET`. Logs each event once in `paystack_webhook_events` (idempotent — duplicate event ids are dropped). Handles `customeridentification.success/failed` (sets `profiles.identity_verified`) and `dedicatedaccount.assign.success/failed` (writes bank name, account name, account number, status). `charge.success` is stubbed for the future wallet-funding feature. |

Webhook URL to configure in the Paystack dashboard:
`https://<project-ref>.supabase.co/functions/v1/paystack-webhook`

## Required secrets

These are Paystack merchant credentials, configured in the Supabase dashboard
under Edge Functions → Secrets (or via the project's environment settings).
They are NOT auto-provisioned because they come from your Paystack account:

- `PAYSTACK_SECRET_KEY` — `sk_test_...` for test mode, `sk_live_...` for live mode.
- `PAYSTACK_WEBHOOK_SECRET` — shown in the Paystack dashboard under Settings →
  API Keys & Webhooks; used to verify webhook signatures.

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided automatically to
every Edge Function.

## Database

- `profiles` — created automatically for every signup by the
  `handle_new_user()` trigger on `auth.users` (splits `full_name` into
  first/last, stores `account_type`, `identity_verified` flag).
- `wallets` — one per user, balance starts at ₦0.00.
- `virtual_accounts` — one live (pending or assigned) row per user enforced by a
  partial unique index; `customer_email` is what webhooks match on, because the
  assign endpoint returns no customer reference.
- `paystack_webhook_events` — event log providing webhook idempotency.

BVN and bank account numbers collected during verification are sent to Paystack
once over TLS and never persisted anywhere in the database.

## Going live with Paystack DVA

1. Request the Dedicated Virtual Account feature (and, if wanted, the B2B2C
   custom account-naming arrangement) from Paystack; approval happens on their
   side. The account name is always stored exactly as Paystack returns it.
2. In the Paystack dashboard, switch the API keys to live mode.
3. Replace the `sk_test_...` value of `PAYSTACK_SECRET_KEY` with `sk_live_...`
   and update `PAYSTACK_WEBHOOK_SECRET` with the live webhook secret.
4. Point the Paystack webhook URL at the production
   `paystack-webhook` function and enable the DVA + charge events.
5. Run one live assignment end-to-end and confirm the
   `dedicatedaccount.assign.success` event fills in the bank details before
   opening funding to users.
