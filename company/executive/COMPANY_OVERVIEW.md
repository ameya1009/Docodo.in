# Company Overview & Health Baseline

**Last Updated:** 2026-12-26 (Phase 1 Read-Only Discovery)  
**Verified Branch:** `chore/sec-01-prisma-overrides` @ `c9963ca`  
**Live Domain:** `https://www.docodo.in/` (2-hop redirect from `http://docodo.in`)

## Stage & Identity
- Solo-founder, pre-scale B2B SaaS pivoting from broad local services to Indian clinics/doctors.
- Single-founder dependency: founder identity (`ameyakshirsagar@docodo.in`, `+919284310604`) is hardcoded in `frontend/src/lib/constants.ts:4-5` and defaults in `frontend/src/lib/founder-auth.ts:10-14`.
- **Commercial Metrics (Customers, MRR, Traffic, Retention):** `UNVERIFIED` (no live DB/analytics/Razorpay dashboard access).
- **FHIR Decision:** Explicitly deferred by founder (`"NO, you don't need FHIR right now"`).

## Product Inventory Snapshot
| Module | Status | Notes |
| :--- | :--- | :--- |
| Marketing site & clinic SEO pages | Live (with contradictions) | Dual pricing tables (`PLANS_CONFIG` vs `CARE_PLANS`), unverified rating/case studies, above-the-fold H1 clip on desktop `/` |
| Public Booking Storefront (`/book/[slug]`) | Implemented | Iframe-embeddable; `/book/:path*` CSP currently drops non-`frame-ancestors` directives |
| NextAuth v5 Credentials Auth (`auth.ts`) | Implemented | Google OAuth not wired; email-only rate limit (`auth.ts:55`); `emailVerified` not propagated to session |
| Merchant Dashboard (`/dashboard/*`) | Implemented | Multi-tenant queries scoped by `businessId` |
| Razorpay SaaS Checkout & Contracts | Implemented (bugs open) | `verify-payment` swallows provisioning errors (`446-447`), hardcodes `4999` (`238`), skips guest email cross-check (`268-337`), double activation emails |
| WhatsApp Inbound AI & DPDP Opt-Out | Implemented | `OptOutLog` + `STOP` + `isBotPaused` takeover; `WHATSAPP_*` live env `UNVERIFIED` |
| Reminders & Greetings Crons | Partial / Misaligned | Daily `0 2 * * *` cron breaks 2h reminders (covers 07:15–10:00 IST); `greetings` capped at 20 businesses / 50 customers |
| Growth OS (`dashboard/growth-os/*`) | Simulation | Founder-gated; 7 social/Places adapters run in simulation mode |
| Oracle Free Tier Bundle | Undeployed | `deploy/oracle-free-tier/docker-compose.yml` has default password `change_me_strong_password` |
| Legacy `ak/` Python Desktop Assistant | Unrelated / Mixed in Root | Separate product; scheduled for archival/split in Sprint 2 |

## Company Health Dashboard
| Category | Weight | Score | Coverage | Primary Weakness |
| :--- | :-: | :-: | :--- | :--- |
| Product & customer value | 15 | 9/15 | Repo + desktop `/` | Conflicting pricing tables, simulation-only Growth OS, infinite Pilot |
| Software engineering | 10 | 7/10 | Repo | `verify-payment` bugs, double emails, raw `error.message` in 16 routes |
| Architecture & scalability | 10 | 6/10 | Repo | Dual migrations, in-memory limiters, `Pool({ max: 10 })`, silent proxy fallback |
| Cybersecurity | 15 | 9/15 | Repo (prod `UNVERIFIED`) | JSON-LD XSS, TLS `rejectUnauthorized: false`, DAAMP-2026 token issues, 9 sync limiters |
| Quality assurance | 10 | 6/10 | Repo | 42 mocked test files; no CI E2E; inner routes pending re-audit |
| Infrastructure & reliability | 10 | 6/10 | Partial (DNS/HTTP live) | Daily cron vs 2h reminders; 2-hop redirect; prod migrations/env `UNVERIFIED` |
| UI/UX | 10 | 5/10 | Desktop `/` only | Above-the-fold CTA clip; synthetic persona testimonial; duplicate badges |
| Marketing & acquisition | 5 | 3/5 | Partial | Unverified `4.95/210` schema, no SPF/`_dmarc`, apex vs `www` split |
| Sales & revenue | 5 | `UNVERIFIED` | Repo only | Zero verified live customers/MRR |
| Finance & cost efficiency | 5 | 3/5 | Repo only | Swallowed provisioning errors, hardcoded `4999`, `CARE_PLANS` drift |
| Operations & documentation | 5 | 3/5 | Repo | Solo-founder bottleneck, stale `docs/audit*`, `ak/` mixed in root |

**Technical Readiness (verified repo categories):** `57 / 95` (Sales & revenue excluded as `UNVERIFIED`).
