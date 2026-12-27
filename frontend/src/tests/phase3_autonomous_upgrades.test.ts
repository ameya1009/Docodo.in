import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import crypto from "crypto";
import fs from "fs";
import path from "path";

const {
  mockAuth,
  mockGetBusinessSubscription,
  mockRazorpayOrdersCreate,
  mockPrismaClinicContractFindUnique,
  mockPrismaBookingFindUnique,
  mockPrismaBookingFindFirst,
  mockPrismaUserFindUnique,
  mockPrismaUserCreate,
  mockPrismaVerificationTokenDeleteMany,
  mockPrismaVerificationTokenCreate,
  mockPrismaBusinessFindFirst,
  mockPrismaBusinessFindUnique,
  mockPrismaBusinessFindMany,
  mockPrismaBusinessCreate,
  mockPrismaBusinessUpdate,
  mockPrismaWorkingHoursCreate,
  mockPrismaServiceCreate,
  mockPrismaClinicContractUpdateMany,
  mockPrismaWebhookEventUpdate,
  mockPrismaCustomerFindMany,
  mockPrismaWhatsAppLogCreateMany,
  mockSendAccountActivationEmail,
  mockSendWelcomeWithInvoiceEmail,
  mockSendAdminNotification,
  mockProvisionGrowth,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockGetBusinessSubscription: vi.fn(() => Promise.resolve({ status: "ACTIVE", currentPeriodEnd: new Date(Date.now() + 86400000) })),
  mockRazorpayOrdersCreate: vi.fn(),
  mockPrismaClinicContractFindUnique: vi.fn(),
  mockPrismaBookingFindUnique: vi.fn(),
  mockPrismaBookingFindFirst: vi.fn(),
  mockPrismaUserFindUnique: vi.fn(),
  mockPrismaUserCreate: vi.fn(),
  mockPrismaVerificationTokenDeleteMany: vi.fn(),
  mockPrismaVerificationTokenCreate: vi.fn(),
  mockPrismaBusinessFindFirst: vi.fn(),
  mockPrismaBusinessFindUnique: vi.fn(),
  mockPrismaBusinessFindMany: vi.fn(),
  mockPrismaBusinessCreate: vi.fn(),
  mockPrismaBusinessUpdate: vi.fn(),
  mockPrismaWorkingHoursCreate: vi.fn(),
  mockPrismaServiceCreate: vi.fn(),
  mockPrismaClinicContractUpdateMany: vi.fn(),
  mockPrismaWebhookEventUpdate: vi.fn(),
  mockPrismaCustomerFindMany: vi.fn(),
  mockPrismaWhatsAppLogCreateMany: vi.fn(),
  mockSendAccountActivationEmail: vi.fn(() => Promise.resolve()),
  mockSendWelcomeWithInvoiceEmail: vi.fn(() => Promise.resolve()),
  mockSendAdminNotification: vi.fn(() => Promise.resolve()),
  mockProvisionGrowth: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/lib/auth", () => ({
  auth: mockAuth,
  signIn: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/lib/razorpay", () => ({
  razorpay: {
    orders: {
      create: mockRazorpayOrdersCreate,
    },
  },
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => Promise.resolve({ get: () => undefined })),
}));

vi.mock("@/lib/notifications", () => ({
  sendAccountActivationEmail: mockSendAccountActivationEmail,
  sendAdminNotification: mockSendAdminNotification,
  sendBookingConfirmationEmail: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/lib/services/invoice-email-service", () => ({
  sendWelcomeWithInvoiceEmail: mockSendWelcomeWithInvoiceEmail,
}));

vi.mock("@/lib/services/entitlement-service", () => ({
  getBusinessSubscription: mockGetBusinessSubscription,
}));

