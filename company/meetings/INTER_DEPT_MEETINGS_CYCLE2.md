# Inter-Department Meetings — Cycle 2 (Post-PR #18 `acd6317`)

## Meeting A — Finance × Engineering × Security: Invoicing & Serverless Email Reliability
- **Attendees:** VP Finance Ops (`DOC-EMP-026`), Principal Backend (`DOC-EMP-012`), Senior Full-Stack Billing (`DOC-EMP-029`, replacing `DOC-EMP-014`), Principal AppSec (`DOC-EMP-016`).
- **Verified Conflict:** Two live invoice paths diverge:
  - `verify-payment/route.ts:493-506` calls `sendWelcomeWithInvoiceEmail` (`invoice-email-service.ts`: SAC `998313`, placeholder GSTIN `27AABCD1234E1Z5`, random invoice number, `Math.round` tax split, unescaped `activationUrl`/`resetUrl`, **un-awaited** fire-and-forget call, hardcoded `billing@docodo.in`).
  - `webhook-queue.ts:546-565` calls `createSaasReceiptData` + `renderSaasReceiptHtml` (`saas-receipt.ts`: SAC `998314`, proper `escapeHtml`, `sgst = totalTax - cgst`, `await`ed send).
- **Agreed Decision (`DOC-301`, `DOC-302`):** Unify both onto `saas-receipt.ts` (SAC `998314`, env-driven `DOCODO_GSTIN` or non-GST Bill of Supply if below threshold), `await` email sends in `verify-payment`, wrap all email URLs in `escapeHtml(...)`, and respect `RESEND_FROM_EMAIL`.

## Meeting B — Growth/SEO × Design × Sales: Live Post-Deploy Polish & Pricing Drift
- **Attendees:** CMO (`DOC-EMP-007`), CDO (`DOC-EMP-009`), Lead Live QA (`DOC-EMP-020`), SEO Specialist (`DOC-EMP-023`, PIP), B2B Sales (`DOC-EMP-024`, PIP).
- **Verified Findings:**
  - Live `https://www.docodo.in/` passed every Sprint 1 & 2 check (hero fold, mobile widgets, `₹0/₹1,499/₹3,499/₹7,999`, `Docodo Technologies`, `/demo`, `/refund-policy`, `/case-studies`).
  - Remaining leaks: `/pricing` has `h1` count `0` (uses `h2`), `/case-studies` cards still say `"Growth Care Plan"` / `"Starter Care Plan"`, `LeadGeneratorEngine.ts:133-183` still pitches `₹2,499/mo` (including `wa.me` URL) & `₹999/mo`, `ProductCatalogAgent.ts:74,108,140,172` has off-catalog prices.
- **Agreed Decision (`DOC-303`, `DOC-304`):** Upgrade `/pricing` heading to semantic `<h1>`, rename `"Care Plan"` labels on `/case-studies`, add a compact Case Studies highlight on `/`, and bind `LeadGeneratorEngine.ts` + `ProductCatalogAgent.ts` directly to `PLANS_CONFIG`.

## Meeting C — SRE × AI × CAO: Environment Hygiene & Honest Founder Metrics
- **Attendees:** Head of SRE (`DOC-EMP-018`), Head of AI (`DOC-EMP-027`), CPO (`DOC-EMP-003`), CAO (`DOC-EMP-010`).
- **Verified Findings:**
  - `.env.example` documents `23` vars; `frontend/src/` references `66` unique `process.env.*` vars (**42** real app vars undocumented, plus `.env.example:26,28` defaults to apex `https://docodo.in`).
  - `frontend/src/lib/actions/growth-os/revenue-os.ts:64-78` returns hardcoded fake metrics (`pipelineValueINR: 485000`, `mrrINR: 124950`, `qualifiedLeadsCount: 142`).
- **Agreed Decision (`DOC-305`, `DOC-306`):** Sync root + `frontend/.env.example` to document all 42 vars with `https://www.docodo.in` defaults; replace hardcoded `revenue-os.ts` metrics with real DB queries or label clearly as `"Preview Simulation Data"`.
