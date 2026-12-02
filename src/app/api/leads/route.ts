import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';

const needsOptions = ['WEBSITE', 'AI AUTOMATION', 'MARKETING', 'BRANDING', 'SEO', 'STRATEGY'];
const budgetOptions = ['< £2,000', '£2,000 – £5,000', '£5,000 – £15,000', '£15,000+'];
const timelineOptions = ['ASAP', '1 – 3 MONTHS', '3 – 6 MONTHS', '6+ MONTHS'];
const limits = { name: 120, business: 200, website: 500, budget: 40, timeline: 40, message: 4000, email: 254 } as const;

function validate(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const body = input as Record<string, unknown>;
  if (Object.keys(body).some(key => key !== 'needs' && !Object.hasOwn(limits, key))) return null;
  const fields = {} as Record<keyof typeof limits, string>;
  for (const key of Object.keys(limits) as (keyof typeof limits)[]) {
    const value = body[key];
    if (typeof value !== 'string' || value.length > limits[key]) return null;
    fields[key] = value.trim();
  }
  if (!fields.name || !fields.business || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return null;
  if (!budgetOptions.includes(fields.budget) || !timelineOptions.includes(fields.timeline)) return null;
  if (!Array.isArray(body.needs) || body.needs.length > needsOptions.length ||
      !body.needs.every(v => typeof v === 'string' && needsOptions.includes(v)) ||
      new Set(body.needs).size !== body.needs.length) return null;
  return { ...fields, needs: body.needs as string[] };
}

function reply(body: object, status: number) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: NextRequest) {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return reply({ success: false, error: 'Expected JSON.' }, 415);
  }
  // Limit streamed bytes, not just the untrusted Content-Length header.
  const reader = request.body?.getReader();
  if (!reader) return reply({ success: false, error: 'Missing body.' }, 400);
  let raw = '';
  let size = 0;
  const decoder = new TextDecoder();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 32768) {
        await reader.cancel();
        return reply({ success: false, error: 'Submission too large.' }, 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  } catch {
    return reply({ success: false, error: 'Invalid request.' }, 400);
  }
  let input: unknown;
  try { input = JSON.parse(raw); } catch {
    return reply({ success: false, error: 'Invalid JSON.' }, 400);
  }
  const fields = validate(input);
  if (!fields) return reply({ success: false, error: 'Check your contact details and project selections.' }, 400);

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return reply({ success: false, error: 'Submission temporarily unavailable.' }, 503);
  const id = randomUUID();
  const lead = { id, ...fields, source: 'website' };
  try {
    const saved = await fetch(new URL('/rest/v1/leads', url), {
      method: 'POST',
      headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(lead),
      signal: AbortSignal.timeout(10000),
    });
    if (!saved.ok) throw new Error('Storage rejected submission');
  } catch {
    console.error('Lead storage failed');
    return reply({ success: false, error: 'Unable to save your inquiry. Please try again.' }, 503);
  }

  const emailKey = process.env.RESEND_API_KEY;
  const recipient = process.env.LEAD_NOTIFY_EMAIL;
  if (emailKey && recipient) {
    try {
      const sent = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + emailKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: 'leads@growthbrotherhood.com', to: recipient, subject: 'New website inquiry', text: JSON.stringify(lead, null, 2) }),
        signal: AbortSignal.timeout(5000),
      });
      if (!sent.ok) console.warn('Lead notification failed');
    } catch { console.warn('Lead notification failed'); }
  }
  return reply({ success: true, id }, 201);
}
// No GET handler: lead retrieval is intentionally unavailable publicly.
