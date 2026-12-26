export const DEMO_CLINIC_SLUG = "demo-clinic";

export const DEMO_CLINIC_BUSINESS = {
  id: "demo-clinic-aundh-001",
  slug: DEMO_CLINIC_SLUG,
  name: "Aundh Skin & Dental Clinic — Dr. Priya Sharma",
  industry: "Dermatology & Dental Clinic",
  description:
    "NABH-aligned skin, aesthetic & dental care in Aundh, Pune. Book instant OPD slots with 0% aggregator commission and direct UPI or Pay at Clinic.",
  seoDesc:
    "Book an appointment at Aundh Skin & Dental Clinic — Dr. Priya Sharma in Pune. Instant WhatsApp token & direct UPI or Pay at Clinic.",
  address: "204, Emerald Plaza, ITI Road, Aundh, Pune",
  city: "Pune",
  state: "Maharashtra",
  phone: "+919823011223",
  whatsapp: "+919823011223",
  email: "appointments@aundhskindental.in",
  primaryColor: "#059669",
  fontBody: "Inter, sans-serif",
  isPublished: true,
  isDemo: true,
  websiteConfig: {
    paymentSettings: {
      acceptVenue: true,
      acceptUpi: true,
      upiId: "aundhclinic@upi",
      beneficiaryName: "Aundh Skin & Dental Clinic",
    },
  },
  services: [
    {
      id: "demo-svc-opd",
      name: "OPD Dermatology Consultation",
      description: "1-on-1 clinical skin & hair assessment with Dr. Priya Sharma.",
      duration: 20,
      price: 600,
      isActive: true,
      order: 1,
    },
    {
      id: "demo-svc-dental",
      name: "Digital Dental Checkup & Scaling",
      description: "Comprehensive oral exam, ultrasonic scaling & hygiene plan.",
      duration: 30,
      price: 900,
      isActive: true,
      order: 2,
    },
    {
      id: "demo-svc-followup",
      name: "Post-Procedure Follow-Up",
      description: "Quick review & prescription check within 14 days of visit.",
      duration: 15,
      price: 300,
      isActive: true,
      order: 3,
    },
  ],
  staff: [
    {
      id: "demo-staff-priya",
      name: "Dr. Priya Sharma (MD, Dermatology)",
      role: "Lead Consultant",
      isActive: true,
    },
  ],
  workingHours: [
    { day: "MON", openTime: "09:00", closeTime: "20:00", isOpen: true },
    { day: "TUE", openTime: "09:00", closeTime: "20:00", isOpen: true },
    { day: "WED", openTime: "09:00", closeTime: "20:00", isOpen: true },
    { day: "THU", openTime: "09:00", closeTime: "20:00", isOpen: true },
    { day: "FRI", openTime: "09:00", closeTime: "20:00", isOpen: true },
    { day: "SAT", openTime: "09:00", closeTime: "20:00", isOpen: true },
    { day: "SUN", openTime: "09:00", closeTime: "13:00", isOpen: false },
  ],
};