vi.mock("@/lib/services/provisioning-service", () => ({
  provisionStarter: vi.fn(() => Promise.resolve()),
  provisionGrowth: mockProvisionGrowth,
  provisionConcierge: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/lib/events/event-bus", () => ({
  eventBus: {
    publish: vi.fn(() => Promise.resolve()),
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    clinicContract: {
      findUnique: mockPrismaClinicContractFindUnique,
      updateMany: mockPrismaClinicContractUpdateMany,
    },
    booking: {
      findUnique: mockPrismaBookingFindUnique,
      findFirst: mockPrismaBookingFindFirst,
    },
    user: {
      findUnique: mockPrismaUserFindUnique,
      create: mockPrismaUserCreate,
    },
    verificationToken: {
      deleteMany: mockPrismaVerificationTokenDeleteMany,
      create: mockPrismaVerificationTokenCreate,
    },
    business: {
      findFirst: mockPrismaBusinessFindFirst,
      findUnique: mockPrismaBusinessFindUnique,
      findMany: mockPrismaBusinessFindMany,
      create: mockPrismaBusinessCreate,
      update: mockPrismaBusinessUpdate,
    },
    workingHours: {
      create: mockPrismaWorkingHoursCreate,
    },
    service: {
      create: mockPrismaServiceCreate,
    },
    webhookEvent: {
      update: mockPrismaWebhookEventUpdate,
    },
    customer: {
      findMany: mockPrismaCustomerFindMany,
    },
    whatsAppLog: {
      createMany: mockPrismaWhatsAppLogCreateMany,
    },
  },
}));

import { POST as createOrderPost } from "../app/api/create-order/route";
import { POST as verifyPaymentPost } from "../app/api/verify-payment/route";
import { POST as whatsappWebhookPost } from "../app/api/webhooks/whatsapp/route";
import { POST as processWebhookPost } from "../app/api/queue/process-webhook/route";
import { GET as cronGreetingsGet } from "../app/api/cron/greetings/route";
import { WebhookQueueManager } from "../lib/queue/webhook-queue";
import {
  save15MinuteOnboardingAction,
  saveBusinessStyle,
  launchStep1_Website,
} from "../lib/actions/onboarding";
import { runSupervisorMissionAction } from "../lib/actions/growth-os/supervisor";
import { createPublicEnquiry, requestClinicDemoWalkthrough } from "../lib/actions/enquiry";
import { DocodoBackendAPI } from "../lib/api-client";
import sitemap from "../app/sitemap";

