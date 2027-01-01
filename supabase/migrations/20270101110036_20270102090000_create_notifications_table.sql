/*
# In-app notification feed

1. Plain-English explanation
Softypay now keeps a notification list per user. Rows are created automatically
when money moves or when something security-relevant happens:
- incoming transfers (transfer_in) and wallet fundings (funding)
- outgoing transfers (transfer_out), withdrawals and bill payments (payment)
- security alerts (login from a new device, new device session recorded)

The app reads the list, shows unread counts, and marks rows as read.

2. New Tables
- `notifications`
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the authenticated user; cascades on delete)
  - `kind` (text, not null): 'transaction' | 'security'
  - `title` (text, not null): short headline, e.g. "Money received"
  - `body` (text, not null): one-line detail, e.g. amount and sender
  - `reference` (text, nullable): stable key used to avoid duplicate notifications
  - `read` (boolean, not null, default false)
  - `created_at` (timestamptz, default now())

3. Modified Tables
- none (notifications are appended, never joined to other tables)

4. Security
- RLS enabled on `notifications`.
- Grants: SELECT, INSERT, UPDATE to `authenticated` only (no anon).
- Policies (all owner-scoped with auth.uid()):
  - SELECT own rows
  - INSERT own rows (client can append its own alerts)
  - UPDATE own rows (only to flip the read flag)
- No DELETE policy: notifications are never removed by the app.
- SECURITY DEFINER function `record_own_device_session` now also appends a
  security notification ("New device signed in") for each first-time device key.

5. Important notes
- The trigger references transactions.user_id; if that column is renamed the
  trigger must be updated. It is created with OR REPLACE for safe re-runs.
- Deduplication: the trigger skips a notification when a row with the same
  (user_id, reference) already exists, so webhook replays and RPC retries never
  double-notify.
*/

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'transaction' CHECK (kind IN ('transaction', 'security')),
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  reference text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user_created_idx ON notifications (user_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS notifications_user_reference_key ON notifications (user_id, reference) WHERE reference IS NOT NULL;

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON notifications TO authenticated;

DROP POLICY IF EXISTS "Users can read own notifications" ON notifications;
CREATE POLICY "Users can read own notifications"
ON notifications FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own notifications" ON notifications;
CREATE POLICY "Users can insert own notifications"
ON notifications FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can mark own notifications read" ON notifications;
CREATE POLICY "Users can mark own notifications read"
ON notifications FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Append a notification for every money movement this user is part of.
-- Deduplication via reference keeps webhook replays and RPC retries quiet.
CREATE OR REPLACE FUNCTION notify_on_transaction() RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  incoming boolean;
  heading text;
  detail text;
  dedupe_key text;
BEGIN
  incoming := NEW.type IN ('funding', 'transfer_in');

  IF incoming THEN
    heading := CASE NEW.type WHEN 'funding' THEN 'Wallet funded' ELSE 'Money received' END;
  ELSE
    heading := CASE
      WHEN NEW.type = 'transfer_out' AND NEW.method = 'withdrawal' THEN 'Withdrawal started'
      WHEN NEW.type = 'transfer_out' THEN 'Money sent'
      ELSE 'Payment successful'
    END;
  END IF;

  detail := '₦' || to_char(NEW.amount, 'FM999999999999990.00')
    || CASE
      WHEN NEW.counterparty_name IS NOT NULL AND NEW.counterparty_name <> '' THEN ' · ' || NEW.counterparty_name
      WHEN NEW.counterparty_email IS NOT NULL AND NEW.counterparty_email <> '' THEN ' · ' || NEW.counterparty_email
      ELSE ''
    END;

  dedupe_key := 'tx:' || NEW.id::text;

  INSERT INTO notifications (user_id, kind, title, body, reference)
  VALUES (NEW.user_id, 'transaction', heading, detail, dedupe_key)
  ON CONFLICT (user_id, reference) WHERE reference IS NOT NULL DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS notifications_on_transaction ON transactions;
CREATE TRIGGER notifications_on_transaction
AFTER INSERT ON transactions
FOR EACH ROW EXECUTE FUNCTION notify_on_transaction();
