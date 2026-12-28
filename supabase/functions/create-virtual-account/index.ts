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

type ProfileRow = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  identity_verified: boolean;
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });

  try {
    if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader.startsWith('Bearer ')) {
      return json({ error: 'Not authenticated' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const paystackSecretKey = Deno.env.get('PAYSTACK_SECRET_KEY');

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Authenticate the caller with their own token.
    const token = authHeader.replace('Bearer ', '');
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData?.user) return json({ error: 'Not authenticated' }, 401);
    const userId = userData.user.id;

    const body = await req.json().catch(() => ({}));
    const bvn: string | undefined = typeof body?.bvn === 'string' ? body.bvn.replace(/\D/g, '') : undefined;
    const bankAccountNumber: string | undefined =
      typeof body?.account_number === 'string' ? body.account_number.replace(/\D/g, '') : undefined;
    const bankCode: string | undefined = typeof body?.bank_code === 'string' ? body.bank_code.replace(/\D/g, '') : undefined;
    const consent: boolean = body?.consent === true;

    const missing: string[] = [];
    if (!bvn || bvn.length !== 11) missing.push('an 11-digit BVN');
    if (!bankAccountNumber || bankAccountNumber.length < 10) missing.push('a valid bank account number');
    if (!bankCode) missing.push('a bank selection');
    if (missing.length > 0) {
      return json({ error: `Please provide ${missing.join(', ')}.`, state: 'incomplete_verification' }, 400);
    }
    if (!consent) {
      return json({ error: 'Your consent is required to verify your identity with Paystack.', state: 'incomplete_verification' }, 400);
    }

    // Load the caller's own profile — never a client-supplied user id.
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, first_name, last_name, email, phone, identity_verified')
      .eq('id', userId)
      .maybeSingle<ProfileRow>();

    if (profileError || !profile) {
      return json({ error: 'We could not find your Softypay profile.', state: 'error' }, 404);
    }
    // Identity verification happens through this single-step request: the BVN,
    // bank account, and consent above ARE the verification input, and Paystack
    // confirms it asynchronously via the customeridentification webhook.

    // Never create a second virtual account for the same user.
    const { data: existing } = await supabase
      .from('virtual_accounts')
      .select('id, assignment_status, bank_name, account_name, account_number, currency, active, assigned')
      .eq('user_id', userId)
      .neq('assignment_status', 'failed')
      .maybeSingle();

    if (existing) {
      if (existing.assignment_status === 'assigned') return json({ virtualAccount: existing });
      return json({ virtualAccount: existing, state: 'assignment_in_progress' });
    }

    if (!paystackSecretKey) {
      console.error('PAYSTACK_SECRET_KEY is not configured');
      return json({ error: 'Bank account creation is temporarily unavailable. Contact support if this continues.', state: 'error' }, 503);
    }

    // Pick a bank slug from Paystack's own available-providers list — no
    // hardcoded provider.
    let preferredBank: string | undefined;
    try {
      const providersResponse = await fetch('https://api.paystack.co/dedicated_account/available_providers', {
        headers: { Authorization: `Bearer ${paystackSecretKey}` },
      });
      const providersJson = await providersResponse.json();
      const providers: Array<{ provider_slug?: string; bank_name?: string }> = Array.isArray(providersJson?.data)
        ? providersJson.data
        : [];
      preferredBank = providers[0]?.provider_slug;
      if (!preferredBank) console.error('Paystack returned no DVA providers');
    } catch (providersError) {
      console.error('Failed to fetch Paystack DVA providers', providersError);
    }
    if (!preferredBank) {
      return json({ error: 'No bank partner is available right now. Please try again later.', state: 'error' }, 503);
    }

    const [, paystackError] = await requestAssignment(paystackSecretKey, {
      email: profile.email,
      first_name: profile.first_name,
      last_name: profile.last_name,
      phone: profile.phone,
      preferred_bank: preferredBank,
      country: 'NG',
      account_number: bankAccountNumber,
      bvn,
      bank_code: bankCode,
    });

    if (paystackError) {
      console.error('Paystack assign request failed', paystackError);
      return json({ error: 'We could not start your bank account request. Please try again.', state: 'error' }, 502);
    }

    // Record the request. The account number/name only appear later, via the
    // verified dedicatedaccount.assign.success webhook.
    const { data: virtualAccount, error: insertError } = await supabase
      .from('virtual_accounts')
      .insert({
        user_id: userId,
        customer_email: profile.email.toLowerCase(),
        bank_slug: preferredBank,
        assignment_status: 'pending',
      })
      .select('id, assignment_status, bank_name, account_name, account_number, currency, active, assigned')
      .maybeSingle();

    if (insertError || !virtualAccount) {
      console.error('Failed to record virtual account request', insertError);
      return json({ error: 'We saved your request but could not read it back. Try refreshing in a moment.', state: 'error' }, 500);
    }

    return json({ virtualAccount });
  } catch (error) {
    console.error('create-virtual-account failed', error);
    return json({ error: 'Something went wrong. Please try again.', state: 'error' }, 500);
  }
});

type AssignBody = {
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  preferred_bank: string;
  country: string;
  account_number: string;
  bvn: string;
  bank_code: string;
};

async function requestAssignment(secretKey: string, assignBody: AssignBody): Promise<[null, unknown]> {
  try {
    const response = await fetch('https://api.paystack.co/dedicated_account/assign', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(assignBody),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.status !== true) {
      return [null, payload ?? { httpStatus: response.status }];
    }
    // A 200 here means the request was accepted — assignment itself is
    // confirmed later by the dedicatedaccount.assign.success webhook.
    return [null, null];
  } catch (error) {
    return [null, error];
  }
}
