# Docodo — All-Hands Executive & Department Report (Cycle 3 / Sprint 3)

**Date:** 2026-12-27  
**Branch:** `chore/sprint-3-billing-polish` (local, not pushed; `main` remains live at `acd6317`)  
**Founder Decision Applied:** **Non-GST Bill of Supply** default (`0%` GST, no placeholder GSTIN `27AABCD1234E1Z5`, `SAC 998314`, optional `process.env.DOCODO_GSTIN` only after GST registration).

## Department-by-Department Outcomes (Sprint 3: `DOC-301`–`DOC-307`)

| Task ID | Department / Owner | Deliverable Completed | Cycle 3 Review |
| :--- | :--- | :--- | :--- |
| **`DOC-301`** | Finance & Billing (`DOC-EMP-029` + `DOC-EMP-026` VP Finance Ops) | Removed placeholder GSTIN `27AABCD1234E1Z5`; switched default invoice to **Bill of Supply (Non-GST)** (`0%` tax, `"Non-GST Registered — Sole Proprietorship"`); standardized `SAC 998314` and zero-drift `sgst = totalTax - cgst` when `DOCODO_GSTIN` is set; respected `RESEND_FROM_EMAIL`; flipped default URLs to `https://www.docodo.in`; fixed `"tax invoice"` log message in Non-GST mode; **`await`ed** `sendWelcomeWithInvoiceEmail` in `verify-payment/route.ts`. | **PASS** — `DOC-EMP-029` passed onboarding probation (`RETAINED`). |
| **`DOC-302`** | Cybersecurity (`DOC-EMP-016` Principal AppSec + `DOC-EMP-030`) | Wrapped `activationUrl` & `resetUrl` in `escapeHtml(...)` in `invoice-email-service.ts`; hardened `razorpay.ts` `hasValidRazorpayConfig()` & `getRazorpayClient()` against empty, whitespace, and case-insensitive `"placeholder"` credentials at production runtime (build-phase fallback preserved). | **PASS** — `DOC-EMP-030` caught real bypass (`RETAINED`). |
| **`DOC-303`** | Sales (`DOC-EMP-024`, PIP) | Eliminated stale `₹999` / `₹2,499` / `%E2%82%B92499` pricing in `LeadGeneratorEngine.ts` and off-catalog prices in `ProductCatalogAgent.ts`, aligning to `PLANS_CONFIG`. | **PASS — `PIP CLEARED`** |
| **`DOC-304`** | Marketing & Design (`DOC-EMP-023` PIP + `DOC-EMP-022`) | Upgraded `/pricing` heading to semantic `<h1>`, removed `"Growth Care Plan"` / `"Starter Care Plan"` labels on `/case-studies`, updated `BlueprintProgressDashboard.tsx:213` to `SAC 998314`. | **PASS — `PIP CLEARED`** |
| **`DOC-305`** | Infrastructure & AI (`DOC-EMP-018` + `DOC-EMP-027`) | Synced root + `frontend/.env.example` (**0** missing `process.env.*` vars, identical files) and updated `NEXTAUTH_URL` / `NEXT_PUBLIC_APP_URL` defaults to `https://www.docodo.in`. | **PASS** |
| **`DOC-306`** | Product & Engineering (`DOC-EMP-029` + `DOC-EMP-003`) | Flagged `revenue-os.ts` static metrics explicitly as `isSimulated: true, dataSource: "PREVIEW_SIMULATION"`. | **PASS** |
| **`DOC-307`** | QA (`DOC-EMP-019` + `DOC-EMP-020` Lead Live QA) | Added `sprint3_billing_and_polish.test.ts` (**11** tests covering Non-GST Bill of Supply, GST rounding parity, `escapeHtml`, Razorpay runtime guard, `growth-os/` pricing, `revenue-os.ts` simulation flag, `SAC 998314`). | **PASS** |

## Verification Summary
- **Repo Scans:** Zero remaining `27AABCD1234E1Z5`, `998313`, `Growth Care Plan`, `Starter Care Plan`, or stale `LeadGeneratorEngine`/`ProductCatalogAgent` pricing; **0** missing `.env.example` vars; `ak/` untouched; no FHIR.
- **Full Suite:** Recorded cleanly after `vitest` finishes (see chat Rule 7 table).

## Remaining Manual Founder Items (External Dashboards Only)
1. Approve pushing/merging `chore/sprint-3-billing-polish` (and `chore/company-os-workforce`) into `main`.
2. Verify Vercel env vars: live `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`, `RAZORPAY_STARTER_PLAN_ID` (`₹1,499/mo`), `RAZORPAY_GROWTH_PLAN_ID` (`₹3,499/mo`), `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`. Leave `DOCODO_GSTIN` unset for Non-GST Bill of Supply.
3. Supabase SQL Editor: run `20261214000000_harden_rls_policies.sql` & `20261214000001_clinic_contract_ddl.sql`.
4. Hostinger DNS: add SPF (`TXT @`), `_dmarc` (`TXT _dmarc`), and Resend DKIM.
5. Vercel Domains: change `docodo.in` → `www.docodo.in` redirect from `307` to single-hop `308`.
6. Dependabot: rebase PR #8 (`@radix-ui/react-switch`); do not merge PR #16 (`react`/`@types/react`).
