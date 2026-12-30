# Internal Case Study — Docodo Cycles 1–5 Lessons Learned

**Audience:** All Active Pods (`Discovery & CS`, `Core Eng & Ops`, `Security & QA Gate`, `Lean Enablement`)  
**Scope:** Real, verified evidence from PR #2–#18, Defect Sweep (`b368654`, `725f8d4`), AppSec Audit (`7760937`), and Hackathon (`59254c9`).

## 1. What Actually Worked (Pros — Keep Doing)
1. **Reading the real code beat every assumption:**
   - Reading `cron/reminders/route.ts` showed it emails/messages **patients** once daily at `07:30 IST` (not a "clinic digest", not hourly 2h reminders).
   - Scanning all **175 commits** (not just `-n 30`) caught the real historical Razorpay live key leak (`2874e1f`).
   - Testing `razorpay.ts`, `clinic-faq.ts`, and `invoice-email-service.ts` with edge inputs caught whitespace/uppercase `"PLACEHOLDER"`, ASCII substring (`"fee"` in `"feedback"`), `"बंद"` HI/MR misdetection, and eager sequence burning.
2. **Independent review + Rule 5 mutation proofs caught silent regressions:**
   - Review caught the `contractId` spoofing bypass in `verify-payment`, quadratic duplicate rows in `POST /api/founder/leads`, the `WebhookQueueManager.enqueue` `upsert` TOCTOU regression, and 7 multi-line `error.message` leaks.
3. **Lean Pre-Seed structure cut noise immediately:**
   - Shrinking 28 enterprise roles → **4 lean Pre-Seed pods** stopped inventing fake departments/metrics and put the focus back on **20 Pune clinic visits**.
4. **Staying on PostgreSQL (`Supabase`) prevented overengineering:**
   - Zero need for MongoDB, ElasticSearch, Cassandra, or ClickHouse today; Upstash Redis REST is strictly an optional rate-limit TTL add-on with `2.5s` timeout.

## 2. What Went Wrong (Cons — Never Repeat)
1. **Shallow scans & happy-path assumptions create false confidence:**
   - First secret scan checked only `-n 30` and missed `2874e1f`.
   - Single-line regex error scan missed 7 real multi-line `NextResponse.json` leaks.
   - Naive `includes()` keyword matching broke clinical safety (`"What is normal bp? fee?"`).
2. **Shipping marketing claims ahead of code or permission:**
   - Earlier copy claimed `"Indian VPS / never leaves India"`, `"DPDP Act 2023 Encrypted"`, `"40% fewer missed leads"`, `"Pvt Ltd"`, `4.95/210` reviews, and quoted a synthetic demo persona as a testimonial.
3. **Over-building before real-world validation:**
   - **`520` passing mocked unit tests** still do **not** prove a real Pune dentist will pay `₹1,499/mo`.

## 3. Concrete Team Habits for Accuracy, Problem-Solving & Growth
| Habit | Rule for Every Pod |
| :--- | :--- |
| **1. Test the failure path first** | Reproduce the bug before fixing (`4 failed → 15 passed`); mutate code to prove every new security/integrity test actually fails. |
| **2. Full-scope scans over shortcuts** | Scan all commits for secrets (`gitleaks`), use word-boundary/AST checks over single-line regexes, and inspect actual callers (`FounderDashboardClient.tsx`) before changing API payloads. |
| **3. Truth beats hype in copy & metrics** | Never publish a stat, entity suffix, rating, residency claim, or testimonial without source evidence + permission. Label mock data `isSimulated: true`. |
| **4. Re-use before adding infra** | Start with PostgreSQL; add a second store/tool only when Postgres measurably fails to handle the job. |
| **5. Measure real clinics, not code volume** | Code, CI, and SEO basics are now clean. Next growth breakthrough comes from **20 in-person Pune clinic visits (Mom Test)**, logged honestly in `company/sales/visit-log.csv`. |
