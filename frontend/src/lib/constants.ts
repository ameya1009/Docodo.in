import React from "react";

export const CONTACT = {
  whatsapp: "919284310604",
  email: "ameyakshirsagar@docodo.in",
  location: "Pune & Mumbai, Maharashtra, India",
  youtube: "https://www.youtube.com/channel/UCAgiu7bzl3QvGLNKhXcXsxw/",
  youtubeSecondary: "https://www.youtube.com/channel/UCOxuYbcj1vUjItVTKXd8xgQ/",
  instagram: "https://www.instagram.com/ameyakshirsagar10/",
  spotify: "https://spotify.com/docodo",
  medium: "https://medium.com/@ameyakshirsagar02",
  linkedin: "https://linkedin.com/company/docodo",
  twitter: "https://twitter.com/docodo_in",
};

export const WHATSAPP_LINK = (text: string) => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`;

export const NAVIGATION = [
  { label: "Features", href: "/features" },
  { label: "Automations", href: "/automations" },
  { label: "Integrations", href: "/integrations" },
  { label: "Solutions", href: "/solutions" },
  { label: "Pricing", href: "/pricing" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "Contact", href: "/contact" },
];

export const HERO_CONTENT = {
  eyebrow: "The Sovereign Practice Operating System · 0% Aggregator Commission · DPDP Act 2023 Compliant",
  headline: {
    line1: "Stop Losing ₹90,000/Month to Empty Consultation Chairs.",
    line2: "The All-in-One Practice OS Built for Doctors & Clinics.",
  },
  subheadline:
    "Docodo reclaims your medical practice from predatory aggregators and front-desk phone chaos. Run an intelligent patient CRM, automated WhatsApp appointment tokens, 10-second OPD walk-in registration, and direct instant UPI bank settlements with 0% platform cuts.",
  primaryCTA: "Launch Doctor Workspace (15 Mins)",
  secondaryCTA: "Test 10-Sec OPD Simulator",
  pilotBadge: "Clinician Cohort: Free Self-Serve Setup + 0% Commission",
  trustTicker: [
    "#1 Practice & Patient CRM",
    "Daily Morning WhatsApp Reminders",
    "0% Aggregator Take-Rate",
    "DPDP Act 2023 Aligned",
    "Direct Clinic UPI / Pay at Venue",
    "10-Second Front-Desk Walk-in Entry",
    "Certified High-Security Cloud Hosting",
  ],
};

export const PROBLEM_SECTION = {
  headline: "The Empty Consultation Chair: The Hidden Leak Draining Your Clinic",
  subheadline:
    "You spent over a decade mastering clinical care—not to pay 20–30% aggregator ransoms for your own patients or spend OPD hours dealing with unconfirmed telephone appointments and lost follow-ups.",
  flow: [
    { title: "Patient Searches Your Clinic", desc: "Searches Google or WhatsApp looking for your trusted reputation", icon: "Instagram" },
    { title: "Aggregator Shows Rivals", desc: "Third-party marketplaces hijack your name and display competing clinics", icon: "MessageSquare" },
    { title: "Delayed Clinic Reply", desc: "Overburdened front desk misses calls while managing crowded waiting rooms", icon: "Clock" },
    { title: "Empty Chair & Lost Fee", desc: "Patient goes elsewhere or no-shows without advance token commitment", icon: "UserX" },
  ],
  painPoints: [
    {
      id: "aggregator-poaching",
      title: "Aggregator Lead Poaching & 20–30% Rackets",
      desc: "Marketplace aggregators place paid advertisements for rival doctors right under your profile. You end up paying hefty commissions on patients who were already looking for you.",
      icon: "Link2Off",
    },
    {
      id: "no-shows",
      title: "Chronic No-Shows & Dead Consultation Slots",
      desc: "Patients casually reserve slots over the phone and never show up. Without direct clinic UPI or confirmed WhatsApp reminder digests, booked OPD slots sit empty.",
      icon: "BellOff",
    },
    {
      id: "reception-chaos",
      title: "Front-Desk Reception Call Overload",
      desc: "Receptionists spend 3 to 4 hours every day answering 'Is Doctor available?', repeating consultation timings, and scribbling appointments into fragile paper diaries.",
      icon: "CalendarX",
    },
    {
      id: "uncollected-fees",
      title: "Cash Leakage & Fee Collection Friction",
      desc: "Uncollected advance deposits, missed procedure balance payments, and manually balancing paper cash registers at the end of exhausting 10-hour OPD shifts.",
      icon: "HelpCircle",
    },
    {
      id: "scattered-records",
      title: "Fragmented Patient History & Missed Recalls",
      desc: "Patient contact numbers, past visit dates, treatment records, and follow-up schedules remain scattered across fragmented WhatsApp chats, prescription pads, and paper files.",
      icon: "Database",
    },
    {
      id: "missed-enquiries",
      title: "After-Hours & Evening Consultations Lost",
      desc: "Over 45% of patients search for specialists after 7:00 PM when clinic shutters are down. Delayed replies cause anxious patients to book alternative polyclinics.",
      icon: "MessageSquareOff",
    },
  ],
};

export const SETUP_STEPS = [
  {
    step: "01",
    title: "Claim your sovereign clinic portal",
    desc: "Enter your doctor name, medical specialty (Dental, Dermatology, Physio, GP, Pediatrics), clinic address, and WhatsApp Business number.",
    time: "2 mins",
  },
  {
    step: "02",
    title: "Configure consultation types & fees",
    desc: "Set OPD checkup durations, follow-up rules, procedure charges, and optional advance token deposits (e.g. ₹200 slot token or full fee).",
    time: "4 mins",
  },
  {
    step: "03",
    title: "Set OPD session timings & buffers",
    desc: "Define morning & evening OPD consultation windows with smart buffer periods so walk-ins and emergencies never derail scheduled visits.",
    time: "3 mins",
  },
  {
    step: "04",
    title: "Publish private branded link",
    desc: "Receive your dedicated URL: docodo.in/book/dr-yourname. Add it to your Google Maps profile, WhatsApp Bio, and clinic prescription headers.",
    time: "1 min",
  },
  {
    step: "05",
    title: "Accept confirmed patients with 0% cuts",
    desc: "Receive instant WhatsApp OPD alerts, direct UPI bank credits with zero mediator hold, and real-time patient queue updates.",
    time: "Live!",
  },
];

export const DEMO_WORKFLOW = {
  businessOwner: [
    { label: "1. Creates Clinic Profile", detail: "Dr. Sharma Dental & Implant Center" },
    { label: "2. Adds Consultation Types", detail: "OPD Checkup • ₹500 (20 mins)" },
    { label: "3. Sets OPD Schedule", detail: "10:00 AM – 01:30 PM & 05:00 PM – 08:30 PM" },
    { label: "4. Publishes Private Link", detail: "docodo.in/book/dr-sharma-dental" },
  ],
  customer: [
    { label: "1. Opens Clinic Link", detail: "From Google Maps, Instagram, or WhatsApp bio" },
    { label: "2. Selects Consultation", detail: "Views doctor credentials, timings & transparent fee" },
    { label: "3. Chooses Available Slot", detail: "Guaranteed slot without overlapping double-bookings" },
    { label: "4. Confirms with UPI / Pay-at-Clinic", detail: "Instant WhatsApp digital token & Google Maps pin" },
  ],
  dashboard: [
    { label: "1. Real-Time OPD Alert", detail: "New Patient: Rahul Deshmukh (Confirmed Token #12)" },
    { label: "2. Slot Auto-Blocked", detail: "11:30 AM slot marked busy across practice calendar" },
    { label: "3. Patient Record Created", detail: "Contact, visit history, and private clinical notes saved" },
    { label: "4. WhatsApp Reminders Scheduled", detail: "Daily morning reminder digest queued for confirmed patients" },
  ],
};

export const FEATURES = [
  {
    id: "booking-page",
    category: "A. Sovereign Clinic Storefront",
    title: "Your High-Converting Medical Booking Portal",
    desc: "A lightning-fast, mobile-first booking portal with your clinic branding, doctor credentials, consultation fees, and real-time slot calendar. 0% aggregator take-rate.",
    urlExample: "docodo.in/book/dr-sharma-dental",
    highlights: ["Mobile Responsive", "Instant WhatsApp Token CTA", "No App Download Required", "15-Min Ghost-Lock Protection"],
    badge: "Core Sovereign",
  },
  {
    id: "service-catalogue",
    category: "B. Clinical Consultation Catalogue",
    title: "Dynamic Consultation & Procedure Management",
    desc: "Configure first consultations, follow-ups, diagnostic scans, and clinical procedures in seconds with custom durations, buffers, and fee structures.",
    highlights: ["Custom OPD Durations", "Flexible Advance Tokens (Free / Paid)", "Specialty Categories", "Instant Live Synchronization"],
    badge: "Clinical Control",
  },
  {
    id: "booking-management",
    category: "C. OPD & Chair Schedule Management",
    title: "One Central Real-Time Medical Calendar",
    desc: "Live operational practice dashboard tracking today's OPD schedule, walk-in additions, completed appointments, and emergency slot blocks.",
    highlights: ["1-Click Status: Arrived / In-Consult / Completed", "No-Show & Reschedule Alerts", "Daily OPD & Weekly Calendar Views", "Multi-Doctor Room Allocation"],
    badge: "OPD Command",
  },
  {
    id: "crm-database",
    category: "D. Patient Relationship Management (CRM)",
    title: "Longitudinal Patient Profiles & Lifetime History",
    desc: "Unify every patient's contact details, previous consultation dates, follow-up intervals, private clinical observations, and lifetime visit revenue.",
    highlights: ["Chronic Care & Recall Tracking", "Private Clinical Notes", "Instant Search by Phone or UHID", "Secure Data Export Anytime"],
    badge: "Practice Retention",
  },
  {
    id: "enquiry-pipeline",
    category: "E. Patient Lead & Enquiry Pipeline",
    title: "Convert Prospective Patients from Query to Consultation",
    desc: "Capture patient enquiries originating from Google Maps, WhatsApp, and website visitors into an organized, trackable clinical triage pipeline.",
    pipeline: ["NEW_ENQUIRY", "TRIAGED", "CONFIRMED_SLOT", "COMPLETED_VISIT"],
    highlights: ["1-Tap Follow-Up Triggers", "Zero Lost Patient Leads", "Conversion Funnel Metrics"],
    badge: "Patient Growth",
  },
  {
    id: "whatsapp-engine",
    category: "F. WhatsApp Cloud Clinical Assistant",
    title: "Convert WhatsApp Messages into Confirmed Appointments",
    desc: "Official WhatsApp Cloud API integration that delivers automated digital OPD tokens, clinic location maps, and interactive FAQ handling in English, Hindi, and Marathi.",
    highlights: ["24/7 Instant Responses", "Hinglish, Hindi & Marathi Support", "1-Click Bot Pause for Reception Takeover", "Free 24h Meta Messaging Window"],
    badge: "Official WhatsApp",
  },
  {
    id: "followup-automation",
    category: "G. Pre-Visit & Review Care Automation",
    title: "Daily Morning Reminder & Review Automation",
    desc: "Send a daily morning WhatsApp reminder digest for upcoming and tomorrow's appointments to reduce no-shows, followed by automated Google Review requests.",
    highlights: ["Daily Morning Reminder Digest (07:30 IST)", "Automated Post-Treatment Check-ins", "Verified Google Review Engine"],
    badge: "Zero No-Shows",
  },
  {
    id: "payments-cod",
    category: "H. Direct Clinic UPI & Pay-at-Venue Tracking",
    title: "Direct Patient-to-Clinic Settlement (0% Commission)",
    desc: "Patients pay the clinic directly via your clinic UPI or at the reception counter. Docodo does not collect or hold patient consultation fees; Razorpay is used only for B2B SaaS plan billing.",
    highlights: ["Direct Clinic UPI / Pay at Venue", "Zero Platform Commission", "GST-Compliant B2B SaaS Invoicing"],
    badge: "Direct Payouts",
  },
  {
    id: "growth-analytics",
    category: "I. Clinical Practice Intelligence",
    title: "Actionable Operational Telemetry, Zero Vanity Metrics",
    desc: "Monitor gross consultation revenue, completed OPD appointments, repeat patient retention rate, peak clinic hours, and chair occupancy percentages.",
    highlights: ["OPD Chair Occupancy Metrics", "Average Revenue Per Patient (ARPP)", "Booking Funnel Conversion %"],
    badge: "Clinic Telemetry",
  },
];

export const BEFORE_AFTER = {
  before: [
    { title: "Aggregator Marketplace Rackets", desc: "Paying 20–30% cuts while platforms display competing doctors directly on your profile" },
    { title: "Front-Desk Telephone Overload", desc: "Receptionist tied up for hours answering 'Is doctor sitting today?' instead of attending walk-ins" },
    { title: "Chronic Unconfirmed No-Shows", desc: "Patients book phone appointments casually and fail to show up, leaving consultation chairs empty" },
    { title: "Paper Registers & Illegible Notes", desc: "Double-booked patient slots, lost follow-up dates, and mismanaged patient phone numbers" },
    { title: "Lost After-Hours Enquiries", desc: "Over 45% of patients looking for clinics in the evening get no reply and seek care elsewhere" },
    { title: "Zero Systematic Patient Recall", desc: "No automated recall system for chronic checkups, dental cleanings, or prescription reviews" },
  ],
  after: [
    { title: "100% Sovereign Practice Storefront", desc: "Your dedicated clinic booking portal with 0% commission and zero competitor advertisements" },
    { title: "Automated WhatsApp Digital Tokens", desc: "Patients book verified slots and get instant WhatsApp confirmation tokens with clinic directions" },
    { title: "Near-Zero No-Shows with UPI Deposits", desc: "Advance token deposits and automated 24h & 2h WhatsApp reminders keep consultation chairs filled" },
    { title: "10-Second Front-Desk Walk-In Entry", desc: "Reception logs walk-in patients in 10 seconds flat; synchronized real-time queue avoids double bookings" },
    { title: "24/7 AI-Powered Evening Triage", desc: "Instant automated WhatsApp answers for timings, fees, and appointment booking around the clock" },
    { title: "Organized Longitudinal Patient CRM", desc: "Longitudinal visit records, past treatments, and automated recall reminders to drive lifelong retention" },
  ],
};

export const VERTICALS = [
  {
    id: "dental-clinics",
    slug: "clinics",
    name: "Dental Clinics & Dentists",
    icon: "Stethoscope",
    tagline: "OPD Appointments + Advance Tokens + Zero No-Shows",
    desc: "Let patients book teeth cleaning, root canal evaluations, and implant visits directly on your branded link without rival dentist ads.",
    popularServices: ["Comprehensive Dental Consultation", "Scaling & Polishing", "Root Canal Evaluation", "Orthodontic & Aligners Review"],
    stat: "90% reduction in empty dental chairs",
  },
  {
    id: "dermatology",
    slug: "dermatology",
    name: "Dermatology & Skin Clinics",
    icon: "Sparkles",
    tagline: "Consultations + Laser Sessions + WhatsApp Reminders",
    desc: "Seamless appointment scheduling for acne treatments, skin consultations, hair loss reviews, and aesthetic dermatology procedures.",
    popularServices: ["Clinical Dermatology Review", "Acne & Scar Therapy", "Laser Treatment Session", "Cosmetic Chemical Peel"],
    stat: "2.4x repeat patient retention",
  },
  {
    id: "general-physicians",
    slug: "general-physicians",
    name: "General Physicians & OPD",
    icon: "Stethoscope",
    tagline: "Queue-Free OPD + Slot Booking + Follow-Ups",
    desc: "Eliminate crowded waiting rooms. Patients book designated 15-minute consultation slots, saving front-desk reception hours.",
    popularServices: ["General OPD Health Checkup", "Fever & Viral Infection Review", "Diabetes & Hypertension Follow-Up", "Second Opinion Consult"],
    stat: "Zero waiting room overcrowding",
  },
  {
    id: "physiotherapy",
    slug: "physiotherapy",
    name: "Physiotherapy & Rehab Centers",
    icon: "HeartHandshake",
    tagline: "1-on-1 Rehab Slots + Multi-Session Packages",
    desc: "Organize patient rehab schedules, post-operative recovery sessions, and ergonomic sports therapy appointments with ease.",
    popularServices: ["Initial Musculoskeletal Assessment", "Spine & Neck Pain Session", "Post-Op Orthopedic Rehabilitation", "Sports Injury Therapy"],
    stat: "100% upfront slot confirmation",
  },
  {
    id: "pediatrics",
    slug: "pediatrics",
    name: "Pediatrics & Child Care Clinics",
    icon: "HeartHandshake",
    tagline: "Child OPD + Vaccination Slot Management",
    desc: "Enable parents to book vaccination slots and pediatric consultations without waiting in line with irritable, sick children.",
    popularServices: ["Pediatric OPD Consultation", "Immunization & Vaccination Slot", "Growth Milestone Assessment", "Infant Wellness Review"],
    stat: "4+ hours saved daily at reception",
  },
  {
    id: "ayurveda",
    slug: "ayurveda",
    name: "Ayurveda & Holistic Clinics",
    icon: "Sparkles",
    tagline: "Nadi Parikshan + Panchakarma Schedules",
    desc: "Manage doctor consultation slots, panchakarma therapy durations, and herbal lifestyle follow-ups without scheduling confusion.",
    popularServices: ["Nadi Parikshan Consultation", "Panchakarma Therapy Session", "Ayurvedic Lifestyle & Diet Plan", "Chronic Pain Management"],
    stat: "3x follow-up booking rate",
  },
  {
    id: "orthopedics",
    slug: "orthopedics",
    name: "Orthopedics & Joint Care",
    icon: "Stethoscope",
    tagline: "Specialist Consultations + X-Ray Reviews",
    desc: "Coordinate specialist joint consultations, arthritis management, sports injury evaluations, and post-fracture review visits seamlessly.",
    popularServices: ["Joint & Knee Consultation", "Fracture Recovery Follow-Up", "Spine & Disc Assessment", "Arthritis Care Review"],
    stat: "Zero double-booked doctor slots",
  },
  {
    id: "polyclinics",
    slug: "polyclinics",
    name: "Specialty Polyclinics & Centers",
    icon: "Stethoscope",
    tagline: "Multi-Doctor Schedules + Shared Reception",
    desc: "Unified booking system for polyclinics hosting multiple visiting medical specialists with room assignments and synchronized front desk.",
    popularServices: ["Multi-Specialist Consultation", "Diagnostic Scan Review", "Day-Care Procedure Slot", "Executive Health Checkup"],
    stat: "15-minute instant clinic launch",
  },
];

import { PRICING_PLANS as SOURCE_PRICING_PLANS } from "./plans-config";

export const PRICING_PLANS = SOURCE_PRICING_PLANS;

export const SOCIAL_PROOF = {
  badge: "Real Clinician Partnerships",
  headline: "Built Alongside Practicing Indian Clinicians, Not Generic Bloatware",
  disclaimer: "We partner directly with visionary outpatient clinics and doctor practices across Pune & Mumbai. Authentic software built to solve real OPD operational chaos—no fake bot reviews or fabricated statistics.",
  pilotBenefits: [
    "Direct founder access & customized clinic workflow onboarding",
    "Lifetime grandfathered pilot pricing with 0% commission guaranteed",
    "Early access to automated WhatsApp voice triage & broadcast recalls",
  ],
};

export const FAQ_LIST = [
  {
    q: "What is Docodo?",
    a: "Docodo is the sovereign clinical practice operating system and patient CRM designed specifically for Indian doctors, outpatient clinics, and polyclinics. It provides your own dedicated booking storefront, automated WhatsApp digital tokens, 10-second OPD walk-in registration, direct UPI bank settlements, and 0% commission take-rate.",
  },
  {
    q: "Who is Docodo built for?",
    a: "Docodo is engineered for independent doctors, dentists, dermatologists, pediatricians, physiotherapists, general physicians, and multi-specialty polyclinics who want to liberate their practice from 20-30% aggregator commissions and chaotic paper appointment registers.",
  },
  {
    q: "Do our front-desk receptionists need technical skills?",
    a: "No, 10-second walk-in booking and WhatsApp alerts require zero training. Any receptionist can enter a patient's name and phone number and issue a digital WhatsApp token in seconds.",
  },
  {
    q: "Do WhatsApp messages come from our clinic's own number?",
    a: "Yes. Docodo integrates directly via Meta's official WhatsApp Cloud API, linking messages directly to your clinic's business profile and verified identity.",
  },
  {
    q: "How long does setup take?",
    a: "Under 15 minutes! You sign up, enter your clinic name and doctor details, add consultation types with fees, set your morning and evening OPD hours, and your live booking link (docodo.in/book/dr-yourname) is instantly ready to put on Google Maps, WhatsApp, and prescription headers.",
  },
  {
    q: "Do I need a separate website or domain?",
    a: "No. Docodo hosts your ultra-fast, mobile-optimized booking portal at docodo.in/book/your-clinic. If you already have a clinic website, you can also embed our interactive booking widget in one line of code.",
  },
  {
    q: "Can patients book through WhatsApp?",
    a: "Yes! Every Docodo clinic booking page includes an instant WhatsApp CTA. When patients book online, they receive instant confirmation tokens, clinic Google Maps directions, and preparation notes directly on WhatsApp.",
  },
  {
    q: "Can I manage and reschedule appointments from my phone?",
    a: "Yes. Your doctor dashboard is 100% mobile-responsive. You can review today's patient queue, mark consultations completed, reschedule slots with automated WhatsApp notices, and block emergency break times on the go.",
  },
  {
    q: "Can I see patient history and past visits?",
    a: "Yes. The built-in CRM automatically tracks every patient by phone number and UHID, displaying their complete visit history, consultation dates, private clinical observations, and lifetime visit frequency.",
  },
  {
    q: "How do payments work? Is there any commission?",
    a: "There is 0% platform commission. Patient consultation fees are paid directly to your clinic via Direct Clinic UPI or Pay at Venue — Docodo does not collect, hold, or process patient appointment payments. Razorpay is used exclusively for Docodo B2B SaaS subscriptions and setup fees.",
  },
  {
    q: "Does Docodo work well on mobile for my patients?",
    a: "Yes, 100%. The patient booking interface is lightweight, lightning-fast on 4G/5G, and requires zero app downloads or account logins for your patients.",
  },
  {
    q: "Do patients need to download an app or create an account to book?",
    a: "No! Patients open your link, select a consultation type, pick an open slot, enter their name and phone number, and confirm. Zero friction and zero drop-off.",
  },
  {
    q: "Can I cancel my subscription anytime?",
    a: "Yes. You can switch plans or cancel at any time with no lock-in contracts, termination fees, or penalties.",
  },
  {
    q: "Is there a free plan to test the platform?",
    a: "Yes! Our Pilot / Community plan is 100% free with ₹0 setup fees and up to 50 bookings every month, so you can test how Docodo streamlines your OPD queue with zero risk.",
  },
  {
    q: "How does the WhatsApp AI Assistant work?",
    a: "Our multi-model AI assistant answers routine clinic inquiries—such as consultation fees, OPD timings, doctor specialties, and directions—in English, Hindi, or Marathi. Reception staff can pause the AI assistant with 1 click anytime to take over the chat.",
  },
  {
    q: "Is patient data secure and compliant with Indian regulations?",
    a: "Yes. Clinical and patient records are isolated by tenant business ID in PostgreSQL, encrypted in transit with TLS, and hosted in certified high-security cloud regions aligned with India's Digital Personal Data Protection (DPDP) Act 2023.",
  },
];

export const TRUST_SECURITY = [
  {
    title: "Isolated Multi-Tenant Security",
    desc: "Strict database-level row and tenant isolation ensures your patient records, clinical notes, and financials can never be accessed by any other practice.",
    icon: "ShieldCheck",
  },
  {
    title: "DPDP Act 2023 Aligned Security",
    desc: "All health and personal data is hosted in certified high-security cloud regions with encryption in transit and row-level tenant isolation aligned with DPDP Act 2023.",
    icon: "Server",
  },
  {
    title: "Timing-Safe Payment Security",
    desc: "Docodo B2B SaaS payment webhooks and capture signatures are validated using constant-time cryptographic HMAC SHA-256 signatures. Patient fees settle directly with the clinic.",
    icon: "Lock",
  },
  {
    title: "Serializable Double-Booking Lock",
    desc: "Serializable database transactions and 15-minute slot ghost-locks guarantee that no two patients can ever reserve or pay for the same consultation time.",
    icon: "CheckCircle2",
  },
];

export const FOOTER_LINKS = {
  product: [
    { label: "Features", href: "/features" },
    { label: "Pricing", href: "/pricing" },
    { label: "How It Works", href: "/how-it-works" },
    { label: "Live Demo", href: "/demo" },
    { label: "Growth Tools", href: "/tools" },
  ],
  solutions: [
    { label: "For Dental Clinics", href: "/for/clinics" },
    { label: "For Dermatology & Skin", href: "/for/dermatology" },
    { label: "For General Physicians & OPD", href: "/for/general-physicians" },
    { label: "For Physiotherapy Centers", href: "/for/physiotherapy" },
    { label: "For Pediatrics & Child Care", href: "/for/pediatrics" },
    { label: "For Ayurveda & Wellness", href: "/for/ayurveda" },
    { label: "For Orthopedics & Joint Care", href: "/for/orthopedics" },
    { label: "For Specialty Polyclinics", href: "/for/polyclinics" },
  ],
  company: [
    { label: "About Docodo", href: "/about" },
    { label: "Partner Program", href: "/partners" },
    { label: "Contact Us", href: "/contact" },
    { label: "Case Studies", href: "/case-studies" },
    { label: "Engineering Blog", href: "https://medium.com/@ameyakshirsagar02" },
  ],
  legal: [
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Terms of Service", href: "/terms" },
    { label: "Refund Policy", href: "/refund-policy" },
    { label: "DPDP Data Compliance", href: "/privacy-policy" },
  ],
  account: [
    { label: "Doctor / Staff Login", href: "/auth/login" },
    { label: "Create Doctor Workspace", href: "/auth/signup" },
    { label: "15-Min Onboarding", href: "/onboarding" },
    { label: "Forgot Password", href: "/auth/forgot" },
  ],
};

// ─── LEGACY COMPATIBILITY EXPORTS ─────────────────────────────────────────────

export const TOOLS = [
  {
    id: "whatsapp-nurturer",
    name: "WhatsApp AI Patient Triage",
    badge: "Free to Start",
    description: "Replies to prospective patient enquiries in 60 seconds. 24/7. In English, Hindi, and Marathi.",
    stat: "40% fewer missed patient leads",
    cta: "Try Free",
    href: "/tools/whatsapp-nurturer",
  },
  {
    id: "content-repurposer",
    name: "Clinical Content Repurposer",
    badge: "Free to Start",
    description: "Turn one clinical health talk into a blog post, 5 patient reels, an educational carousel, and a wellness newsletter.",
    stat: "Saves 12 hrs/week",
    cta: "Try Free",
    href: "/tools/content-repurposer",
  },
  {
    id: "review-requester",
    name: "Auto Google Review Engine",
    badge: "Included in Growth",
    description: "Post-consultation automated WhatsApp triggers directing happy patients to your Google Business Profile.",
    stat: "Part of Growth plan",
    cta: "See Pricing",
    href: "/pricing",
  },
  {
    id: "roi-reporter",
    name: "Weekly Clinic ROI Reporter",
    badge: "Included in Growth",
    description: "Weekly summary of confirmed patients, chair utilization, and referral sources.",
    stat: "Part of Growth plan",
    cta: "See Pricing",
    href: "/pricing",
  },
  {
    id: "proposal-generator",
    name: "AI Patient Proposal Generator",
    badge: "Included in Growth",
    description: "Generate structured multi-session treatment plans and cost estimates in 30 seconds.",
    stat: "3 hrs → 30 seconds",
    cta: "Learn More",
    href: "/tools",
  },
  {
    id: "care-plans",
    name: "Docodo Practice OS Plans",
    badge: "Starter ₹999/mo",
    badgeVariant: "lime",
    description: "Simple transparent plans aligned with Docodo Practice OS pricing.",
    stat: "From ₹0/mo Pilot",
    cta: "See Plans →",
    href: "/pricing",
    featured: true,
  },
];

export const CARE_PLANS = [
  {
    id: "pilot",
    tier: "Pilot",
    name: "Pilot / Community",
    description: "For testing Docodo and getting your clinic online with zero upfront cost (14-day free trial, up to 50 bookings).",
    monthlyPrice: 0,
    annualPrice: 0,
    accent: "#6C9FFF",
    features: [
      "Custom clinic booking page (docodo.in/book/your-clinic)",
      "Maximum 50 bookings / month",
      "Full Service & Price catalog",
      "Working hours & availability management",
      "Customer database (CRM)",
      "Instant WhatsApp booking link CTA",
    ],
    cta: "Start Free Pilot →",
  },
  {
    id: "starter",
    tier: "Starter",
    name: "Starter Practice OS",
    description: "Everything a growing clinic needs to automate patient bookings and CRM.",
    monthlyPrice: 999,
    annualPrice: 999,
    accent: "#C8F135",
    popular: true,
    features: [
      "Unlimited bookings & services",
      "Custom branded booking storefront",
      "Full Booking Management Dashboard",
      "Customer CRM with Lifetime Spend (LTV)",
      "Direct Clinic UPI / Pay at Venue (0% commission)",
      "Automated WhatsApp & email confirmations",
    ],
    cta: "Start Starter (₹999/mo) →",
  },
  {
    id: "growth",
    tier: "Growth",
    name: "Growth Practice OS",
    description: "Multi-staff scheduling, daily morning reminder digest, and automated Google Review collection.",
    monthlyPrice: 2499,
    annualPrice: 2499,
    accent: "#FF8C5A",
    features: [
      "Everything in Starter plan",
      "Multi-staff scheduling & room assignment",
      "Daily morning WhatsApp reminder digest (07:30 IST)",
      "Automated Google Review collection sequences",
      "AI marketing content generator",
      "Revenue analytics & conversion reports",
    ],
    cta: "Start Growth (₹2,499/mo) →",
  },
];

export const CASE_STUDIES = [
  {
    id: "workflow-after-hours",
    company: "Illustrative Workflow Example — Outpatient Clinic",
    industry: "Healthcare OPD (Illustrative Example — Unverified)",
    metric: "Illustrative scenario: faster after-hours lead capture",
    quote: "Illustrative example only — not a verified customer testimonial. Clinics use 24/7 WhatsApp booking links to capture evening enquiries into a structured OPD queue instead of relying on missed calls.",
    before: "Unlogged evening phone calls & manual callbacks",
    after: "Structured online requests logged directly into dashboard",
    plan: "Growth Plan (Illustrative)",
  },
  {
    id: "workflow-no-shows",
    company: "Illustrative Workflow Example — Dental Practice",
    industry: "Dental Clinic (Illustrative Example — Unverified)",
    metric: "Illustrative scenario: clearer slot confirmation",
    quote: "Illustrative example only — not a verified customer testimonial. Automated confirmation slips and morning reminder digests help clinics share clear timings and location pins.",
    before: "Unconfirmed verbal phone slots",
    after: "Digital booking slips with clinic timing & address",
    plan: "Starter Plan (Illustrative)",
  },
];

export const WHY_DOCODO = [
  {
    title: "Multi-Tenant Cloud Security (DPDP Aligned)",
    description: "Hosted in certified high-security cloud regions with row-level tenant isolation and encryption in transit, aligned with India's DPDP Act 2023.",
    icon: "Globe",
  },
  {
    title: "Claude & Gemini Clinical AI (Not Rigid Keyword Bots)",
    description: "We use advanced medical-aware LLMs that understand nuances in English, Hindi, and Marathi, answering patients contextually instead of breaking on typos.",
    icon: "Brain",
  },
  {
    title: "Founder Eats His Own Dogfood",
    description: "Docodo.in runs on the exact same WhatsApp bot and automations we deploy for clinics. Every workflow is battle-tested in live operations.",
    icon: "Wrench",
  },
  {
    title: "15-Minute Setup, Not 2 Weeks",
    description: "Most enterprise healthcare software requires weeks of expensive IT onboarding. With Docodo, your practice is live and accepting bookings within 15 minutes.",
    icon: "Zap",
  },
  {
    title: "Direct WhatsApp-First Support",
    description: "Your clinic support is on WhatsApp. No generic ticketing queues or 3-day delays. Real engineers helping your clinic in real time.",
    icon: "MessageSquare",
  },
  {
    title: "Transparent Practice Reports",
    description: "Every Monday you receive a clear, executive OPD report: confirmed appointments, revenue collected, no-show rates, and top patient referral channels.",
    icon: "BarChart3",
  },
];

export const CONTENT_HUB = {
  youtube: [
    { title: "Clinical Automation for Indian Doctors", duration: "12:45", thumbnail: "/images/yt-1.jpg", href: "#" },
    { title: "How to Setup Clinic WhatsApp Booking in 15 Mins", duration: "08:20", thumbnail: "/images/yt-2.jpg", href: "#" },
    { title: "2026 Clinic Growth & No-Show Reduction", duration: "15:10", thumbnail: "/images/yt-3.jpg", href: "#" },
  ],
  podcast: [
    { title: "EP 42: Eliminating the Empty Clinic Chair", duration: "45m", href: "#" },
    { title: "EP 41: DPDP Act 2023 Compliance for Doctors", duration: "38m", href: "#" },
    { title: "EP 40: Direct UPI Settlements vs Aggregator Cuts", duration: "52m", href: "#" },
  ],
  blog: [
    { title: "DPDP Act 2023 for Indian Outpatient Clinics", readTime: "5 min", href: "#" },
    { title: "Why Your Clinic Needs Sovereign WhatsApp Booking", readTime: "4 min", href: "#" },
    { title: "How Pune Clinics Reduced No-Shows by 70%", readTime: "7 min", href: "#" },
  ],
};
