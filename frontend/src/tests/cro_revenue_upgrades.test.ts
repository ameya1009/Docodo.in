import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockNotFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("next/navigation", () => ({
  notFound: mockNotFound,
}));

const mockBusinessFindUnique = vi.fn();
const mockBusinessFindFirst = vi.fn();
const mockBookingFindMany = vi.fn();
const mockContractFindUnique = vi.fn();
const mockEnquiryCreate = vi.fn();
const mockLeadEntityCreate = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    business: { findUnique: mockBusinessFindUnique, findFirst: mockBusinessFindFirst },
    booking: { findMany: mockBookingFindMany },
    clinicContract: { findUnique: mockContractFindUnique },
    enquiry: { create: mockEnquiryCreate },
    leadEntity: { create: mockLeadEntityCreate },
  },
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/notifications", () => ({
  sendAdminNotification: vi.fn().mockResolvedValue({ success: true }),
}));

const mockSupabaseBusinessFindUnique = vi.fn();
vi.mock("@/lib/supabase-db", () => ({
  db: {
    business: { findUnique: mockSupabaseBusinessFindUnique },
  },
}));

vi.mock("@/app/book/[slug]/BookingPageClient", () => ({
  default: (props: any) => ({ type: "BookingPageClient", props }),
}));

const mockRazorpayOrdersCreate = vi.fn();
vi.mock("@/lib/razorpay", () => ({
  razorpay: {
    orders: { create: mockRazorpayOrdersCreate },
  },
}));

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(() => Promise.resolve(null)),
}));

