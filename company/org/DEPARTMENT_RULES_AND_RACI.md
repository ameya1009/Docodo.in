# Department Separation Rules & RACI Matrix

**Legend:** `R` = Responsible (does the work) · `A` = Accountable (senior owner / approves) · `C` = Consulted · `I` = Informed · `—` = **Forbidden from executing**

## Cross-Department RACI Matrix

| Work Domain | Exec (CEO/COO) | Product & Design | Eng / DB / SRE / AI | Security (CISO) | QA | Finance | Marketing / SEO | Sales / CS | Audit (CAO) | Founder |
| :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Company Strategy & Priorities | R | C | C | C | I | C | C | C | C | **A** |
| Pricing, GST / Bill of Supply | C | C | C (impl only) | C | C | **R** | C | C | C | **A** |
| Product Roadmap & Copy Truth | C | **R** | C | I | C | C | C | C | C | **A** |
| Feature & Bug Implementation | I | C | **R** | C | C | — | — | — | I | I |
| Database Migrations & RLS | I | — | **R** (DB) | **A** | C | — | — | — | C | **A** (prod) |
| Security Audit & Release Gate | I | — | C | **R/A** | C | — | — | — | **C** | I |
| Automated & Live Browser QA | I | C | C | C | **R/A** | — | I | I | **C** | I |
| SEO, Content & Positioning | I | C | C (tags only) | — | C | — | **R/A** | C | C | **A** (publish) |
| Lead Gen, Scripts & Sales Funnel | I | C | — | — | — | C | C | **R/A** | C | **A** (send) |
| CI/CD, Env Vars & Hosting | I | — | **R** (SRE) | C | C | C | — | — | I | **A** (prod) |
| Independent Audit & Veto | I | I | I | C | C | C | I | I | **R/A** | I |
| Performance Reviews & Hiring | **R** (COO) | C (own team) | C (own team) | C (own team) | C (own team) | C | C | C | **A** (fairness) | **A** (final) |

## Cross-Lane Escalation Protocol
When Employee A notices a defect outside their department's lane:
1. **DO NOT edit** the other department's code or docs directly.
2. **Log** the finding with exact file/line evidence in the meeting/report handoff.
3. **Route** the ticket to the owning department head in `MASTER_BACKLOG.md`.
4. **Verify** closure only via the owning reviewer + QA (`DOC-EMP-019`/`020`) + Audit (`DOC-EMP-010`).
