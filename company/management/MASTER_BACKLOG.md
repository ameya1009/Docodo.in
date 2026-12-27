# Master Company Backlog (`MASTER_BACKLOG.md`)

**Last Updated:** 2026-12-27 (Post-`3bffcd6` Field Readiness & Org Reorganization to 4 Lean Pre-Seed Pods)  
**Sprint Status:** All engineering work for Sprints 1–3 + `3bffcd6` field fixes **complete & green on `chore/company-os-orientation`** (CI `52091701238` + Vercel Preview `success`). Next bottleneck is **Founder-led clinic discovery** (20 Pune dental/skin clinics).

## Active Phase 1 Queue (0 → 10 Paying Clinics)
- **DOC-401 (`READY` — Founder):** Merge PR `chore/company-os-orientation` (`3bffcd6`+) → `main`.
- **DOC-402 (`READY` — Founder):** Test/print/scan `/tools/qr-standee`, add LinkedIn/WhatsApp UTM links, publish the 3 approved posts (`CAMPAIGN_KIT_CYCLE4.md`).
- **DOC-403 (`READY` — Founder):** List 30 & visit 20 small dental/skin clinics (Mom Test opening line; log problem, demo, trial, booking, paid).
- **DOC-404 (`BLOCKED` — Founder Dashboards):** Apply Supabase SQL migrations (`20261214000000` & `20261214000001`), add Hostinger SPF/`_dmarc`/DKIM, set Vercel `308` redirect, verify live Razorpay/Upstash env vars.
- **DOC-405 (`READY` — Pod 4 / `023`):** Check Google Keyword Planner search volumes before proposing any new SEO pages.

## Recently Closed (`3bffcd6` Field Readiness)
- Demo phone `+919823011223` → `+919284310604` (`demo-clinic.ts`).
- Removed `"40% fewer missed leads"` & `"30% fewer no-shows"` (`CASE_STUDIES = []`, `tools/page.tsx`).
- Removed `"DPDP Act 2023 Encrypted"` from `loading.tsx`, `DashboardHome.tsx`, `PlanGate.tsx`.
- Verified & documented exact reminder code (`api/cron/reminders/route.ts`: daily `07:30 IST`, sent to **patients** — next-day 24h WA+email + same-day 07:15–10:00 IST WA).
- Added QR standee `"Docodo Booking Page"` warning (`QrStandeeClient.tsx`).
- Reorganized 28-role enterprise chart → **4 lean Pre-Seed SaaS pods** grounded in web research.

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
