"""
Docodo.in Free End-to-End Doctor Problem Scraper & Lead Qualification Pipeline.

1. Mines public doctor/clinic operational pain points (Reddit / forums).
2. Discovers local clinics & 1-3 star patient reviews via Playwright (or --dry-run fixtures).
3. Classifies each clinic one-by-one via free-tier Gemini / Groq (with deterministic keyword fallback)
   into Docodo_Solvable vs Out_Of_Scope.
4. Extracts contact info (phone, email, address, website, social links) & generates personalized
   Email, WhatsApp wa.me 1-click link, and IG/LinkedIn DM drafts.
5. Exports 3-tab .xlsx via excel_exporter.py and optionally syncs to Docodo Founder API.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional

try:
    from automation.excel_exporter import export_leads_to_excel, sync_leads_to_docodo_api
except ImportError:
    from excel_exporter import export_leads_to_excel, sync_leads_to_docodo_api


# ─── DOCODO CAPABILITIES & OUT-OF-SCOPE BOUNDARIES ───────────────────────────

SOLVABLE_KEYWORDS = {
    "no_booking_page": ["no online booking", "no website", "book online", "appointment link", "whatsapp booking", "slot"],
    "missed_calls_reception": ["nobody picks up", "phone busy", "missed call", "call not answered", "receptionist", "front desk"],
    "long_wait_times": ["wait time", "2 hour wait", "waiting for hours", "queue", "crowd", "unorganized"],
    "no_shows_reminders": ["no show", "forgot appointment", "reminder", "follow up", "reschedule"],
    "low_google_reviews": ["bad review", "rating", "google review", "feedback"],
    "payment_friction": ["cash only", "no upi", "payment", "commission", "practo cut", "aggregator"],
}

OUT_OF_SCOPE_KEYWORDS = [
    "ehr",
    "emr",
    "electronic medical record",
    "ipd",
    "in-patient",
    "icu",
    "bed management",
    "pharmacy inventory",
    "pathology lab",
    "lis",
    "pacs",
    "dicom",
    "insurance tpa",
    "clinical diagnosis",
    "prescription software",
]


# ─── DRY-RUN REALISTIC FIXTURES ──────────────────────────────────────────────

DRY_RUN_REDDIT_PAIN_POINTS = [
    {
        "source": "reddit:r/indianmedschool",
        "title": "Patients keep calling clinic mobile at 11pm asking for tomorrow's OPD slots",
        "pain_point": "After-hours appointment calls & missed leads when receptionist is offline",
        "url": "https://www.reddit.com/r/indianmedschool/comments/example_opd_calls",
    },
    {
        "source": "reddit:r/medicine",
        "title": "30% OPD no-shows because patients forget evening follow-up appointments",
        "pain_point": "High patient no-show rate due to lack of automated WhatsApp reminders",
        "url": "https://www.reddit.com/r/medicine/comments/example_noshows",
    },
    {
        "source": "reddit:r/indianmedschool",
        "title": "Practo taking huge commission on every new patient booking for our dental clinic",
        "pain_point": "High aggregator commission on bookings instead of direct clinic UPI & booking link",
        "url": "https://www.reddit.com/r/indianmedschool/comments/example_commission",
    },
]

DRY_RUN_CLINICS = [
    {
        "clinic_name": "Kothrud Smile & Dental Care",
        "doctor_name": "Dr. Rohan Kulkarni",
        "phone": "+91 98220 11223",
        "email": "dr.rohan@kothrudsmile.in",
        "address": "Shop 4, Paud Road, Kothrud, Pune 411038",
        "city": "Pune",
        "website": "https://kothrudsmile.in",
        "social_links": {
            "instagram": "https://instagram.com/kothrudsmile",
            "linkedin": "https://linkedin.com/in/drrohankulkarni",
        },
        "rating": 3.4,
        "reviews_1_to_3_star": [
            "Nobody picks up the clinic phone between 1pm and 5pm. Had to walk in and wait 90 minutes.",
            "No online booking link available, receptionist only writes names in a paper register.",
        ],
        "source": "google_maps",
    },
    {
        "clinic_name": "Aundh Skin & Hair Studio",
        "doctor_name": "Dr. Sneha Deshmukh",
        "phone": "+91 97654 33445",
        "email": "care@aundhskinstudio.com",
        "address": "201, Seasons Mall Road, Aundh, Pune 411007",
        "city": "Pune",
        "website": "",
        "social_links": {
            "instagram": "https://instagram.com/aundhskinstudio",
            "facebook": "https://facebook.com/aundhskinstudio",
        },
        "rating": 3.8,
        "reviews_1_to_3_star": [
            "2 hour wait even after calling for an appointment. No automated WhatsApp reminder or slot confirmation.",
            "Doctor is great but reception never follows up on WhatsApp enquiries.",
        ],
        "source": "google_maps",
    },
    {
        "clinic_name": "Baner Ortho & Physio Center",
        "doctor_name": "Dr. Vikram Joshi",
        "phone": "+91 98901 55667",
        "email": "contact@banerortho.in",
        "address": "3rd Floor, Balewadi High Street, Baner, Pune 411045",
        "city": "Pune",
        "website": "https://banerortho.in",
        "social_links": {
            "linkedin": "https://linkedin.com/company/banerortho",
            "youtube": "https://youtube.com/@banerortho",
        },
        "rating": 3.6,
        "reviews_1_to_3_star": [
            "Multiple physiotherapists work here and they double-booked my slot twice.",
            "No online UPI booking confirmation and they have very few Google reviews despite 50+ daily patients.",
        ],
        "source": "google_maps",
    },
    {
        "clinic_name": "Sahyadri Multi-Specialty IPD & Pathology Hub",
        "doctor_name": "Dr. Amitabh Gokhale",
        "phone": "+91 98231 77889",
        "email": "admin@sahyadriipdhub.org",
        "address": "Plot 18, Shivajinagar, Pune 411005",
        "city": "Pune",
        "website": "https://sahyadriipdhub.org",
        "social_links": {},
        "rating": 3.1,
        "reviews_1_to_3_star": [
            "Looking for full hospital IPD bed management, ICU vitals EHR, and pathology lab LIS inventory integration.",
        ],
        "source": "google_maps",
    },
    {
        "clinic_name": "Viman Nagar Pediatric & Vaccination Clinic",
        "doctor_name": "Dr. Meera Patwardhan",
        "phone": "+91 99224 88990",
        "email": "hello@vimankidsclinic.in",
        "address": "12, Datta Mandir Chowk, Viman Nagar, Pune 411014",
        "city": "Pune",
        "website": "",
        "social_links": {
            "instagram": "https://instagram.com/vimankidsclinic",
        },
        "rating": 3.9,
        "reviews_1_to_3_star": [
            "Parents miss vaccination follow-ups because there are no 24h WhatsApp reminders.",
            "Practo charges high commission; wish the clinic had its own direct booking page.",
        ],
        "source": "google_maps",
    },
]


# ─── CONTACT & SOCIAL EXTRACTION HELPERS ─────────────────────────────────────

EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
PHONE_RE = re.compile(r"(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}")


def extract_contact_and_social_links(raw_text: str, website_url: str = "") -> Dict[str, Any]:
    """Extracts phone, email, and self-published social links from raw scraped text."""
    emails = EMAIL_RE.findall(raw_text or "")
    phones = PHONE_RE.findall(raw_text or "")

    social_links: Dict[str, str] = {}
    patterns = {
        "instagram": r"https?://(?:www\.)?instagram\.com/[A-Za-z0-9_.-]+",
        "facebook": r"https?://(?:www\.)?facebook\.com/[A-Za-z0-9_.-]+",
        "linkedin": r"https?://(?:www\.)?linkedin\.com/(?:in|company)/[A-Za-z0-9_.-]+",
        "youtube": r"https?://(?:www\.)?youtube\.com/@?[A-Za-z0-9_.-]+",
        "x": r"https?://(?:www\.)?(?:twitter|x)\.com/[A-Za-z0-9_.-]+",
    }
    for platform, pattern in patterns.items():
        match = re.search(pattern, raw_text or "", re.IGNORECASE)
        if match:
            social_links[platform] = match.group(0)

    return {
        "email": emails[0] if emails else "",
        "phone": phones[0] if phones else "",
        "website": website_url,
        "social_links": social_links,
    }


def build_wa_me_link(phone: str, message: str) -> str:
    """Builds a safe 1-click https://wa.me/<digits>?text=... URL."""
    digits = re.sub(r"\D", "", phone or "")
    if len(digits) == 10:
        digits = f"91{digits}"
    if not digits:
        return ""
    encoded = urllib.parse.quote(message, safe="")
    return f"https://wa.me/{digits}?text={encoded}"


