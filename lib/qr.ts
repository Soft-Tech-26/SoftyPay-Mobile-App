const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

type ParsedQrPayload = { email?: unknown; recipient?: unknown; type?: unknown };

export function parseRecipientFromQr(rawValue: string): string | null {
  const value = rawValue.trim();
  if (emailPattern.test(value)) return value.toLowerCase();

  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed === 'object' && parsed !== null) {
      const payload = parsed as ParsedQrPayload;
      const candidate = typeof payload.email === 'string' ? payload.email : payload.recipient;
      if (typeof candidate === 'string' && emailPattern.test(candidate.trim())) return candidate.trim().toLowerCase();
    }
  } catch {
    // QR payloads can be plain email addresses.
  }

  try {
    const url = new URL(value);
    const candidate = url.searchParams.get('recipient') ?? url.searchParams.get('email');
    if (candidate && emailPattern.test(candidate.trim())) return candidate.trim().toLowerCase();
  } catch {
    // Non-URL QR payloads are handled above.
  }

  const softypayEmail = value.match(/^softypay:(?:pay:)?(.+)$/i)?.[1]?.trim();
  return softypayEmail && emailPattern.test(softypayEmail) ? softypayEmail.toLowerCase() : null;
}
