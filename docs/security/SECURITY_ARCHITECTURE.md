# Docodo Security Architecture

This document summarizes the implemented security controls in `Docodo.in` as verified directly in the repository. It intentionally distinguishes active controls from optional/fallback behavior and known limitations.

## 1. Platform Overview
- **Application Runtime:** Next.js 16 (App Router) deployed on Vercel (`frontend/`).
- **Database:** PostgreSQL on Supabase accessed through Prisma (`@prisma/client` / `@prisma/adapter-pg`), with a PostgREST fallback wrapper in `frontend/src/lib/supabase-db.ts`.
- **Payments:** Razorpay for platform SaaS subscriptions only (customer appointment bookings are settled directly with merchants to stay aligned with RBI Payment Aggregator guidelines).
- **Notifications:** Telegram alerts (`frontend/src/lib/telegram.ts`), email (`resend`), and WhatsApp notifications where configured.

## 2. Authentication & Session Management

### 2.1 Tenant / User Auth (NextAuth v5)
- Configured in `frontend/src/lib/auth.ts` with `strategy: "jwt"`.
- Uses a `Credentials` provider validated with Zod (`credentialsSchema`) and password verification via `bcryptjs`.
- Protected routes enforce auth in `frontend/src/middleware.ts` for `/dashboard` and `/onboarding` (excluding `/onboarding/activate`), failing closed with a redirect to `/auth/login` if middleware auth throws.
- `AUTH_SECRET` / `NEXTAUTH_SECRET` is required in production (throws if missing outside the build phase).
- Credentials `authorize()` applies `await checkRateLimitAsync("nextauth_login:<email>", { maxTokens: 10, intervalMs: 15 * 60 * 1000 })` and returns `null` when limited.

### 2.2 Founder Auth
- Implemented in `frontend/src/lib/founder-auth.ts` and exposed via `frontend/src/app/api/founder/auth/route.ts`.
- Uses an HMAC-SHA256 signed token stored in the `httpOnly`, `sameSite: "lax"` (and `secure` in production) cookie `docodo_founder_session`.
- Credential checks and HMAC signature comparisons use `crypto.timingSafeEqual` (after length check).
- Token lifetime (`verifyFounderToken` `maxAge`) and cookie `maxAge` are both **24 hours** (`86,400` seconds).
- `FOUNDER_SECRET` (or `AUTH_SECRET`) and `FOUNDER_PASSWORD` are required in production; development falls back to ephemeral in-process random values.
- The NextAuth email fallback in `isFounderAuthenticated()` requires **both** a matching `FOUNDER_CONFIG.email` **and** a truthy `session.user.emailVerified` flag so an unverified account cannot claim founder access.

## 3. Authorization & Multi-Tenant Isolation
- **Growth OS Server Actions** (`frontend/src/lib/actions/growth-os/*`): Require verified founder authentication or `role === "ADMIN"`.
- **Subscription Creation** (`/api/create-subscription`): Requires authenticated NextAuth session (`401`), verifies `business.ownerId === session.user.id` when `businessId` is supplied (`403`), and rejects unvalidated `razorpayPlanId` overrides (`400`).
- **Order Creation** (`/api/create-order`): Strictly rejects appointment booking payments (`bookingId` / `orderType === "booking"`), resolves plan pricing server-side via `PLANS_CONFIG`, rejects amount mismatches, and uses only `session.user.id` rather than client-supplied `userId`.

## 4. Rate Limiting
- Implemented in `frontend/src/lib/rate-limit.ts`.
- `checkRateLimitAsync(key, options)` calls the Upstash Redis REST API (`/pipeline` with `INCR` + `PTTL`, plus `/pexpire`) when both `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are configured.
- When Redis environment variables are unset or a Redis request fails, `checkRateLimitAsync` automatically falls back to the synchronous in-memory token bucket (`checkRateLimit`), which enforces TTL sweeps and a hard entry cap (`HARD_CAP_MAX_ENTRIES = 5_000`).
- Wired via `await checkRateLimitAsync(...)` on:
  - `frontend/src/lib/auth.ts` (`nextauth_login:<normalizedEmail>`, 10 per 15 min)
  - `frontend/src/app/api/founder/auth/route.ts` (`founder_login_<ip>`, 5 per 15 min)
  - `frontend/src/app/api/create-order/route.ts` (`create_order_<ip>`, 15 per 1 min)
  - `frontend/src/app/api/create-subscription/route.ts` (`create_sub:<userId>:<ip>`, 15 per 15 min)

## 5. Webhooks & Health Endpoint
- `/api/v1/webhooks` fails closed (HTTP `500`) if neither `DOCODO_WEBHOOK_SECRET` nor `RAZORPAY_WEBHOOK_SECRET` is configured, and returns HTTP `401` when the signature header is missing.
- `/api/v1/health` returns HTTP `503` with a sanitized `DEGRADED` payload when `prisma.$queryRaw` fails, avoiding leaking raw database error messages or connection details.

## 6. HTTP Security Headers & CSP
- Configured in `frontend/next.config.ts`:
  - `X-Content-Type-Options: nosniff`
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy` restricting camera, microphone, geolocation, and allowing Razorpay payment origin
  - `X-Frame-Options: DENY` and `frame-ancestors 'none'` on non-`/book` routes (with `/dashboard/:path*` and `/auth/:path*` explicitly reinforced); `/book/:path*` allows `frame-ancestors *` so clinics can embed their booking page.
- `frontend/src/middleware.ts` generates a per-request nonce and sets `Content-Security-Policy-Report-Only` with `'strict-dynamic'` for script hardening evaluation.

## 7. Supply Chain & CI
- [`.github/dependabot.yml`](../../.github/dependabot.yml) schedules weekly dependency update PRs for `npm` (`/frontend`) and `github-actions` (`/`).
- Automated checks run via `.github/workflows/ci.yml`.
- Regression and security tests live in `frontend/src/tests/` (including `audit_security_fixes.test.ts`, `founder.test.ts`, `seo_security_headers.test.ts`, and `sec_hardening_phase_a.test.ts`).

## 8. Known Limitations & Ongoing Hardening
- If `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are not set in a deployment environment, rate limiting falls back to per-instance memory and is not globally shared across serverless workers.
- Enforcing CSP on non-`/book` routes still permits `'unsafe-inline'` and `'unsafe-eval'` while the nonce-based CSP is monitored in `Content-Security-Policy-Report-Only` mode.
- The `Credentials` provider login check in `frontend/src/lib/auth.ts` keys the rate limit on normalized email only; combining with client IP limits can further reduce distributed account lockout risk.
