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
- **Unresolved Uncertainties:** Actual paying clinic count, MRR, traffic, live Supabase schema state, Resend domain verification, and written permission for `BIOgram` / `Dr. Patangankar` case studies.
