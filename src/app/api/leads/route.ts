import { NextRequest, NextResponse } from 'next/server';


import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';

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
  if (!request.headers.get('content-type')?.split(';')[0].trim().toLowerCase().match(/^application\/json$/)) {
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

  // Phase 2 must never send lead writes or rate-limit requests to production.
  const url = process.env.SUPABASE_URL?.trim();
  if (url !== 'https://qhdeozsulppocmubrelj.supabase.co') {
    return reply({ success: false, error: 'Development lead storage not configured.' }, 503);
  }
  const key = process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const unavailable = () => reply({ success: false, error: 'Submission temporarily unavailable.' }, 503);
  if (!url || !key) {
    console.error('Lead storage configuration missing', { urlConfigured: Boolean(url), keyConfigured: Boolean(key) });
    return unavailable();
  }
  let endpoint: URL;
  try {
    const base = new URL(url);
    if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) throw new Error('Invalid URL');
    endpoint = new URL('/rest/v1/leads', base);
  } catch {
    console.error('Lead storage configuration invalid URL');
    return unavailable();
  }
  const headers: Record<string, string> = { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' };
  const modern = key.startsWith('sb_secret_');
  if (!modern) {
    try {
      const parts = key.split('.');
      if (parts.length !== 3 || JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')).role !== 'service_role') throw new Error('Invalid role');
      headers.Authorization = 'Bearer ' + key;
    } catch {
      console.error('Lead storage configuration requires a server API key');
      return unavailable();
    }
  }
  const id = request.headers.get('Idempotency-Key');
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return reply({ success: false, error: 'Invalid submission identifier.' }, 400);
  }
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const salt = process.env.LEAD_RATE_LIMIT_SECRET?.trim();
  const hosts = process.env.TURNSTILE_ALLOWED_HOSTNAMES?.split(',').map(v => v.trim().toLowerCase()).filter(Boolean);
  if (!secret || !salt || salt.length < 32 || !hosts?.length) {
    console.error('Lead abuse protection configuration missing');
    return unavailable();
  }
  // Vercel-managed forwarding header; do not trust arbitrary client IP headers.
  const ip = request.headers.get('x-vercel-forwarded-for')?.trim();
  if (!ip || !isIP(ip)) return unavailable();
  const bucket = createHmac('sha256', salt).update(ip).digest('hex');
  try {
    const quota = await fetch(new URL('/rest/v1/rpc/consume_lead_quota', endpoint), {
      method: 'POST', headers, body: JSON.stringify({ p_bucket: bucket }),
      signal: AbortSignal.timeout(5000), redirect: 'error',
    });
    if (!quota.ok) throw new Error('Quota unavailable');
    const allowed: unknown = await quota.json();
    if (allowed === false) return NextResponse.json({ success: false, error: 'Too many attempts. Please wait a minute.' }, { status: 429, headers: { 'Retry-After': '60', 'Cache-Control': 'no-store' } });
    if (allowed !== true) throw new Error('Invalid quota response');
    const token = request.headers.get('X-Turnstile-Token');
    if (!token || token.length > 2048) return reply({ success: false, error: 'Complete the security check.' }, 400);
    const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(5000), redirect: 'error',
    });
    if (!verification.ok) throw new Error('Verification unavailable');
    const result = await verification.json();
    if (result.success !== true || result.action !== 'contact' || !hosts.includes(result.hostname)) {
      return reply({ success: false, error: 'Security check failed. Please retry.' }, 403);
    }
  } catch {
    console.error('Lead abuse protection upstream failed');
    return unavailable();
  }
  endpoint.searchParams.set('on_conflict', 'id');
  headers.Prefer = 'resolution=ignore-duplicates,return=representation';
  endpoint.searchParams.set('select', 'id');
  const lead = { id, ...fields, source: 'website' };
  try {
    const saved = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(lead),
      signal: AbortSignal.timeout(10000),
      redirect: 'error',
    });
    if (!saved.ok) {
      let code = 'unknown';
      try {
        const error = await saved.json();
        if (typeof error.code === 'string' && /^(?:[0-9A-Z]{5}|PGRST[0-9]{3})$/.test(error.code)) code = error.code;
      } catch { /* Never log arbitrary upstream response bodies. */ }
      console.error('Lead storage rejected', { status: saved.status, code, keyType: modern ? 'secret' : 'legacy' });
      return reply({ success: false, error: 'Unable to save your inquiry. Please try again.' }, 503);
    }
    const inserted: unknown = await saved.json();
    if (!Array.isArray(inserted)) throw new Error('Unexpected storage response');
    if (inserted.length === 0) return reply({ success: true, id }, 200);
  } catch (error) {
    console.error('Lead storage transport failed', { timeout: error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError') });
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
