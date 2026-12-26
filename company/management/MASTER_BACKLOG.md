# Master Company Backlog (`MASTER_BACKLOG.md`)

**Last Updated:** 2026-12-26  
**Sprint Status:** Sprint 1 awaiting founder approval before modifying application code.

## Sprint 1 — Revenue Integrity, Legal Truth, Trust & P1 Security Closure (Proposed)

| Task ID | Pri | Dept / Role | Scope | Deps | Acceptance Criteria | Reviewer | Status |
| :--- | :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **DOC-101** | P0 | Backend Eng | Fix `verify-payment/route.ts`: non-2xx + Telegram alert on provisioning failure, honor `contract.setupFeeInr`, cross-check `body.email` vs `rzpOrder.notes.customerEmail`, dedupe activation email, isolate legacy booking-`PAID` path. | Founder approval | Failed provisioning returns `500` + alert; custom fee & mismatch tests pass. | Security / Finance | `READY` (awaiting approval) |
| **DOC-102** | P0 | Legal / Marketing / Design | Retire `CARE_PLANS` (`07-CarePlans.tsx`); align `metadata.ts` JSON-LD to `PLANS_CONFIG`; verify/remove `4.95/210`, `"Private Limited"`, `CASE_STUDIES`, and synthetic `"Dr. Rajesh Kulkarni"` testimonial; fix RBI PA & `"never leaves India"` copy; fix `1280x800` hero CTA fold, duplicate Starter badges, footer personal links, `"Silicon-ware"` typo. | Founder decisions #1–#3 | Single pricing truth; hero CTAs above the fold at `1280x800`; zero unverified claims. | Founder / Legal | `BLOCKED` (founder decisions) |
| **DOC-103** | P1 | Security Eng | Escape `<` as `\u003c` in 3 JSON-LD sinks; preserve full CSP directives on `/book/:path*` with `frame-ancestors *`; tighten `/((?!book(?:/|$)).*)`. | Founder approval | Regression test confirms `<script>` escaped; `/book/:slug` emits full CSP. | Security Lead | `READY` (awaiting approval) |
| **DOC-104** | P1 | Backend / SRE | Migrate all `9` sync `checkRateLimit` sites (5 API routes + 4 server actions) to `checkRateLimitAsync`; add IP+email keying in `auth.ts:55`. | Upstash env (optional fallback) | Zero prod sync `checkRateLimit(` calls outside `rate-limit.ts`. | Security Lead | `READY` (awaiting approval) |
| **DOC-105** | P1 | Security Eng | Isolate DAAMP-2026 secret (`AI_AGENT_SECRET`), shorten TTL, gate `book:appointments` / 120 rpm on verification. | Founder approval | Rotating `AUTH_SECRET` doesn't break agent tokens; unverified agents throttled. | Security Lead | `READY` (awaiting approval) |
| **DOC-106** | P1 | DevOps / DNS | Merge `chore/sec-01-prisma-overrides` (`c9963ca`), add SPF/`_dmarc`/DKIM, collapse 2-hop redirect to `308`. | Founder DNS/Vercel | Single-hop redirect; SPF + `_dmarc` visible in DNS. | SRE / Founder | `BLOCKED` (founder access) |
| **DOC-107** | P1 | Product / Backend | Fix `PILOT` infinite 14-day rollover (`entitlement-service.ts:89-99`) and align 2h reminders cron/copy (`reminders/route.ts:152-170`). | Founder decision #4 | Pilot & reminders match approved policy. | Product Lead | `BLOCKED` (founder decision) |
| **DOC-108** | P2 | Ops / Docs | Maintain `AGENTS.md`, `COMPANY_CHARTER.md`, and `/company/` KB populated strictly with verified facts. | None | Files committed on `chore/company-os-init`. | Audit | `IN REVIEW` |

## Sprint 2 — Hardening & Hygiene (Queued)
- **DOC-201:** Reconcile Prisma vs Supabase migrations; fix `rejectUnauthorized: false` TLS (`prisma.ts:48`); align `prisma`/`@prisma/client`/`@prisma/adapter-pg` patch versions.
- **DOC-202:** Add `npm audit --omit=dev` and Playwright smoke test to `.github/workflows/ci.yml`; sanitize raw `error.message` across `16` API routes.
- **DOC-203:** Fix `greetings` cron pagination/entitlement/idempotency; propagate `emailVerified` or remove dead branch in `founder-auth.ts`.
- **DOC-204:** Split/archive legacy `ak/` desktop assistant; consolidate duplicate legal/auth routes; update README & archive stale `docs/audit*`.
- **DOC-205:** Instrument verified analytics baseline before moving Growth OS out of simulation mode.
