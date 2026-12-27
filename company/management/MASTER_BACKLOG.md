# Master Company Backlog (`MASTER_BACKLOG.md`)

**Last Updated:** 2026-12-27 (Cycle 3 — Sprint 3 `DOC-301`–`DOC-307` completed locally on `chore/sprint-3-billing-polish`)  
**Sprint Status:** Sprints 1 & 2 merged & live (`acd6317`). Sprint 3 (`DOC-301`–`DOC-307`) complete locally — see `company/reports/ALL_HANDS_REPORT_CYCLE3.md`.

## Sprint 1 — Revenue Integrity, Legal Truth, Trust & P1 Security Closure (Proposed)

| Task ID | Pri | Dept / Role | Scope | Deps | Acceptance Criteria | Reviewer | Status |
| :--- | :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **DOC-101** | P0 | Backend Eng | Fix `verify-payment/route.ts`: non-2xx + Telegram alert on provisioning failure, authoritative `contractId` binding in `create-order` + `verify-payment`, honor `contract.setupFeeInr`, cross-check `body.email` vs `rzpOrder.notes.customerEmail`, dedupe activation email. | None | Failed provisioning returns `500` + alert; spoofing/custom fee/mismatch tests pass. | Security / Finance | `COMPLETED` (branch `chore/sprint-1-integrity-security`) |
| **DOC-102** | P0 | Legal / Marketing / Design | Retire `CARE_PLANS` drift (`07-CarePlans.tsx`); align `metadata.ts` JSON-LD to `PLANS_CONFIG`; remove `4.95/210`, `"Private Limited"` (header/footer/metadata), `"Dr. Patangankar"` in `05-WhatsAppDemo.tsx`, synthetic `"Dr. Rajesh Kulkarni"` testimonial; fix RBI PA & `"never leaves India"` copy; fix hero fold, widget overlaps, duplicate `/pricing` header, `/demo` self-link, Starter badges, `"Silicon-ware"`, `"Channel 2"`. | None | Single pricing truth; zero unverified claims on Sprint 1 surfaces. | Founder / Legal | `COMPLETED` (live browser re-check pending deploy) |
| **DOC-103** | P1 | Security Eng | Escape `<` as `\u003c` via `safeJsonLdStringify` in 3 JSON-LD sinks; preserve full CSP directives on `/book/:path*` with `frame-ancestors *`; tighten `/((?!book(?:/|$)).*)`. | None | Regression test confirms `<script>` escaped; `/book/:slug` emits full CSP. | Security Lead | `COMPLETED` (branch `chore/sprint-1-integrity-security`) |
| **DOC-104** | P1 | Backend / SRE | Migrate all `9` sync `checkRateLimit` sites (5 API routes + 4 server actions) to `checkRateLimitAsync`; add IP+email keying in `auth.ts`. | Upstash env (optional fallback) | Zero prod sync `checkRateLimit(` calls outside `rate-limit.ts`. | Security Lead | `COMPLETED` (branch `chore/sprint-1-integrity-security`) |
| **DOC-105** | P1 | Security Eng | Isolate DAAMP-2026 secret (`AI_AGENT_SECRET`), shorten TTL to 7 days, read-only default scopes. | None | Rotating `AUTH_SECRET` doesn't break agent tokens; unverified agents restricted. | Security Lead | `COMPLETED` (branch `chore/sprint-1-integrity-security`) |
| **DOC-106** | P1 | DevOps / DNS | Merge `chore/sec-01-prisma-overrides` (`c9963ca`), add SPF/`_dmarc`/DKIM, collapse 2-hop redirect to `308`. | Founder DNS/Vercel | Single-hop redirect; SPF + `_dmarc` visible in DNS. | SRE / Founder | `BLOCKED` (founder access) |
| **DOC-107** | P1 | Product / Backend | Fix `PILOT` infinite 14-day rollover (`entitlement-service.ts`) and align reminders copy to daily morning digest (`reminders/route.ts`). | None | Pilot expires after 14 days; copy matches Hobby cron. | Product Lead | `COMPLETED` (branch `chore/sprint-1-integrity-security`) |
| **DOC-108** | P2 | Ops / Docs | Maintain `AGENTS.md`, `COMPANY_CHARTER.md`, and `/company/` KB populated strictly with verified facts. | None | Updated on `chore/sprint-1-integrity-security`. | Audit | `COMPLETED` |

## Sprint 2 — Hardening, Founder Decisions & Hygiene (`COMPLETED` on `chore/sprint-1-integrity-security`)
- **DOC-201 (`COMPLETED`):** Verified TLS (`rejectUnauthorized: true` by default with explicit `DATABASE_SSL_REJECT_UNAUTHORIZED=false` opt-out) in `frontend/src/lib/prisma.ts`; migration strategy documented in `company/engineering/ARCHITECTURE.md`.
- **DOC-202 (`COMPLETED`):** Added `npm audit --omit=dev --audit-level=high` to `.github/workflows/ci.yml`; sanitized raw `error.message` / `err?.message` responses across API & founder routes (mutation-tested).
- **DOC-203 (`COMPLETED`):** Hardened `cron/greetings/route.ts` with entitlement gating, same-day idempotency guard, bounded batch loops (`500`/`200`), and safe `whatsAppLog` optional checks; propagated `emailVerified` in `auth.ts`.
- **DOC-204 (`COMPLETED`):** Updated `README.md` test counts to `44` files / `445` tests; `ak/` desktop assistant left untouched per founder decision (`DEFERRED`).
- **DOC-205 (`COMPLETED`):** Hardened `deploy/oracle-free-tier/docker-compose.yml` (required password env var, `127.0.0.1:5678:5678` binding).
- **Founder Decisions Applied:** Sole proprietorship (`Docodo Technologies`, zero `Pvt Ltd` / `Private Limited` in `frontend/src/`), restored real `CASE_STUDIES` (`BIOgram Health Clinic`, `Dr. Patangankar Dental Clinic`), premium single-source pricing (`₹0 / ₹1,499 / ₹3,499 / ₹7,999`), Option A compliance copy, hard 14-day expiring Pilot, daily morning reminder digest on Hobby cron.
