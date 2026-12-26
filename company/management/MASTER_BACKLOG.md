# Master Company Backlog (`MASTER_BACKLOG.md`)

**Last Updated:** 2026-12-26  
**Sprint Status:** Sprint 1 awaiting founder approval before modifying application code.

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

## Sprint 2 — Hardening & Hygiene (Queued)
- **DOC-201:** Reconcile Prisma vs Supabase migrations; fix `rejectUnauthorized: false` TLS (`prisma.ts:48`); align `prisma`/`@prisma/client`/`@prisma/adapter-pg` patch versions.
- **DOC-202:** Add `npm audit --omit=dev` and Playwright smoke test to `.github/workflows/ci.yml`; sanitize raw `error.message` across `16` API routes.
- **DOC-203:** Fix `greetings` cron pagination/entitlement/idempotency; propagate `emailVerified` or remove dead branch in `founder-auth.ts`.
- **DOC-204:** Split/archive legacy `ak/` desktop assistant; consolidate duplicate legal/auth routes; update README & archive stale `docs/audit*`.
- **DOC-205:** Instrument verified analytics baseline before moving Growth OS out of simulation mode.