# ─── SCRAPERS (REDDIT + PLAYWRIGHT GOOGLE MAPS) ──────────────────────────────

def scrape_reddit_pain_points(limit: int = 5, dry_run: bool = False) -> List[Dict[str, str]]:
    """Mines public doctor/clinic discussions from Reddit (or returns fixtures in dry-run)."""
    if dry_run:
        return DRY_RUN_REDDIT_PAIN_POINTS[:limit]

    results: List[Dict[str, str]] = []
    subreddits = ["indianmedschool", "medicine"]
    for sub in subreddits:
        url = f"https://www.reddit.com/r/{sub}/search.json?q=clinic+appointment+OR+reception+OR+no-show&restrict_sr=1&sort=new&limit={limit}"
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "DocodoResearchBot/1.0 (https://docodo.in)"},
        )
        try:
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                for child in data.get("data", {}).get("children", []):
                    post = child.get("data", {})
                    title = post.get("title", "").strip()
                    selftext = (post.get("selftext", "") or "")[:250].strip()
                    if title:
                        results.append({
                            "source": f"reddit:r/{sub}",
                            "title": title,
                            "pain_point": selftext or title,
                            "url": f"https://www.reddit.com{post.get('permalink', '')}",
                        })
        except Exception:
            continue

    return results[:limit] if results else DRY_RUN_REDDIT_PAIN_POINTS[:limit]


