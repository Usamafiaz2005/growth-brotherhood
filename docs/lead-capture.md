# Phase 1: Lead capture

## Setup
1. Create a Supabase project and run `supabase/migrations/001_leads.sql` in its SQL editor.
2. Set these server-side variables in .env.local and in the Vercel preview environment:
   - SUPABASE_URL: project URL
   - SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY: server-only secret key or legacy service role JWT
   - RESEND_API_KEY and LEAD_NOTIFY_EMAIL: optional notifications; verify the sender domain.
3. Never prefix the service role key with NEXT_PUBLIC_ or commit it.
4. Run npm ci, npm run lint, npm run build and npm run dev.
5. Use Supabase Table Editor to inspect submitted leads. Public GET is intentionally disabled; authenticated CRM is deferred.
6. If legacy leads.json exists, back it up securely and migrate separately. Do not commit it.

## Acceptance checks (not yet executed)
Use a preview database and synthetic data only.
- GET /api/leads returns 405 and no records.
- POST malformed JSON, unexpected keys, invalid email or invalid selections returns 400.
- POST non-JSON returns 415; JSON over 32 KiB returns 413.
- Valid payload returns 201 and a matching UUID row in Supabase.
- Missing credentials or failed database write returns 503, not success.
- Anonymous and authenticated Supabase clients cannot read or insert rows directly.
- Contact form disables submit while pending, displays an error on failure, preserves fields for retry, and shows success only after a confirmed response.
- Optional notification failure does not invalidate a stored lead.

Example valid JSON (send with Content-Type: application/json and Idempotency-Key: a freshly generated UUID v4):
```json
{"name":"Test User","business":"Test Company","website":"","needs":["WEBSITE"],"budget":"< £2,000","timeline":"ASAP","message":"Synthetic test","email":"test@example.com"}
```

## Remaining work
Public POST can still be abused; add distributed rate limiting and bot protection before broad launch. The form now reuses a UUID for unchanged retries within the same page session; the database primary key prevents duplicate inserts. Reloading or editing the form starts a new submission. Configure retention and deletion procedures for customer data. Full admin authentication and CRM are not part of this change.

## Preview deployment verification
After updating Vercel environment variables, deploy the latest Phase 1 branch commit to Preview and verify the contact form before merging.

After replacing a server API credential, trigger a fresh preview deployment before retrying the synthetic inquiry. Never include credential values in commits or logs.

## Release gate
- Confirm latest preview build and run npm run lint and npm audit --omit=dev.
- Submit synthetic inquiry, retry with identical UUID and confirm exactly one row; check HTTP 201 then 200. Verify invalid UUID returns 400.
- Configure Vercel Firewall rate limiting for POST /api/leads (suggest 5 requests/minute per IP if supported), and bot protection; test HTTP 429 before production. If unavailable, implement distributed server-side limiting before launch.
- Confirm production environment credentials, separate preview data from production before accepting real customer data, and document retention/deletion and privacy notice.
- Verify no legacy leads.json is tracked; if historical customer data was committed, investigate exposure and remediate history separately.
- Keep PR unmerged until these checks pass. Rollback: redeploy a known-good secured version; do not restore the public GET endpoint.
