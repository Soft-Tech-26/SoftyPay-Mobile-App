// Paystack webhook: verifies the x-paystack-signature HMAC-SHA512 header against
// the raw body using PAYSTACK_WEBHOOK_SECRET, then processes each event exactly
// once (paystack_webhook_events.id primary key makes repeats no-ops).
import { createClient } from 'npm:@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

async function hmacSha512Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-512' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });

  try {
    if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

    const webhookSecret = Deno.env.get('PAYSTACK_WEBHOOK_SECRET');
    if (!webhookSecret) {
      console.error('PAYSTACK_WEBHOOK_SECRET is not configured');
      return json({ error: 'Webhook not configured' }, 503);
    }

    const rawBody = await req.text();
    const providedSignature = req.headers.get('x-paystack-signature') ?? '';
    const expectedSignature = await hmacSha512Hex(webhookSecret, rawBody);
    if (
      providedSignature.length !== expectedSignature.length ||
      !timingSafeEqual(providedSignature, expectedSignature)
    ) {
      console.error('Paystack webhook signature verification failed');
      return json({ error: 'Invalid signature' }, 401);
    }

    let parsed: { event?: string; data?: Record<string, unknown> };
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return json({ error: 'Invalid payload' }, 400);
    }
    const eventType = parsed.event ?? '';
    const data = parsed.data ?? {};
    if (!eventType) return json({ error: 'Invalid payload' }, 400);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Idempotency: log the event first. A duplicate event id collides on the
    // primary key and is dropped here, before any side effects run.
    const eventId =
      typeof data?.reference === 'string' && data.reference
        ? `${eventType}:${data.reference}`
        : `${eventType}:${JSON.stringify(data?.customer ?? data?.identification ?? data?.dedicated_account ?? data).slice(0, 400)}`;

    const { error: logError } = await supabase
      .from('paystack_webhook_events')
      .insert({ id: eventId, event_type: eventType, payload: parsed });
    if (logError) {
      if (logError.code === '23505') return json({ received: true, duplicate: true });
      console.error('Failed to log webhook event', logError);
      return json({ error: 'Could not process event' }, 500);
    }

    const customer = (data?.customer ?? {}) as { id?: number; customer_code?: string; email?: string };
    const dedicatedAccount = (data?.dedicated_account ?? {}) as {
      bank?: { name?: string; slug?: string };
      account_name?: string;
      account_number?: string;
      currency?: string;
      assigned?: boolean;
      active?: boolean;
    };
    const customerRef = customer.customer_code ?? (customer.id != null ? String(customer.id) : null);

    switch (eventType) {
      case 'customeridentification.success': {
        if (customerRef) {
          const { error: updateError } = await supabase
            .from('profiles')
            .update({ identity_verified: true })
            .eq('paystack_customer_code', customerRef);
          if (updateError) console.error('Failed to mark identity verified', updateError);
        }
        if (customer.email) {
          const { error: emailUpdateError } = await supabase
            .from('profiles')
            .update({ identity_verified: true })
            .eq('email', customer.email.toLowerCase());
          if (emailUpdateError) console.error('Failed to mark identity verified by email', emailUpdateError);
        }
        break;
      }
      case 'customeridentification.failed': {
        // Nothing to flip: identity_verified stays false and any pending
        // account request will surface as failed via the assign.failed event.
        console.error('Paystack customer identification failed', customerRef ? { customerRef } : {});
        break;
      }
      case 'dedicatedaccount.assign.success': {
        if (!customerRef || !dedicatedAccount.account_number) {
          console.error('assign.success event missing customer or account number');
          break;
        }
        const { error: accountError } = await supabase
          .from('virtual_accounts')
          .update({
            bank_name: dedicatedAccount.bank?.name ?? null,
            bank_slug: dedicatedAccount.bank?.slug ?? null,
            account_name: dedicatedAccount.account_name ?? null,
            account_number: dedicatedAccount.account_number ?? null,
            currency: dedicatedAccount.currency ?? 'NGN',
            assigned: dedicatedAccount.assigned ?? true,
            active: dedicatedAccount.active ?? true,
            assignment_status: 'assigned',
            updated_at: new Date().toISOString(),
          })
          .eq('customer_email', customer.email?.toLowerCase() ?? '');
        if (accountError) console.error('Failed to save assigned virtual account', accountError);
        break;
      }
      case 'dedicatedaccount.assign.failed': {
        if (customer.email) {
          const { error: failError } = await supabase
            .from('virtual_accounts')
            .update({ assignment_status: 'failed', active: false, assigned: false, updated_at: new Date().toISOString() })
            .eq('customer_email', customer.email.toLowerCase())
            .eq('assignment_status', 'pending');
          if (failError) console.error('Failed to mark virtual account failed', failError);
        }
        break;
      }
      case 'charge.success': {
        // Wallet funding lands here later. Signature and idempotency are
        // already handled above; the credit logic is intentionally not
        // implemented yet so no balance can be moved ahead of the funding
        // feature.
        break;
      }
      default:
        break;
    }

    return json({ received: true });
  } catch (error) {
    console.error('paystack-webhook failed', error);
    return json({ error: 'Something went wrong' }, 500);
  }
});

function timingSafeEqual(provided: string, expected: string): boolean {
  let mismatch = 0;
  for (let index = 0; index < expected.length; index += 1) {
    mismatch |= provided.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return mismatch === 0;
}
