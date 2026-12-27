# Security & Critical Risk Register (`SECURITY_RISK_REGISTER.md`)

**Last Updated:** 2026-12-27 (Sprint 1 + Sprint 2 completed locally on `chore/sprint-1-integrity-security`; awaiting push/PR/deploy + live dashboard verification)  
**Production Dashboard Controls (Vercel WAF, live Supabase RLS/PITR/region, Hostinger DNS, Upstash env, employee endpoints):** `UNVERIFIED`

## Verified Strengths
- Timing-safe HMAC checks and fail-closed production secret checks.
- All `7` `/api/founder/*/route.ts` routes call `isFounderAuthenticated()`.
- Repo SQL RLS hardened in `supabase/migrations/20261214000000_harden_rls_policies.sql` (removes `IS NULL` and `USING (true)` bypasses); `ClinicContract` enables deny-by-default RLS (`20261214000001_clinic_contract_ddl.sql`).
- Nonce-based `Content-Security-Policy-Report-Only` in `middleware.ts`.
- `npm audit --omit=dev` = **`0` vulnerabilities** on `chore/sec-01-prisma-overrides` (`c9963ca`).

> **Update (2026-12-27 Cycle 2 — Live `main` @ `acd6317`):** `R-01` through `R-11`, `R-14`, `R-16` (raw `error.message` sanitization & `greetings` cron), and `R-17` (Oracle compose password/localhost bind) are **FIXED & LIVE on `main` (`acd6317`, PR #18)** (`44/44` Vitest files, `445/445` tests, `0` prod `npm audit` vulns). **New Cycle 2 findings (`DOC-301`, `DOC-302`):** unescaped `activationUrl`/`resetUrl` in `invoice-email-service.ts:217,326,340`, un-awaited `sendWelcomeWithInvoiceEmail` in `verify-payment/route.ts:493-506`, placeholder `GSTIN: 27AABCD1234E1Z5` & `SAC 998313` vs `998314` split, and placeholder creds guard in `razorpay.ts`. Remaining external items: `R-12` (Hostinger SPF/`_dmarc`/DKIM), live Supabase migrations (`20261214000000` & `20261214000001`), Vercel single-hop `308` redirect, `UPSTASH_REDIS_REST_*`, and live Razorpay plan IDs (`₹1,499/mo`, `₹3,499/mo`).

## Open Risk Register (P0–P4)

| ID | Sev | Area | Risk | Exact File Path(s) | Status |
| :--- | :-: | :--- | :--- | :--- | :--- |
| **R-01** | **P0** | Finance / Reliability | `verify-payment` swallows provisioning errors & returns `200 success: true`. | `frontend/src/app/api/verify-payment/route.ts:446-447` | OPEN |
| **R-02** | **P0** | Commercial / Legal | Two conflicting live pricing tables (`PLANS_CONFIG` ₹0–₹4,999 vs `CARE_PLANS` ₹2,499–₹9,999). | `frontend/src/lib/plans-config.ts`, `frontend/src/lib/constants.ts:539-599`, `frontend/src/components/sections/07-CarePlans.tsx:9,72` | OPEN |
| **R-03** | **P0** | Legal / SEO / Trust | Hardcoded unverified `aggregateRating` (`4.95/210`), `offers` mismatch, `"Private Limited"`, and unverified `CASE_STUDIES` (`BIOgram`, `Dr. Patangankar`); synthetic demo persona `"Dr. Rajesh Kulkarni"` quoted as testimonial on live `/`. | `frontend/src/lib/metadata.ts:55,182-194`, `frontend/src/lib/constants.ts:601-622` | OPEN |
| **R-04** | **P0** | Compliance / Commercial | Marketing/FAQ copy claims Razorpay appointment collection (contradicts RBI PA block) and `"Self-hosted on Indian cloud VPS / never leaves India"` (contradicts Vercel/Supabase/LLM APIs). | `frontend/src/lib/plans-config.ts:183`, `frontend/src/lib/metadata.ts:179`, `frontend/src/lib/constants.ts:45,71,195,395,624-627`, `frontend/src/app/api/create-order/route.ts:52-63` | OPEN |
| **R-05** | **P1** | Security (XSS) | Unescaped `JSON.stringify(jsonLd)` in `dangerouslySetInnerHTML`. | `frontend/src/app/book/[slug]/page.tsx:193`, `frontend/src/app/clinics/[state]/[city]/page.tsx:93`, `frontend/src/app/layout.tsx:45` | OPEN |
| **R-06** | **P1** | Security (TLS) | `rejectUnauthorized: false` on Cloud Postgres pool. | `frontend/src/lib/prisma.ts:48` | OPEN |
| **R-07** | **P1** | Security (Auth/Abuse) | DAAMP-2026 reuses `AUTH_SECRET`, 1-year non-revocable TTL, default `book:appointments` scope. | `frontend/src/lib/ai-agents/registry.ts:19,24,54`, `frontend/src/app/api/ai-agents/register/route.ts` | OPEN |
| **R-08** | **P1** | Security (Rate Limit) | `9` production call sites still use non-distributed sync `checkRateLimit`; `auth.ts:55` keys on email only. | `api/verify-payment/route.ts:20`, `api/contracts/accept/route.ts:26,75`, `api/v1/bookings/route.ts:137,143,158`, `api/ai-agents/register/route.ts:49`, `api/ai-agents/auth/route.ts:12`, `lib/actions/booking.ts:85`, `lib/actions/enquiry.ts:46,165`, `lib/actions/partner.ts:25`, `lib/auth.ts:55` | OPEN |
| **R-09** | **P1** | Security (Payment) | Guest checkout `body.email` not matched against `rzpOrder.notes.customerEmail`; duplicate activation/welcome emails sent. | `frontend/src/app/api/verify-payment/route.ts:268-348,413-427` | OPEN |
| **R-10** | **P1** | Product / Ops | Daily `0 2 * * *` cron breaks 2h reminders (covers 07:15–10:00 IST only). | `vercel.json`, `frontend/vercel.json`, `frontend/src/app/api/cron/reminders/route.ts:152-170` | OPEN |
| **R-11** | **P1** | Finance / Revenue | `PILOT` auto-rolls over every 14 days forever; `verify-payment` hardcodes `4999` instead of `contract.setupFeeInr`. | `frontend/src/lib/services/entitlement-service.ts:89-99`, `frontend/src/app/api/verify-payment/route.ts:238` | OPEN |
| **R-12** | **P1** | Deliverability | Live `docodo.in` TXT has Zoho verification only (no SPF, no `_dmarc`). | External Hostinger DNS | OPEN (Founder) |
| **R-13** | **P2** | Database / Ops | Migration drift (`1` Prisma vs `8` Supabase SQL); `Pool({ max: 10 })`; silent proxy fallback; `prisma@7.10.1` vs `7.9.1` client/adapter skew. | `frontend/prisma/migrations/`, `supabase/migrations/`, `frontend/src/lib/prisma.ts:47-115` | OPEN |
| **R-14** | **P2** | Security (CSP) | `/book/:path*` CSP drops all directives except `frame-ancestors *`; enforced CSP keeps `'unsafe-inline' 'unsafe-eval'`; `/((?!book).*)` over-matches `/book*`. | `frontend/next.config.ts:47,69,74` | OPEN |
| **R-15** | **P2** | Security / SEO | Dead `emailVerified` gate in `founder-auth.ts:148-151`; apex vs `www` split + 2-hop redirect; CI missing `npm audit` & E2E. | `founder-auth.ts:148-151`, `auth.ts:13-18`, `metadata.ts:7`, `.github/workflows/ci.yml` | OPEN |
| **R-16** | **P3** | API / Hygiene | Raw `error.message` returned in `16` API routes; `greetings` cron capped at `20`/`50`; legacy `ak/` mixed in root; stale `docs/audit*`. | `frontend/src/app/api/`, `ak/`, `docs/audit*` | OPEN |
| **R-17** | **P4** | Deploy Bundle | Undeployed Oracle compose has default `change_me_strong_password` and exposes `5678:5678`. | `deploy/oracle-free-tier/docker-compose.yml:22,33` | OPEN |