describe("CRO & Revenue Upgrades Verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBusinessFindUnique.mockResolvedValue(null);
    mockBusinessFindFirst.mockResolvedValue({ id: "corp-biz-001" });
    mockSupabaseBusinessFindUnique.mockResolvedValue(null);
    mockBookingFindMany.mockResolvedValue([]);
    mockEnquiryCreate.mockResolvedValue({ id: "enq-test-001" });
    mockLeadEntityCreate.mockResolvedValue({ id: "lead-test-001" });
    mockRazorpayOrdersCreate.mockResolvedValue({
      id: "order_test_cro_001",
      amount: 99900,
      currency: "INR",
      receipt: "rcpt_test_001",
      notes: {},
    });
  });

  describe("A. Live Clickable Sample Clinic (/book/demo-clinic)", () => {
    it("resolves realistic Pune demo clinic data when DB returns null without calling notFound()", async () => {
      const { default: BookingPage } = await import("../app/book/[slug]/page");

      const result: any = await BookingPage({
        params: Promise.resolve({ slug: "demo-clinic" }),
      });

      expect(mockNotFound).not.toHaveBeenCalled();
      // React fragment contains [script, BookingPageClient]
      const children = result.props.children;
      const clientEl = Array.isArray(children) ? children[1] : children;
      const business = clientEl.props.business;

      expect(business.slug).toBe("demo-clinic");
      expect(business.name).toBe("Aundh Skin & Dental Clinic — Dr. Priya Sharma");
      expect(business.city).toBe("Pune");
      expect(business.state).toBe("Maharashtra");
      expect(business.services).toHaveLength(3);
      const openDays = business.workingHours.filter((w: any) => w.isOpen);
      expect(openDays.map((w: any) => w.day)).toEqual(["MON", "TUE", "WED", "THU", "FRI", "SAT"]);
      expect(openDays.every((w: any) => w.openTime === "09:00" && w.closeTime === "20:00")).toBe(true);
      expect(business.websiteConfig.paymentSettings.acceptUpi).toBe(true);
      expect(business.websiteConfig.paymentSettings.acceptVenue).toBe(true);
    });

    it("triggers notFound() for arbitrary unknown slugs when DB returns null", async () => {
      const { default: BookingPage } = await import("../app/book/[slug]/page");

      await expect(
        BookingPage({ params: Promise.resolve({ slug: "nonexistent-clinic-xyz-999" }) })
      ).rejects.toThrow("NEXT_NOT_FOUND");
      expect(mockNotFound).toHaveBeenCalledTimes(1);
    });
  });

  describe("B. Instant High-Intent Lead & Checkout Telegram Alerts", () => {
    it("formats CHECKOUT_STARTED and DEMO_LEAD_CAPTURED alerts correctly", async () => {
      const { formatTelegramAlertMessage } = await import("../lib/telegram");

      const checkoutMsg = formatTelegramAlertMessage({
        eventType: "CHECKOUT_STARTED",
        clinicName: "Aundh Skin & Dental Clinic",
        phone: "+919823011223",
        email: "dr.priya@aundhclinic.in",
        metadata: {
          planId: "starter",
          amountInr: 1499,
          orderId: "order_test_001",
        },
      });
      expect(checkoutMsg).toContain("HIGH-INTENT CHECKOUT STARTED");
      expect(checkoutMsg).toContain("Aundh Skin & Dental Clinic");
      expect(checkoutMsg).toContain("+919823011223");
      expect(checkoutMsg).toContain("dr.priya@aundhclinic.in");
      expect(checkoutMsg).toContain("*planId:* starter");

      const demoLeadMsg = formatTelegramAlertMessage({
        eventType: "DEMO_LEAD_CAPTURED",
        clinicName: "Kothrud Ortho Care",
        phone: "+919890012345",
        metadata: {
          doctorName: "Dr. Rohan Kulkarni",
          specialty: "Orthopedics",
          preferredTime: "5 PM - 7 PM",
        },
      });
      expect(demoLeadMsg).toContain("NEW CLINIC DEMO LEAD CAPTURED");
      expect(demoLeadMsg).toContain("Kothrud Ortho Care");
      expect(demoLeadMsg).toContain("+919890012345");
      expect(demoLeadMsg).toContain("*doctorName:* Dr. Rohan Kulkarni");
    });

    it("sends CHECKOUT_STARTED Telegram alert when /api/create-order creates a valid SaaS order", async () => {
      const telegramMod = await import("../lib/telegram");
      const alertSpy = vi
        .spyOn(telegramMod, "sendTelegramAlert")
        .mockResolvedValue({ success: true, messageId: 101 });

      const { POST } = await import("../app/api/create-order/route");

      const req = new NextRequest("http://localhost:3000/api/create-order", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.0.0.42",
        },
        body: JSON.stringify({
          planId: "starter",
          customerName: "Dr. Priya Sharma",
          customerPhone: "+919823011223",
          customerEmail: "dr.priya@aundhclinic.in",
          businessName: "Aundh Skin & Dental Clinic",
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(200);

      expect(alertSpy).toHaveBeenCalledTimes(1);
      expect(alertSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: "CHECKOUT_STARTED",
          clinicName: "Aundh Skin & Dental Clinic",
          phone: "+919823011223",
          email: "dr.priya@aundhclinic.in",
          metadata: expect.objectContaining({
            planId: "starter",
            amountInr: 1499,
            orderId: "order_test_cro_001",
          }),
        })
      );

      alertSpy.mockRestore();
    });

    it("sends DEMO_LEAD_CAPTURED Telegram alert when requestClinicDemoWalkthrough is submitted", async () => {
      const telegramMod = await import("../lib/telegram");
      const alertSpy = vi
        .spyOn(telegramMod, "sendTelegramAlert")
        .mockResolvedValue({ success: true, messageId: 102 });

      const { requestClinicDemoWalkthrough } = await import("../lib/actions/enquiry");

      const res = await requestClinicDemoWalkthrough({
        doctorName: "Dr. Rohan Kulkarni",
        clinicName: "Kothrud Ortho Care",
        specialty: "Orthopedics",
        phone: "+919890012345",
        preferredTime: "5 PM - 7 PM",
        consultationRooms: "2",
      });

      expect(res.success).toBe(true);
      expect(alertSpy).toHaveBeenCalledTimes(1);
      expect(alertSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: "DEMO_LEAD_CAPTURED",
          clinicName: "Kothrud Ortho Care",
          phone: "+919890012345",
          metadata: expect.objectContaining({
            doctorName: "Dr. Rohan Kulkarni",
            specialty: "Orthopedics",
            preferredTime: "5 PM - 7 PM",
            consultationRooms: "2",
          }),
        })
      );

      alertSpy.mockRestore();
    });
  });
});