def scrape_google_maps_clinics(
    city: str = "Pune",
    specialty: str = "clinics",
    limit: int = 5,
    dry_run: bool = False,
) -> List[Dict[str, Any]]:
    """
    Scrapes Google Maps / Business Profiles for clinics & 1-3 star reviews via Playwright.
    In --dry-run mode, returns realistic fixture clinics.
    """
    if dry_run:
        clinics = []
        for c in DRY_RUN_CLINICS[:limit]:
            copy_c = dict(c)
            copy_c["city"] = city or copy_c["city"]
            clinics.append(copy_c)
        return clinics

    try:
        from playwright.sync_api import sync_playwright
    except ImportError as exc:
        raise RuntimeError(
            "Playwright is not installed. Run `pip install playwright && playwright install chromium` or use --dry-run."
        ) from exc

    query = urllib.parse.quote(f"{specialty} in {city}")
    search_url = f"https://www.google.com/maps/search/{query}"
    clinics: List[Dict[str, Any]] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36"
        )
        page = context.new_page()
        page.goto(search_url, timeout=30000)
        page.wait_for_timeout(3000)

        cards = page.locator('a[href*="/maps/place/"]')
        count = min(cards.count(), limit)

        for idx in range(count):
            try:
                cards.nth(idx).click()
                page.wait_for_timeout(2000)

                clinic_name = page.locator("h1").first.inner_text(timeout=3000).strip()
                main_loc = page.locator('div[role="main"]').first
                body_text = main_loc.inner_text(timeout=4000)

                hrefs = main_loc.locator("a[href]").evaluate_all(
                    "els => els.map(e => e.getAttribute('href') || '').filter(Boolean)"
                )
                combined_text = f"{body_text}\n" + "\n".join(hrefs)
                extracted = extract_contact_and_social_links(combined_text)
                phone = extracted["phone"]
                email = extracted["email"]

                address_loc = page.locator('button[data-item-id="address"]')
                address = address_loc.first.inner_text(timeout=1500).strip() if address_loc.count() else ""

                website_loc = page.locator('a[data-item-id="authority"]')
                website = website_loc.first.get_attribute("href") if website_loc.count() else ""

                rating = 0.0
                rating_match = re.search(r"(\d\.\d)\s*(?:stars|★|\()", body_text)
                if rating_match:
                    rating = float(rating_match.group(1))

                # Collect visible review snippets
                review_snippets: List[str] = []
                review_els = page.locator("span.wiI7pd")
                for r_idx in range(min(review_els.count(), 4)):
                    txt = review_els.nth(r_idx).inner_text().strip()
                    if txt:
                        review_snippets.append(txt)

                clinics.append({
                    "clinic_name": clinic_name,
                    "doctor_name": "",
                    "phone": phone,
                    "email": email,
                    "address": address,
                    "city": city,
                    "website": website or "",
                    "social_links": extracted["social_links"],
                    "rating": rating,
                    "reviews_1_to_3_star": review_snippets,
                    "source": "google_maps",
                })
                time.sleep(1.0)
            except Exception:
                continue

        browser.close()

    return clinics


