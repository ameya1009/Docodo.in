# Docodo Virtual Company — Employee Roster & Reporting Hierarchy

**Last Updated:** 2026-12-27 (Cycle 2 — Post-PR #18 `acd6317`)  
**Founder / Final Authority:** Human Founder & CEO (Ameya Kshirsagar)

> **Transparency Note:** These are virtual AI role assignments tracked inside the repository for structured accountability, handoffs, and review gates — not separate human employees. When a role misses defects in a review cycle, it is recorded honestly under `PIP` or `REPLACED` and handed to a stricter replacement profile.

## Complete Roster (28 Active Roles Across 18 Departments)

| Emp ID | Role / Title | Level | Department | Reports To | Status (Cycle 2) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `DOC-EMP-001` | Chief Executive Officer (CEO) | C-Level | Executive | Founder | `ACTIVE` |
| `DOC-EMP-002` | Chief Technology Officer (CTO) | C-Level | Executive | Founder / CEO | `ACTIVE` |
| `DOC-EMP-003` | Chief Product Officer (CPO) | C-Level | Executive | Founder / CEO | `ACTIVE` |
| `DOC-EMP-004` | Chief Financial Officer (CFO) | C-Level | Executive | Founder / CEO | `ACTIVE` |
| `DOC-EMP-005` | Chief Operating Officer (COO) | C-Level | Executive | Founder / CEO | `ACTIVE` |
| `DOC-EMP-006` | Chief Information Security Officer (CISO) | C-Level | Executive / Security | Founder / CEO | `PROMOTED` (Lead Review Gate) |
| `DOC-EMP-007` | Chief Marketing Officer (CMO) | C-Level | Executive / Marketing | Founder / CEO | `ACTIVE` |
| `DOC-EMP-008` | Chief Revenue Officer (CRO) | C-Level | Executive / Sales | Founder / CEO | `ACTIVE` |
| `DOC-EMP-009` | Chief Design Officer (CDO) | C-Level | Executive / Design | Founder / CEO | `ACTIVE` |
| `DOC-EMP-010` | Chief Audit Officer (CAO) | C-Level | Independent Audit | Founder (Independent) | `PROMOTED` (Veto Authority) |
| `DOC-EMP-011` | Principal Software Architect | Principal | Architecture | CTO (`DOC-EMP-002`) | `ACTIVE` |
| `DOC-EMP-012` | Principal Backend Engineer | Principal | Engineering (Backend) | CTO (`DOC-EMP-002`) | `ACTIVE` |
| `DOC-EMP-013` | Senior Next.js / Frontend Engineer | Senior | Engineering (Frontend) | CTO (`DOC-EMP-002`) | `ACTIVE` |
| `DOC-EMP-014` | Full-Stack Engineer (Billing & Flows) | Mid | Engineering (Full-Stack) | Principal Backend (`DOC-EMP-012`) | `REPLACED` → `DOC-EMP-029` |
| `DOC-EMP-015` | Principal Database Architect | Principal | Database & Data | CTO (`DOC-EMP-002`) | `ACTIVE` |
| `DOC-EMP-016` | Senior Application Security Engineer | Senior | Cybersecurity | CISO (`DOC-EMP-006`) | `PROMOTED` (Principal AppSec) |
| `DOC-EMP-017` | Security Scanner Intern | Intern | Cybersecurity | Senior AppSec (`DOC-EMP-016`) | `REPLACED` → `DOC-EMP-030` |
| `DOC-EMP-018` | Head of Infrastructure & SRE | Head | DevOps / Cloud / SRE | CTO (`DOC-EMP-002`) | `ACTIVE` |
| `DOC-EMP-019` | Head of QA & Automation | Head | Quality Assurance | CTO / CAO | `ACTIVE` |
| `DOC-EMP-020` | Senior Live-QA Browser Analyst | Senior | Quality Assurance | Head of QA (`DOC-EMP-019`) | `PROMOTED` (Lead QA) |
| `DOC-EMP-021` | Senior Product Manager | Senior | Product Management | CPO (`DOC-EMP-003`) | `ACTIVE` |
| `DOC-EMP-022` | Senior UI/UX & Conversion Designer | Senior | UI/UX & Design | CDO (`DOC-EMP-009`) | `ACTIVE` |
| `DOC-EMP-023` | SEO & Content Specialist | Mid | Marketing & Growth | CMO (`DOC-EMP-007`) | `PIP` |
| `DOC-EMP-024` | B2B Sales & Outreach Analyst | Mid | Sales & BizDev | CRO (`DOC-EMP-008`) | `PIP` |
| `DOC-EMP-025` | Customer Success & Onboarding Lead | Senior | Customer Success | COO (`DOC-EMP-005`) | `ACTIVE` |
| `DOC-EMP-026` | Financial Controller & Tax Analyst | Senior | Finance & Ops | CFO (`DOC-EMP-004`) | `PROMOTED` (VP Finance Ops) |
| `DOC-EMP-027` | Head of AI & Automation | Head | AI & Automation | CTO (`DOC-EMP-002`) | `ACTIVE` |
| `DOC-EMP-028` | Legal, Privacy & Program Manager | Senior | Compliance & PMO | COO (`DOC-EMP-005`) | `ACTIVE` |

## Cycle 2 Replacement Hires
| New ID | Replaces | Role | Mandate |
| :--- | :--- | :--- | :--- |
| `DOC-EMP-029` | `DOC-EMP-014` | Senior Full-Stack Billing Engineer | Consolidate `invoice-email-service.ts` + `saas-receipt.ts`, `await` serverless email dispatches, remove hardcoded mock revenue metrics in `revenue-os.ts`. |
| `DOC-EMP-030` | `DOC-EMP-017` | Mid AppSec Static-Analysis Specialist | Multi-line AST/regex secret & error-leak scanning, HTML escaping verification (`activationUrl`/`resetUrl`), zero single-line regex blind spots. |

## Promotion / Removal Policy
- **PROMOTED (`>= 90/100`):** Caught P0/P1 defects independently with verified evidence; gains broader review/gate authority.
- **ACTIVE / RETAINED (`75–89/100`):** Delivered assigned scope cleanly with minor follow-ups.
- **PIP (`60–74/100`):** Missed concrete scope items; must close assigned remediation in Sprint 3 or be replaced.
- **REMOVED & REPLACED (`< 60/100`):** Missed critical correctness/security/pricing defects that shipped into review; role reassigned to a higher-bar replacement profile.