describe("Phase 3 Autonomous State-Wide Upgrades & Security Hardening", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue(null);
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe("Tier 1: Payment Integrity, Auth Hardening & Slot Logic", () => {
    it("rejects client-tampered ₹1 amount for Growth plan in /api/create-order", async () => {
      const req = new NextRequest("http://localhost:3000/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: "growth",
          amount: 100, // ₹1 tampering attempt
          currency: "INR",
        }),
      });

      const res = await createOrderPost(req);
      const data = await res.json();
      expect(res.status).toBe(400);
      expect(data.error).toContain("Amount mismatch");
      expect(mockRazorpayOrdersCreate).not.toHaveBeenCalled();
    });

    it("rejects free pilot plan in /api/create-order", async () => {
      const req = new NextRequest("http://localhost:3000/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: "pilot",
          amount: 100,
        }),
      });

      const res = await createOrderPost(req);
      expect(res.status).toBe(400);
      expect(mockRazorpayOrdersCreate).not.toHaveBeenCalled();
    });

    it("creates Razorpay order using server-authoritative PLANS_CONFIG amount", async () => {
      mockRazorpayOrdersCreate.mockResolvedValueOnce({
        id: "order_server_123",
        amount: 349900,
        currency: "INR",
        receipt: "rcpt_plan_1",
        notes: { planId: "growth" },
      });

      const req = new NextRequest("http://localhost:3000/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: "growth",
          customerEmail: "dr@clinic.in",
        }),
      });

      const res = await createOrderPost(req);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.amount).toBe(349900);
      expect(mockRazorpayOrdersCreate).toHaveBeenCalledWith(
        expect.objectContaining({ amount: 349900, currency: "INR" })
      );
    });

    it("never leaks activation_url in /api/verify-payment JSON response", async () => {
      process.env.RAZORPAY_KEY_SECRET = "test_rzp_secret_123";
      const orderId = "order_act_1";
      const paymentId = "pay_act_1";
      const signature = crypto
        .createHmac("sha256", "test_rzp_secret_123")
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

      mockPrismaBookingFindFirst.mockResolvedValueOnce(null);
      mockPrismaUserFindUnique.mockResolvedValueOnce({ id: "user_1", email: "doc@clinic.in" });
      mockPrismaBusinessFindFirst.mockResolvedValueOnce({ id: "biz_1" });
      mockPrismaVerificationTokenDeleteMany.mockResolvedValueOnce({});
      mockPrismaVerificationTokenCreate.mockResolvedValueOnce({});

      const req = new NextRequest("http://localhost:3000/api/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
          planId: "growth",
          email: "doc@clinic.in",
        }),
      });

      const res = await verifyPaymentPost(req);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.activation_url).toBeUndefined();
      expect(data.activation_email_sent).toBe(true);
    });

    it("enforces authentication on /onboarding in authConfig.callbacks.authorized", async () => {
      const { authConfig } = await import("../lib/auth.config");
      const authorized = authConfig.callbacks?.authorized as any;

      const unauthOnboarding = authorized({
        auth: null,
        request: {
          nextUrl: new URL("https://docodo.in/onboarding"),
          url: "https://docodo.in/onboarding",
        },
      });
      expect(unauthOnboarding?.headers?.get("location")).toContain("/auth/login");

      const publicActivate = authorized({
        auth: null,
        request: {
          nextUrl: new URL("https://docodo.in/onboarding/activate"),
          url: "https://docodo.in/onboarding/activate",
        },
      });
      expect(publicActivate).toBe(true);
    });

    it("seeds WorkingHours with canonical MON-SUN keys in WebhookQueueManager", async () => {
      mockPrismaClinicContractFindUnique.mockResolvedValueOnce({ businessId: null });
      mockPrismaUserFindUnique.mockResolvedValueOnce({ id: "user_1" });
      mockPrismaBusinessFindFirst.mockResolvedValueOnce({ id: "biz_wh_1" });
      mockPrismaBusinessFindUnique.mockResolvedValueOnce({
        id: "biz_wh_1",
        name: "Pune Dental",
        slug: "pune-dental",
        phone: "+919822001122",
        email: "doc@punedental.in",
        workingHours: [],
        services: [],
      });
      mockPrismaWorkingHoursCreate.mockResolvedValue({});
      mockPrismaServiceCreate.mockResolvedValue({});
      mockPrismaWebhookEventUpdate.mockResolvedValue({});

      await WebhookQueueManager.processWorkerJob({
        eventId: "evt_wh_test",
        eventType: "subscription.activated",
        rawBody: "{}",
        attempts: 1,
        payload: {
          payload: {
            subscription: {
              entity: {
                id: "sub_wh_1",
                notes: { planId: "growth", customerEmail: "doc@punedental.in" },
              },
            },
          },
        },
      });

      const createdDays = mockPrismaWorkingHoursCreate.mock.calls.map(
        (call) => call[0].data.day
      );
      expect(createdDays).toEqual(["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]);
    });

    it("verifies BookingPageClient filters bookedSlots by staffId and aligns isDayOpen", () => {
      const bookingClientSrc = fs.readFileSync(
        path.resolve(__dirname, "../app/book/[slug]/BookingPageClient.tsx"),
        "utf-8"
      );
      expect(bookingClientSrc).toContain("selectedStaff?.id && b.staffId && b.staffId !== selectedStaff.id");
      expect(bookingClientSrc).toContain("return wh?.isOpen ?? false;");
    });

    it("verifies DocodoQABot aligns Pilot limits and hides on /book/ and /dashboard", () => {
      const qaBotSrc = fs.readFileSync(
        path.resolve(__dirname, "../components/ui/DocodoQABot.tsx"),
        "utf-8"
      );
      expect(qaBotSrc).toContain("₹0 / 14-day free trial (up to 50 bookings)");
      expect(qaBotSrc).toContain('pathname?.startsWith("/book/") || pathname?.startsWith("/dashboard")');
    });
  });

  describe("Tier 2: Webhook Security, Ownership Guards & DPDP Act 2023", () => {
    it("rejects WhatsApp webhook POST with invalid X-Hub-Signature-256", async () => {
      process.env.WHATSAPP_APP_SECRET = "meta_app_secret_xyz";

      const req = new NextRequest("http://localhost:3000/api/webhooks/whatsapp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-hub-signature-256": "sha256=deadbeef",
        },
        body: JSON.stringify({ entry: [] }),
      });

      const res = await whatsappWebhookPost(req);
      expect(res.status).toBe(401);
    });

    it("accepts valid X-Hub-Signature-256 and does not fall back across tenants", async () => {
      process.env.WHATSAPP_APP_SECRET = "meta_app_secret_xyz";
      mockPrismaBusinessFindFirst.mockResolvedValueOnce(null);

      const payload = JSON.stringify({
        entry: [
          {
            changes: [
              {
                value: {
                  metadata: { display_phone_number: "919999999999" },
                  messages: [{ id: "m1", from: "919822011223", text: { body: "Hi" } }],
                },
              },
            ],
          },
        ],
      });
      const sig = crypto
        .createHmac("sha256", "meta_app_secret_xyz")
        .update(payload)
        .digest("hex");

      const req = new NextRequest("http://localhost:3000/api/webhooks/whatsapp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-hub-signature-256": `sha256=${sig}`,
        },
        body: payload,
      });

      const res = await whatsappWebhookPost(req);
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(data.status).toBe("UNMATCHED_BUSINESS");
    });

    it("enforces ownership & validation in onboarding actions", async () => {
      mockAuth.mockResolvedValueOnce(null);
      await expect(saveBusinessStyle("biz_1", "modern")).rejects.toThrow("Unauthorized");

      mockAuth.mockResolvedValueOnce({ user: { id: "user_attacker" } });
      mockPrismaBusinessFindUnique.mockResolvedValueOnce({ ownerId: "user_real_owner" });
      await expect(saveBusinessStyle("biz_1", "modern")).rejects.toThrow("Forbidden");

      mockAuth.mockResolvedValueOnce(null);
      await expect(launchStep1_Website("biz_1")).rejects.toThrow("Unauthorized");

      mockAuth.mockResolvedValueOnce({ user: { id: "user_1" } });
      const badPhoneRes = await save15MinuteOnboardingAction({
        name: "Test Clinic",
        category: "Dental",
        phone: "123",
        city: "Pune",
        services: [],
        workingHours: [],
      });
      expect(badPhoneRes.success).toBe(false);
      expect(badPhoneRes.error).toContain("10-digit");
    });

    it("blocks unauthenticated and non-founder runSupervisorMissionAction", async () => {
      mockAuth.mockResolvedValueOnce(null);
      const res = await runSupervisorMissionAction({
        objective: "Test mission",
        city: "Pune",
      } as any);
      expect(res.success).toBe(false);
      expect(res.error).toContain("Unauthorized");

      // Non-founder regular OWNER user must also be rejected
      mockAuth.mockResolvedValue({
        user: { id: "user_owner_1", email: "clinic@example.com", role: "OWNER" },
      });
      const ownerRes = await runSupervisorMissionAction({
        objective: "Test mission",
        city: "Pune",
      } as any);
      expect(ownerRes.success).toBe(false);
      expect(ownerRes.error).toContain("Unauthorized");
    });

    it("fails closed in sendWhatsAppBroadcast if DPDP opt-out query fails", async () => {
      mockPrismaCustomerFindMany.mockRejectedValueOnce(new Error("DB connection error"));
      const res = await DocodoBackendAPI.sendWhatsAppBroadcast({
        businessId: "biz_1",
        template: "Clinic update",
        numbers: ["+91 98220 00001"],
      });
      expect(res.success).toBe(false);
      expect(mockPrismaWhatsAppLogCreateMany).not.toHaveBeenCalled();
    });

    it("validates enquiry inputs with Zod", async () => {
      await expect(
        createPublicEnquiry({
          businessId: "biz_1",
          name: "A",
          phone: "123",
        })
      ).rejects.toThrow();

      await expect(
        requestClinicDemoWalkthrough({
          doctorName: "D",
          clinicName: "Clinic",
          specialty: "Dental",
          phone: "123",
          preferredTime: "Morning",
        })
      ).rejects.toThrow();
    });

    it("enforces optedOut: false in sendWhatsAppBroadcast and /api/cron/greetings", async () => {
      delete process.env.WHATSAPP_ACCESS_TOKEN;
      delete process.env.WHATSAPP_PHONE_NUMBER_ID;

      mockPrismaCustomerFindMany.mockResolvedValueOnce([
        { phone: "919822000001" }, // opted out
      ]);
      mockPrismaWhatsAppLogCreateMany.mockResolvedValueOnce({ count: 1 });

      const broadcastRes = await DocodoBackendAPI.sendWhatsAppBroadcast({
        businessId: "biz_1",
        template: "Clinic update",
        numbers: ["+91 98220 00001", "+91 98220 00002"],
      });

      expect(broadcastRes.count).toBe(1);
      expect(mockPrismaWhatsAppLogCreateMany).toHaveBeenCalledWith({
        data: [
          expect.objectContaining({
            recipient: "+91 98220 00002",
          }),
        ],
      });

      process.env.CRON_SECRET = "cron_secret_123";
      mockPrismaBusinessFindMany.mockResolvedValueOnce([
        {
          id: "biz_1",
          name: "Smile Clinic",
          slug: "smile-clinic",
          customers: [],
        },
      ]);

      mockPrismaCustomerFindMany.mockResolvedValueOnce([]);
      const cronReq = new NextRequest("http://localhost:3000/api/cron/greetings", {
        headers: { authorization: "Bearer cron_secret_123" },
      });
      const cronRes = await cronGreetingsGet(cronReq);
      expect(cronRes.status).toBe(200);
      expect(mockPrismaCustomerFindMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            businessId: "biz_1",
            optedOut: false,
          }),
        })
      );
    });

    it("verifies QStash signature and processes webhook jobs in /api/queue/process-webhook", async () => {
      process.env.QSTASH_CURRENT_SIGNING_KEY = "qstash_test_key";

      const badReq = new NextRequest("http://localhost:3000/api/queue/process-webhook", {
        method: "POST",
        headers: { "upstash-signature": "invalid.jwt.sig" },
        body: JSON.stringify({ eventId: "e1", eventType: "payment.failed", payload: {} }),
      });
      const badRes = await processWebhookPost(badReq);
      expect(badRes.status).toBe(401);

      const rawBody = JSON.stringify({
        eventId: "evt_qstash_1",
        eventType: "payment.failed",
        payload: { payload: {} },
      });
      const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
      const bodyHash = crypto.createHash("sha256").update(rawBody).digest("base64url");
      const claims = Buffer.from(
        JSON.stringify({
          iss: "Upstash",
          exp: Math.floor(Date.now() / 1000) + 300,
          body: bodyHash,
        })
      ).toString("base64url");
      const sig = crypto
        .createHmac("sha256", "qstash_test_key")
        .update(`${header}.${claims}`)
        .digest("base64url");

      mockPrismaWebhookEventUpdate.mockResolvedValueOnce({});

      const goodReq = new NextRequest("http://localhost:3000/api/queue/process-webhook", {
        method: "POST",
        headers: { "upstash-signature": `${header}.${claims}.${sig}` },
        body: rawBody,
      });
      const goodRes = await processWebhookPost(goodReq);
      expect(goodRes.status).toBe(200);
    });
  });

  describe("Tier 3: State-Wide SEO, Sitemap & LCP Optimization", () => {
    it("generates dynamic sitemap with published clinics and state/city routes without duplicate policy URLs", async () => {
      mockPrismaBusinessFindMany.mockResolvedValueOnce([
        { slug: "kothrud-dental", city: "Pune", state: "Maharashtra", updatedAt: new Date() },
      ]);

      const entries = await sitemap();
      const urls = entries.map((e) => e.url);

      expect(urls).toContain("https://www.docodo.in/book/kothrud-dental");
      expect(urls).toContain("https://www.docodo.in/clinics/maharashtra/pune");
      expect(urls).not.toContain("https://www.docodo.in/privacy-policy");
      expect(urls).not.toContain("https://www.docodo.in/terms-of-service");
      expect(urls).not.toContain("https://www.docodo.in/refunds");
    });

    it("verifies book/[slug]/page.tsx uses notFound(), business.state, and removes latitude/longitude", () => {
      const bookPageSrc = fs.readFileSync(
        path.resolve(__dirname, "../app/book/[slug]/page.tsx"),
        "utf-8"
      );
      expect(bookPageSrc).toContain("notFound()");
      expect(bookPageSrc).toContain("business.isPublished === false");
      expect(bookPageSrc).toContain('business.state || "Maharashtra"');
      expect(bookPageSrc).not.toContain("business.latitude");
      expect(bookPageSrc).not.toContain("business.longitude");
    });

    it("verifies clinics/[state]/[city]/page.tsx exists with LocalBusiness schema", () => {
      const cityPageSrc = fs.readFileSync(
        path.resolve(__dirname, "../app/clinics/[state]/[city]/page.tsx"),
        "utf-8"
      );
      expect(cityPageSrc).toContain('"@type": "LocalBusiness"');
      expect(cityPageSrc).toContain("isPublished: true");
    });

    it("verifies LayoutEffects.tsx and 02-Hero.tsx do not block LCP with initial opacity: 0", () => {
      const layoutSrc = fs.readFileSync(
        path.resolve(__dirname, "../components/layout/LayoutEffects.tsx"),
        "utf-8"
      );
      const heroSrc = fs.readFileSync(
        path.resolve(__dirname, "../components/sections/02-Hero.tsx"),
        "utf-8"
      );
      expect(layoutSrc).not.toContain("initial={{ opacity: 0");
      expect(heroSrc).not.toContain("initial={{ opacity: 0");
    });
  });
});