# ─── ONE-BY-ONE LLM / KEYWORD PROBLEM CLASSIFIER ─────────────────────────────

def _deterministic_classify(clinic: Dict[str, Any], pain_points: List[Dict[str, str]]) -> Dict[str, Any]:
    """Zero-cost deterministic fallback classifier when no LLM API key is set."""
    reviews_text = " ".join(clinic.get("reviews_1_to_3_star") or [])
    combined = f"{clinic.get('clinic_name', '')} {reviews_text}".lower()

    # Check Out-of-Scope first
    for oos_kw in OUT_OF_SCOPE_KEYWORDS:
        if oos_kw in combined:
            return {
                "is_docodo_solvable": False,
                "detected_problem": f"Requires {oos_kw.upper()} / inpatient hospital clinical system",
                "out_of_scope_reason": f"Docodo focuses on outpatient booking, WhatsApp AI reception, reminders & direct UPI — not '{oos_kw}' clinical EHR/IPD/LIS.",
                "matched_docodo_features": [],
                "recommended_plan": "N/A",
            }

    matched_features: List[str] = []
    problems: List[str] = []

    if not clinic.get("website") or any(k in combined for k in SOLVABLE_KEYWORDS["no_booking_page"]):
        problems.append("No direct online booking link / patients forced to call or walk in")
        matched_features.append("Branded /book/[slug] Page")

    if any(k in combined for k in SOLVABLE_KEYWORDS["missed_calls_reception"]):
        problems.append("Missed clinic calls & front-desk overload")
        matched_features.append("24x7 AI WhatsApp Receptionist")

    if any(k in combined for k in SOLVABLE_KEYWORDS["long_wait_times"]):
        problems.append("Long OPD wait times & unorganized slot queue")
        matched_features.append("Slot-Based OPD Scheduling")

    if any(k in combined for k in SOLVABLE_KEYWORDS["no_shows_reminders"]):
        problems.append("Patient no-shows & missed follow-ups")
        matched_features.append("Automated 24h WhatsApp Reminders")

    if any(k in combined for k in SOLVABLE_KEYWORDS["low_google_reviews"]):
        problems.append("Low Google review volume compared to patient footfall")
        matched_features.append("Automated Google Review Collection")

    if any(k in combined for k in SOLVABLE_KEYWORDS["payment_friction"]):
        problems.append("High aggregator commissions / lack of direct UPI settlement")
        matched_features.append("0% Commission Direct Clinic UPI")

    if "multi" in combined or "physiotherapists" in combined or "doctors" in combined:
        matched_features.append("Multi-Staff Round-Robin Allocation")

    if not problems:
        problems.append("Manual appointment handling & lack of automated WhatsApp follow-up")
        matched_features.extend(["Branded /book/[slug] Page", "Automated WhatsApp Reminders"])

    # Choose recommended plan
    if any(f in matched_features for f in ["Multi-Staff Round-Robin Allocation", "Automated Google Review Collection", "Automated 24h WhatsApp Reminders"]):
        plan = "Growth ₹3,499/mo + Setup ₹7,999"
    else:
        plan = "Starter ₹1,499/mo + Setup ₹7,999"

    return {
        "is_docodo_solvable": True,
        "detected_problem": "; ".join(problems),
        "out_of_scope_reason": "",
        "matched_docodo_features": list(dict.fromkeys(matched_features)),
        "recommended_plan": plan,
    }


