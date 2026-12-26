# Docodo Security Incident Response Plan

This plan defines Docodo's response workflow for security incidents affecting the `Docodo.in` platform (Next.js App Router on Vercel, Supabase/PostgreSQL via Prisma, Razorpay billing, and Upstash Redis rate limiting when configured). It complements the operational runbooks in [`docs/operations/INCIDENT_RESPONSE.md`](../operations/INCIDENT_RESPONSE.md).

## 1. Severity Classification

| Severity | Examples | Target Ack | Target Containment |
| --- | --- | --- | --- |
| **SEV-0 (Critical)** | Credential or secret leak (`FOUNDER_SECRET`, `AUTH_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `DOCODO_WEBHOOK_SECRET`, Supabase service key); unauthorized founder/admin access; payment integrity breach or forged webhooks accepted; cross-tenant data exposure | < 5 min | < 30 min |
| **SEV-1 (High)** | Brute-force or credential-stuffing spike hitting `/api/founder/auth` or NextAuth credentials; database outage affecting `/api/v1/health`; unauthorized booking/subscription abuse | < 15 min | < 2 hrs |
| **SEV-2 (Medium)** | Rate limiter degraded to per-instance in-memory fallback due to Upstash Redis outage; CSP report-only violations indicating script injection attempts; vulnerable dependency flagged by Dependabot | < 1 hr | < 8 hrs |
| **SEV-3 (Low)** | Low-severity dependency advisory with no reachable exploit path; minor hardening or documentation gap | < 4 hrs | Next release |

## 2. Response Phases

### 2.1 Detect & Triage
- Monitor Vercel runtime logs, health probe (`/api/v1/health`, returns HTTP `503` with sanitized `DEGRADED` status on database errors), Telegram alerts (`sendTelegramAlert` in `frontend/src/lib/telegram.ts`), and Dependabot PRs configured in [`.github/dependabot.yml`](../../.github/dependabot.yml).
- Classify severity using the table above and record the detection timestamp (UTC).

### 2.2 Contain
- **Compromised founder session or secret:**
  1. Rotate `FOUNDER_SECRET` and/or `FOUNDER_PASSWORD` in Vercel Environment Variables. Rotating `FOUNDER_SECRET` immediately invalidates all HMAC-signed `docodo_founder_session` cookies (which also expire after 24 hours).
  2. Redeploy to pick up rotated environment variables.
- **Compromised NextAuth signing secret:**
  1. Rotate `AUTH_SECRET` / `NEXTAUTH_SECRET` in Vercel Environment Variables and redeploy to invalidate active JWT sessions.
- **Compromised webhook secret:**
  1. Rotate `RAZORPAY_WEBHOOK_SECRET` (in both Razorpay Dashboard and Vercel) and/or `DOCODO_WEBHOOK_SECRET`. Note that `/api/v1/webhooks` fails closed (HTTP `500`) if webhook secrets are unset.
- **Traffic / brute-force spike:**
  1. Verify `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set so `checkRateLimitAsync` enforces limits across serverless instances rather than falling back to per-instance memory.
  2. Temporarily restrict offending IPs or enable challenge rules at the edge/hosting layer if required.
- **Bad deployment:**
  1. Use Vercel Instant Rollback to restore the previous verified deployment.

### 2.3 Eradicate & Recover
1. Identify the root cause in code, configuration, or dependencies.
2. Patch on a dedicated branch, add a Vitest regression test under `frontend/src/tests/`, and verify CI passes (`.github/workflows/ci.yml`).
3. Confirm `/api/v1/health` returns HTTP `200` and review payment/webhook records for consistency (`WebhookEvent` deduplication, Razorpay dashboard).

### 2.4 Post-Incident Review
Within 24 hours of any SEV-0 or SEV-1 incident:
1. Record the timeline (detection, containment, recovery) and root cause.
2. Document follow-up remediation tasks and owners.
3. Update regression tests and this plan if any gap was identified.

## 3. Data & Privacy Considerations
- Never paste secrets, raw tokens, password hashes, or sensitive customer/patient data into incident tickets, PRs, or logs.
- If a confirmed breach exposes personal data, coordinate notification with the founder (`FOUNDER_EMAIL`) in accordance with applicable Indian data-protection obligations and Razorpay merchant requirements.
