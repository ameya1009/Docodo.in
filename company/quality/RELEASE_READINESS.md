# Release Readiness Assessment (`RELEASE_READINESS.md`)

**Last Updated:** 2026-12-26  
**Overall Verdict:** **CONDITIONAL / REQUIRES SPRINT 1 APPROVAL** (Do not treat as fully commercial-ready until P0 items close and live dashboards are verified.)

## Completed & Verified on Current Branches
- **PR #4 (`chore/sec-hardening-phase-a` → `main`):** Merged `f206fce` (SEC-02/03/06).
- **PR #17 (`chore/sec-01-deps-upgrade` → `main`):** Merged `05d9bc0` (`next@16.5.3` + `eslint-config-next@16.5.3` + `npm audit fix`).
- **`chore/sec-01-prisma-overrides` (`c9963ca`):** Pushed; `npm audit --omit=dev` = **`0` vulns**; CI `51958493828` and Vercel Preview both `success`. Ready for PR merge.
- **Dependabot Notice:** PR #8 (`@radix-ui/react-switch`) failed on stale `next@16.1.6` Turbopack `next/font/google` bug — rebase onto `main` (`05d9bc0`). PR #16 (`react` / `@types/react`) failed CI `Install Dependencies` — do not merge.

## Blockers Before Commercial Scale
1. **P0 Code/Copy:** `DOC-101` (`verify-payment`), `DOC-102` (`CARE_PLANS` / legal claims / synthetic testimonial / hero fold).
2. **P1 Security:** `DOC-103` (JSON-LD XSS + `/book` CSP), `DOC-104` (9 sync rate limiters), `DOC-105` (DAAMP-2026).
3. **External Dashboards (`UNVERIFIED`):** Apply Supabase migrations `20261214000000` & `20261214000001`, add Hostinger SPF/`_dmarc`/DKIM, collapse Vercel `307` → single-hop `308`, configure `UPSTASH_REDIS_REST_*`.
4. **Live QA Verified (2026-12-26, 2 Passes):**
   - **Desktop `/` (`1280x800`, `200 OK`):** 8-line H1 pushes subheadline & all 3 hero CTAs off-screen; synthetic demo persona `"Dr. Rajesh Kulkarni"` quoted as testimonial; duplicate Starter badges; personal footer handles & `"Channel 2"`.
   - **Mobile `/` (`375x812`, `200 OK`):** No horizontal overflow, but dual floating widgets overlap `"platform cuts."` and clip the top edge of `"Launch Doctor Workspace (15 Mins)"`.
   - **`/pricing` (`200 OK`):** Renders `PLANS_CONFIG` (`₹0/₹999/₹2,499/₹4,999`) only (footer still links `/care-plans`); duplicate stacked header blocks (`"Transparent Pricing"` + `"Transparent Clinical Pricing"`).
   - **`/book/demo-clinic` (`200 OK`):** Clean desktop render (`Aundh Skin & Dental Clinic — Dr. Priya Sharma`, 3 services).
   - **`/demo` (`200 OK`):** Interactive synthetic simulator; floating Docodo AI widget occludes `"Start Doctor Onboarding"` in Step 3; lower CTA links back to `/demo`.
   - **`/privacy-policy`, `/terms`, `/refund-policy` (`200 OK`):** Legal pages say `"Docodo Technologies"` while global footer says `"Docodo Technologies Pvt Ltd."`; `/refund-policy` cites `"Care Plans"`; floating Docodo AI widget covers `billing@docodo.in` on `/refund-policy`.
