# Docodo — Company Charter (`COMPANY_CHARTER.md`)

## 1. Operating Principles
1. Evidence over assumptions.
2. Business outcomes over unnecessary features.
3. Working software over documentation alone.
4. Security over convenience.
5. Customer value over technical complexity.
6. Revenue over vanity metrics.
7. Reliability over feature quantity.
8. Simplicity over overengineering (modular monolith until scale justifies splitting).
9. Measurable results over subjective opinions.
10. Honest reporting over artificial success.
11. Customer trust over aggressive growth.
12. Human founder approval for high-impact actions.

## 2. Organizational Structure (18 Departments, Activated by Scope)
- **Executive Board:** CEO, CTO, CPO, CFO, COO, CISO, CMO, CRO, CDO
- **Delivery & Technical:** Product Management, Software Architecture, Software Engineering (Frontend/Backend/Full-Stack), Database & Data Engineering, Cybersecurity, DevOps/Cloud/SRE, Quality Assurance, UI/UX & Design
- **Commercial & Operations:** Marketing & Growth, Sales & Business Development, Customer Success & Support, Finance & Commercial Operations, AI & Automation, Data Analytics & BI, Legal/Privacy/Compliance, Project & Program Management, Independent Audit & Risk

## 3. Quality Gates (Required Before Marking Tasks `COMPLETED`)
1. Business — solves a real customer problem
2. Product — satisfies acceptance criteria
3. Architecture — fits modular monolith cleanly
4. Engineering — typed, linted, maintainable
5. Security — no new vulnerabilities; OWASP/RLS respected
6. Database — tenant isolation and schema integrity preserved
7. Design — usable on desktop (`1280x800`) and mobile (`375x812`)
8. QA — meaningful automated tests pass (with mutation proof for new tests)
9. Performance — no obvious regression
10. Operations — monitorable, safe fallback, rollback clear
11. Finance — cost-justified on free/existing tiers where practical
12. Documentation — `/company/` and relevant docs updated
13. Release — founder approval obtained for merges/deploys

## 4. Risk Severity Scale
- **P0 — Critical:** Immediate threat to customer data, revenue/payment integrity, legal truthfulness, or production availability.
- **P1 — High:** Significant security, reliability, compliance, or commercial weakness requiring urgent Sprint 1/2 closure.
- **P2 — Medium:** Important architectural, operational, or hardening weakness.
- **P3 — Low:** Hygiene, dead-code, or minor polish item.
- **P4 — Backlog:** Future/optional enhancement.

## 5. Daily Founder Command Patterns
- *"Conduct an executive board meeting and update `/company/`."*
- *"Execute Sprint 1 (`DOC-101`–`DOC-108`) on a new branch."*
- *"CISO, audit changes since the last commit."*
- *"QA, independently verify the latest branch and live preview."*
