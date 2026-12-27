# Docodo — Clinic Outreach Playbook (Mom Test Field Guide)

**Owner:** B2B Sales Analyst (`DOC-EMP-024`) → **Reviewed by:** CRO (`DOC-EMP-008`)  
**Status:** `READY FOR FOUNDER FIELD VISITS` *(Zero unsolicited messages sent. Script B requires explicit opt-in.)*  
**Single Offer (Only What Works Today):** Booking page + WhatsApp patient reminders — **14-day free trial, up to 50 bookings**, then **Starter `₹1,499/mo`** or **Growth `₹3,499/mo`** (0% commission; Direct Clinic UPI or Pay at Venue). Do **not** mix in the Smart OPD Kit (`₹5,999 + ₹1,799/mo`) during clinic visits.

## 1. Next Two Weekends Field Plan
1. List **30 small dental and skin clinics** clustered close together.
2. Visit **20 clinics** during slack OPD hours; ask for the doctor or whoever runs the desk.
3. **Ask BEFORE you pitch (The Mom Test — past behaviour only):**
   - *"How did bookings work yesterday?"*
   - *"How many patients didn't turn up this week?"*
   - *"What have you tried?"*
4. Show `/book/demo-clinic` **only** if they describe a real booking or no-show problem Docodo solves.
5. Send **Script B** on WhatsApp **only** to people who explicitly agreed to receive it (WhatsApp Business opt-in policy).

## 2. Scripts

### Opening Line (Walk-In)
> *"Doctor, I'm Ameya, I built a booking tool for small clinics. Before I show it, how do patients book with you today?"*

### Script B — Opt-In WhatsApp Follow-Up (Only After Permission)
> "Dr. [Name], sharing the sample clinic booking page from our chat: `https://www.docodo.in/book/demo-clinic?utm_source=whatsapp&utm_medium=organic&utm_campaign=clinic_visits`. Trial is **14 days, up to 50 bookings (`₹0`)**, then `₹1,499/mo` (Starter) or `₹3,499/mo` (Growth). Patients pay your clinic directly by UPI or at the desk."

### Short Email / LinkedIn Note (Opt-In / Warm Only)
> **Subject:** Sample booking page for [Clinic Name]  
> "Hi Dr. [Name], I built a simple booking page + patient reminder tool for small clinics. Consultation fees go straight to your clinic (UPI or desk, no commission). Free trial: **14 days, up to 50 bookings**. Sample: `https://www.docodo.in/book/demo-clinic?utm_source=linkedin&utm_medium=organic&utm_campaign=clinic_visits`."

## 3. Common Objections (Honest Answers Only)
1. **"We already have a receptionist."** → *"It doesn't replace your receptionist — it cuts repeat 'what time are you open / is 5 PM free' messages so she can focus on walk-ins."*
2. **"We already use Practo / Google Maps."** → *"Keep both for finding new patients. Use Docodo for repeat and walk-in patients who already know your clinic."* *(Do NOT say Google Maps charges booking commissions — it doesn't.)*
3. **"Does Docodo hold our patient payments?"** → *"No. Patients pay straight to your clinic by UPI or at the desk. Docodo only bills the clinic's monthly SaaS plan."*
4. **"What reminders actually send automatically?"** *(Verified against `frontend/src/app/api/cron/reminders/route.ts`)* →
   - Cron runs **automatically once daily at 07:30 IST** (`0 2 * * *` UTC) on **Growth / Concierge** plans, skipping opted-out patients.
   - **Who receives them:** **The patient** (not the clinic):
     - **Next-day appointments (`REMINDER_24HR`):** automatic WhatsApp + email to the patient.
     - **Same-day 07:15–10:00 IST appointments (`REMINDER_2HR`):** automatic morning WhatsApp to the patient. *(Afternoon/evening same-day appointments receive only the 24h reminder sent the morning before.)*

## 4. Visit Log & Decision Thresholds (Suggested Starting Targets)
Log for every clinic visited: **problem described · demo seen · trial started · bookings received · paid**.
- **Fewer than 5 of 20** describe a real booking/no-show problem → **change the segment or the offer**.
- **Fewer than 3 of 20** start a trial → **fix the pitch or the demo**.
- **Trials start, 0 pay** → **stop visiting new clinics and find out why first**.