def _call_free_llm_classifier(clinic: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """
    Calls free-tier Groq (GROQ_API_KEY) or Gemini (GEMINI_API_KEY) to classify a clinic
    into Docodo_Solvable vs Out_Of_Scope. Returns None if keys are absent or call fails.
    """
    prompt = (
        "You are a B2B SaaS analyst for Docodo.in (an Indian clinic automation platform providing "
        "branded /book/[slug] pages, 24x7 WhatsApp AI receptionist, automated 24h reminders, Google review "
        "automation, and 0% commission direct clinic UPI). Docodo does NOT build clinical EHR, IPD bed management, "
        "ICU monitoring, or pathology LIS/pharmacy inventory.\n"
        f"Analyze this clinic JSON and return ONLY valid JSON with keys: "
        f"is_docodo_solvable (boolean), detected_problem (string), out_of_scope_reason (string), "
        f"matched_docodo_features (array of strings), recommended_plan (string).\n"
        f"Clinic: {json.dumps(clinic, ensure_ascii=False)}"
    )

    groq_key = os.environ.get("GROQ_API_KEY")
    if groq_key:
        try:
            body = json.dumps({
                "model": "llama-3.1-8b-instant",
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.1,
                "response_format": {"type": "json_object"},
            }).encode("utf-8")
            req = urllib.request.Request(
                "https://api.groq.com/openai/v1/chat/completions",
                data=body,
                headers={"Authorization": f"Bearer {groq_key}", "Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                content = data["choices"][0]["message"]["content"]
                return json.loads(content)
        except Exception:
            pass

    gemini_key = os.environ.get("GEMINI_API_KEY")
    if gemini_key:
        try:
            body = json.dumps({
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"responseMimeType": "application/json"},
            }).encode("utf-8")
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={gemini_key}"
            req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                content = data["candidates"][0]["content"]["parts"][0]["text"]
                return json.loads(content)
        except Exception:
            pass

    return None


def classify_lead_one_by_one(
    clinic: Dict[str, Any],
    pain_points: Optional[List[Dict[str, str]]] = None,
    use_llm: bool = True,
) -> Dict[str, Any]:
    """Classifies a single clinic and enriches it with personalized outreach drafts."""
    llm_result = _call_free_llm_classifier(clinic) if use_llm else None
    classification = llm_result if isinstance(llm_result, dict) and "is_docodo_solvable" in llm_result else _deterministic_classify(clinic, pain_points or [])

    clinic_name = clinic.get("clinic_name", "Your Clinic")
    doctor_name = clinic.get("doctor_name") or "Doctor"
    problem = classification.get("detected_problem", "appointment & reception delays")
    features = classification.get("matched_docodo_features") or []
    features_str = ", ".join(features) if features else "online booking & WhatsApp automation"
    plan = classification.get("recommended_plan", "Starter ₹1,499/mo + Setup ₹7,999")
    reviews_evidence = " | ".join(clinic.get("reviews_1_to_3_star") or [])

    email_subject = f"Quick fix for {clinic_name}: {features[0] if features else 'Zero-Commission Clinic Booking'}"
    personalized_email = (
        f"Hi {doctor_name},\n\n"
        f"We noticed patient feedback for {clinic_name} mentioning: \"{problem}\".\n\n"
        f"Docodo.in helps clinics in {clinic.get('city', 'India')} solve this quickly with:\n"
        f"- {features_str}\n"
        f"- 0% commission direct clinic UPI settlement (patients pay you directly)\n\n"
        f"Recommended setup: {plan} (or try our 14-day free trial, up to 50 bookings).\n"
        f"Would you like a 10-minute demo this week? Just reply to this email or message us on WhatsApp.\n\n"
        f"Best regards,\nAmeya Kshirsagar\nFounder, Docodo.in"
    )

    wa_draft = (
        f"Hi {doctor_name}, I'm Ameya from Docodo.in. Noticed {clinic_name} has patients mentioning "
        f"\"{problem}\". We set up a direct /book link + 24x7 WhatsApp AI receptionist & reminders "
        f"with 0% booking commission. Happy to share a quick 2-min demo?"
    )
    wa_link = build_wa_me_link(clinic.get("phone", ""), wa_draft)

    social_draft = (
        f"Hi {doctor_name}! Saw {clinic_name}'s page — we help clinics eliminate missed OPD calls & no-shows "
        f"using {features_str} with 0% commission. Can I send over a 60-sec walkthrough?"
    )

    return {
        **clinic,
        "review_evidence": reviews_evidence,
        "is_docodo_solvable": bool(classification.get("is_docodo_solvable")),
        "detected_problem": problem,
        "out_of_scope_reason": classification.get("out_of_scope_reason", ""),
        "matched_docodo_features": features,
        "recommended_plan": plan,
        "email_subject": email_subject,
        "personalized_email": personalized_email,
        "personalized_whatsapp_draft": wa_draft,
        "whatsapp_link": wa_link,
        "personalized_social_draft": social_draft,
        "status": "QUALIFIED" if classification.get("is_docodo_solvable") else "OUT_OF_SCOPE",
    }


def run_pipeline(
    city: str = "Pune",
    specialty: str = "clinics",
    limit: int = 5,
    dry_run: bool = False,
    output_path: str | Path = "automation/output/docodo_doctor_leads.xlsx",
    sync_url: Optional[str] = None,
    founder_token: Optional[str] = None,
) -> Dict[str, Any]:
    """Executes the full pipeline and returns a summary dictionary."""
    pain_points = scrape_reddit_pain_points(limit=limit, dry_run=dry_run)
    clinics = scrape_google_maps_clinics(city=city, specialty=specialty, limit=limit, dry_run=dry_run)

    classified = [
        classify_lead_one_by_one(clinic, pain_points=pain_points, use_llm=not dry_run)
        for clinic in clinics
    ]

    excel_path = export_leads_to_excel(classified, output_path=output_path)

    sync_result = None
    if sync_url:
        sync_result = sync_leads_to_docodo_api(classified, api_url=sync_url, founder_token=founder_token)

    solvable_count = sum(1 for item in classified if item["is_docodo_solvable"])
    oos_count = len(classified) - solvable_count

    return {
        "total_clinics": len(classified),
        "docodo_solvable": solvable_count,
        "out_of_scope": oos_count,
        "pain_points_mined": len(pain_points),
        "excel_path": str(excel_path),
        "sync_result": sync_result,
        "leads": classified,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Docodo.in Doctor Problem Scraper & Excel Pipeline")
    parser.add_argument("--city", default="Pune", help="Target city (default: Pune)")
    parser.add_argument("--specialty", default="clinics", help="Target specialty/query (default: clinics)")
    parser.add_argument("--limit", type=int, default=5, help="Max clinics to process (default: 5)")
    parser.add_argument("--dry-run", action="store_true", help="Use offline fixtures instead of live Playwright scraping")
    parser.add_argument("--output", default="automation/output/docodo_doctor_leads.xlsx", help="Output .xlsx path")
    parser.add_argument("--sync-url", default=None, help="Optional Docodo Founder API import URL")
    parser.add_argument("--founder-token", default=None, help="Optional Founder auth token")

    args = parser.parse_args()
    summary = run_pipeline(
        city=args.city,
        specialty=args.specialty,
        limit=args.limit,
        dry_run=args.dry_run,
        output_path=args.output,
        sync_url=args.sync_url,
        founder_token=args.founder_token,
    )
    print(
        json.dumps(
            {
                "total_clinics": summary["total_clinics"],
                "docodo_solvable": summary["docodo_solvable"],
                "out_of_scope": summary["out_of_scope"],
                "pain_points_mined": summary["pain_points_mined"],
                "excel_path": summary["excel_path"],
                "sync_result": summary["sync_result"],
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
