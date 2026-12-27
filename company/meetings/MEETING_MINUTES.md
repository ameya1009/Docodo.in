# Executive Conference Minutes (`MEETING_MINUTES.md`)

## Meeting #001 — Phase 1 Company Discovery & Sprint 1 Planning
- **Date:** 2026-12-26
- **Inputs:** Read-only repository audit (`chore/sec-01-prisma-overrides` @ `c9963ca`), live desktop `/` inspection (`https://www.docodo.in/` at `1280x800`), live DNS/redirect checks.
- **Key Disagreements & Challenges Raised:**
  - **CEO vs Feature Growth:** Building more modules (Growth OS, AI agents, Oracle VM) before fixing P0 trust/pricing contradictions and closing 5–10 paying clinics increases maintenance drag without validating demand.
  - **CISO vs Current Prod Config:** Even though `npm audit --omit=dev` reached `0` on `c9963ca` and repo SQL RLS is hardened, live Supabase migration application, Vercel WAF/env vars, Hostinger SPF/`_dmarc`, and employee endpoints remain `UNVERIFIED`.
  - **Legal/CPO vs Marketing Copy:** Claiming `"never leaves India"` VPS hosting, Razorpay appointment collection, `"Private Limited"`, `4.95/210` reviews, and quoting synthetic demo persona `"Dr. Rajesh Kulkarni"` as a testimonial expose Docodo to severe trust and regulatory risk.
  - **Finance vs Current Billing Code:** `verify-payment` swallowing provisioning errors (`200`), hardcoding `4999`, and `PILOT` rolling over forever break revenue integrity.
- **Decision (`REQUIRES APPROVAL`):** Execute Sprint 1 (`DOC-101`–`DOC-107`) on a dedicated feature branch once the Founder resolves the 5 open decisions in `implementation_plan.md`. No application code modified in Phase 1.
- **Unresolved Uncertainties:** Actual paying clinic count, MRR, traffic, live Supabase schema state, Resend domain verification, real sole-proprietorship GSTIN (replacing placeholder `27AABCD1234E1Z5` in `invoice-email-service.ts`), and matching live Razorpay plan IDs (`₹1,499/mo`, `₹3,499/mo`).

## Meeting #002 — Founder Decisions Recorded & Sprint 2 Execution
- **Date:** 2026-12-27
- **Founder Decisions:**
  1. **Legal Entity:** Sole proprietorship (`Docodo Technologies`) — all `Pvt Ltd` / `Private Limited` strings removed from `frontend/src/`.
  2. **Case Studies:** Confirmed `BIOgram Health Clinic` & `Dr. Patangankar Dental Clinic` are real — restored in `CASE_STUDIES`; unverified `4.95/210` rating remains removed.
  3. **Pricing Strategy:** Upgraded to premium market-aligned single source of truth: Pilot `₹0` (14-day hard-expiring), Starter `₹1,499/mo`, Growth `₹3,499/mo`, Done-For-You Concierge Setup `₹7,999` one-time (includes 30 days Growth).
  4. **Compliance, Pilot & Reminders:** Option A compliance copy (Direct Clinic UPI / Pay at Venue, certified cloud regions); hard 14-day expiring Pilot; daily morning reminder digest on Hobby cron (`0 2 * * *`).
  5. **Repo Scope:** Leave `ak/` untouched (`DEFERRED`); FHIR remains deferred.
- **Outcome:** Sprint 1 + Sprint 2 (`DOC-101`–`DOC-105`, `DOC-107`, `DOC-201`–`DOC-205`) verified with `tsc`, `eslint --quiet`, and `44/44` Vitest files (`445/445` tests) on `chore/sprint-1-integrity-security`.
