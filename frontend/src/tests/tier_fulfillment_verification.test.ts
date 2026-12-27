import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

const {
  mockSession,
  mockPrisma,
  mockRecalculateEntitlements,
  mockHasFeature,
  mockCanConsume,
  mockRecordUsage,
  mockSendTelegramAlert,
  mockDispatchWhatsAppMessage,
  mockVerifyNDRBooking,
  mockSendBookingConfirmationEmail,
  mockGenerateAIResponse,
} = vi.hoisted(() => {
  const mockSession = {
    user: { id: "user_owner_1", email: "clinic@docodo.in", name: "Dr. Meera" },
  };

  const mockPrisma = {
    business: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    user: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    subscription: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    usageRecord: {
      upsert: vi.fn(),
    },
    conciergeOrder: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    businessEntitlement: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    booking: {
      findMany: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
      groupBy: vi.fn(),
    },
    customer: {
      count: vi.fn(),
      findFirst: vi.fn(),
      upsert: vi.fn(),
    },
    enquiry: {
      findMany: vi.fn(),
    },
    service: {
      findUnique: vi.fn(),
    },
    staff: {
      findMany: vi.fn(),
    },
    conversation: {
      upsert: vi.fn(),
      update: vi.fn(),
    },
    chatMessage: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
    whatsAppLog: {
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  return {
    mockSession,
    mockPrisma,
    mockRecalculateEntitlements: vi.fn(() => Promise.resolve()),
    mockHasFeature: vi.fn(),
    mockCanConsume: vi.fn(() => Promise.resolve({ allowed: true, remaining: 50, limit: 50, current: 0 })),
    mockRecordUsage: vi.fn(() => Promise.resolve({ count: 1 })),
    mockSendTelegramAlert: vi.fn(() => Promise.resolve({ success: true, messageId: 101 })),
    mockDispatchWhatsAppMessage: vi.fn(() => Promise.resolve({ success: true, messageId: "wa_1" })),
    mockVerifyNDRBooking: vi.fn(() => Promise.resolve({ success: true })),
    mockSendBookingConfirmationEmail: vi.fn(() => Promise.resolve({ success: true })),
    mockGenerateAIResponse: vi.fn(() => Promise.resolve({ text: "AI reply", providerUsed: "mock" })),
  };
});

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(() => Promise.resolve(mockSession)),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/lib/services/entitlement-service", async () => {
  const actual = await vi.importActual<typeof import("../lib/services/entitlement-service")>(
    "../lib/services/entitlement-service"
  );
  return {
    ...actual,
    recalculateEntitlements: mockRecalculateEntitlements,
    hasFeature: mockHasFeature,
    canConsume: mockCanConsume,
    recordUsage: mockRecordUsage,
  };
});

vi.mock("@/lib/telegram", async () => {
  const actual = await vi.importActual<typeof import("../lib/telegram")>("../lib/telegram");
  return {
    ...actual,
    sendTelegramAlert: mockSendTelegramAlert,
  };
});

vi.mock("@/lib/api-client", () => ({
  DocodoBackendAPI: {
    dispatchWhatsAppMessage: mockDispatchWhatsAppMessage,
    verifyNDRBooking: mockVerifyNDRBooking,
  },
}));

vi.mock("@/lib/notifications", () => ({
  sendBookingConfirmationEmail: mockSendBookingConfirmationEmail,
  sendAdminNotification: vi.fn(() => Promise.resolve({ success: true })),
}));

vi.mock("@/lib/engines/ai-engine", () => ({
  generateAIResponse: mockGenerateAIResponse,
}));

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: vi.fn(() => ({ allowed: true })),
  checkRateLimitAsync: vi.fn(async () => ({ allowed: true })),
}));

vi.mock("@/lib/concurrency", () => ({
  runWithSerializationRetry: vi.fn((fn: any) => fn()),
  isSerializationConflict: vi.fn(() => false),
}));

import {
  PLANS_CONFIG,
  PLAN_IDS,
  FEATURE_KEYS,
} from "../lib/plans-config";
import {
  provisionStarter,
  provisionGrowth,
  provisionConcierge,
} from "../lib/services/provisioning-service";
import { GET as cronRemindersGET } from "../app/api/cron/reminders/route";
import { getDashboardData } from "../lib/actions/dashboard";
import { createPublicBooking } from "../lib/actions/booking";
import { POST as whatsappWebhookPOST } from "../app/api/webhooks/whatsapp/route";

describe("Tier Fulfillment, Provisioning & Runtime Gating Verification", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe("1. PLANS_CONFIG Pricing & Entitlements", () => {
    it("matches commercial pricing and core entitlements for Pilot, Starter, Growth, and Concierge", () => {
      // Pilot: ₹0
      expect(PLANS_CONFIG[PLAN_IDS.PILOT].price).toBe(0);
      expect(PLANS_CONFIG[PLAN_IDS.PILOT].displayPrice).toBe("₹0");
      expect(PLANS_CONFIG[PLAN_IDS.PILOT].bookingLimit).toBe(50);
      expect(PLANS_CONFIG[PLAN_IDS.PILOT].entitlements[FEATURE_KEYS.WHATSAPP_CONFIRMATIONS]).toBe(false);
      expect(PLANS_CONFIG[PLAN_IDS.PILOT].entitlements[FEATURE_KEYS.EMAIL_CONFIRMATIONS]).toBe(false);
      expect(PLANS_CONFIG[PLAN_IDS.PILOT].entitlements[FEATURE_KEYS.PREVISIT_REMINDERS]).toBe(false);
      expect(PLANS_CONFIG[PLAN_IDS.PILOT].entitlements[FEATURE_KEYS.AI_ASSISTANT]).toBe(false);

      // Starter: ₹1,499
      expect(PLANS_CONFIG[PLAN_IDS.STARTER].price).toBe(1499);
      expect(PLANS_CONFIG[PLAN_IDS.STARTER].displayPrice).toBe("₹1,499");
      expect(PLANS_CONFIG[PLAN_IDS.STARTER].bookingLimit).toBe("UNLIMITED");
      expect(PLANS_CONFIG[PLAN_IDS.STARTER].entitlements[FEATURE_KEYS.WHATSAPP_CONFIRMATIONS]).toBe(true);
      expect(PLANS_CONFIG[PLAN_IDS.STARTER].entitlements[FEATURE_KEYS.EMAIL_CONFIRMATIONS]).toBe(true);
      expect(PLANS_CONFIG[PLAN_IDS.STARTER].entitlements[FEATURE_KEYS.PREVISIT_REMINDERS]).toBe(false);
      expect(PLANS_CONFIG[PLAN_IDS.STARTER].entitlements[FEATURE_KEYS.AI_ASSISTANT]).toBe(false);
      expect(PLANS_CONFIG[PLAN_IDS.STARTER].entitlements[FEATURE_KEYS.ROUND_ROBIN]).toBe(false);

      // Growth: ₹3,499
      expect(PLANS_CONFIG[PLAN_IDS.GROWTH].price).toBe(3499);
      expect(PLANS_CONFIG[PLAN_IDS.GROWTH].displayPrice).toBe("₹3,499");
      expect(PLANS_CONFIG[PLAN_IDS.GROWTH].bookingLimit).toBe("UNLIMITED");
      expect(PLANS_CONFIG[PLAN_IDS.GROWTH].entitlements[FEATURE_KEYS.PREVISIT_REMINDERS]).toBe(true);
      expect(PLANS_CONFIG[PLAN_IDS.GROWTH].entitlements[FEATURE_KEYS.AI_ASSISTANT]).toBe(true);
      expect(PLANS_CONFIG[PLAN_IDS.GROWTH].entitlements[FEATURE_KEYS.ROUND_ROBIN]).toBe(true);
      expect(PLANS_CONFIG[PLAN_IDS.GROWTH].entitlements[FEATURE_KEYS.MULTI_STAFF]).toBe(true);

      // Concierge (Done-For-You Setup): ₹7,999
      expect(PLANS_CONFIG[PLAN_IDS.CONCIERGE].price).toBe(7999);
      expect(PLANS_CONFIG[PLAN_IDS.CONCIERGE].displayPrice).toBe("₹7,999");
      expect(PLANS_CONFIG[PLAN_IDS.CONCIERGE].bookingLimit).toBe("UNLIMITED");
      expect(PLANS_CONFIG[PLAN_IDS.CONCIERGE].entitlements[FEATURE_KEYS.CONCIERGE_ONBOARDING]).toBe(true);
      expect(PLANS_CONFIG[PLAN_IDS.CONCIERGE].entitlements[FEATURE_KEYS.PREVISIT_REMINDERS]).toBe(true);
      expect(PLANS_CONFIG[PLAN_IDS.CONCIERGE].entitlements[FEATURE_KEYS.AI_ASSISTANT]).toBe(true);
    });
  });

  describe("2. Provisioning Activation, Entitlements & Specialist Alert", () => {
    it("provisionStarter activates & publishes business and recalculates entitlements", async () => {
      mockPrisma.subscription.findFirst.mockResolvedValue(null);
      mockPrisma.subscription.create.mockResolvedValue({ id: "sub_starter" });
      mockPrisma.business.findUnique.mockResolvedValue({ ownerId: "user_owner_1" });
      mockPrisma.user.update.mockResolvedValue({ id: "user_owner_1", plan: "STARTER" });
      mockPrisma.business.update.mockResolvedValue({ id: "biz_1", isPublished: true });

      const res = await provisionStarter("biz_1", { orderId: "ord_1" });

      expect(res.success).toBe(true);
      expect(res.plan).toBe(PLAN_IDS.STARTER);
      expect(mockPrisma.business.update).toHaveBeenCalledWith({
        where: { id: "biz_1" },
        data: { isPublished: true },
      });
      expect(mockRecalculateEntitlements).toHaveBeenCalledWith("biz_1", mockPrisma);
    });

    it("provisionGrowth activates & publishes business and recalculates entitlements", async () => {
      mockPrisma.subscription.findFirst.mockResolvedValue({ id: "sub_existing" });
      mockPrisma.subscription.update.mockResolvedValue({ id: "sub_existing" });
      mockPrisma.business.findUnique.mockResolvedValue({ ownerId: "user_owner_1" });
      mockPrisma.user.update.mockResolvedValue({ id: "user_owner_1", plan: "GROWTH" });
      mockPrisma.business.update.mockResolvedValue({ id: "biz_1", isPublished: true });

      const res = await provisionGrowth("biz_1", { orderId: "ord_2" });

      expect(res.success).toBe(true);
      expect(res.plan).toBe(PLAN_IDS.GROWTH);
      expect(mockPrisma.business.update).toHaveBeenCalledWith({
        where: { id: "biz_1" },
        data: { isPublished: true },
      });
      expect(mockRecalculateEntitlements).toHaveBeenCalledWith("biz_1", mockPrisma);
    });

    it("provisionConcierge creates ConciergeOrder, activates business, recalculates entitlements, and alerts specialist", async () => {
      mockPrisma.conciergeOrder.findFirst.mockResolvedValue(null);
      mockPrisma.conciergeOrder.create.mockResolvedValue({
        id: "concierge_1",
        assignedSpecialist: "Ameya Kshirsagar",
      });
      mockPrisma.subscription.findFirst.mockResolvedValue(null);
      mockPrisma.subscription.create.mockResolvedValue({ id: "sub_concierge" });
      mockPrisma.business.findUnique.mockResolvedValue({
        ownerId: "user_owner_1",
        name: "Smile Craft Clinic",
        phone: "9822011223",
        email: "smile@clinic.in",
        slug: "smile-craft",
      });
      mockPrisma.business.update.mockResolvedValue({ id: "biz_1", isPublished: true });
      mockPrisma.user.update.mockResolvedValue({ id: "user_owner_1", plan: "CONCIERGE" });

      const res = await provisionConcierge("biz_1", {
        orderId: "order_rzp_4999",
        paymentId: "pay_rzp_4999",
      });

      expect(res.success).toBe(true);
      expect(res.plan).toBe(PLAN_IDS.CONCIERGE);
      expect(mockPrisma.conciergeOrder.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            businessId: "biz_1",
            assignedSpecialist: "Ameya Kshirsagar",
            razorpayOrderId: "order_rzp_4999",
            razorpayPaymentId: "pay_rzp_4999",
          }),
        })
      );
      expect(mockPrisma.business.update).toHaveBeenCalledWith({
        where: { id: "biz_1" },
        data: { isPublished: true },
      });
      expect(mockRecalculateEntitlements).toHaveBeenCalledWith("biz_1", mockPrisma);
      expect(mockSendTelegramAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: "CONCIERGE_ORDER_CREATED",
          clinicName: "Smile Craft Clinic",
          metadata: expect.objectContaining({
            Specialist: expect.stringContaining("Ameya Kshirsagar"),
          }),
        })
      );
    });
  });

  describe("3. Cron Pre-Visit Reminders Feature Gating", () => {
    it("skips PREVISIT_REMINDERS for Pilot/Starter clinics and sends for Growth/Concierge clinics", async () => {
      process.env.CRON_SECRET = "test_cron_secret";

      const pilotBooking = {
        id: "book_pilot_1",
        businessId: "biz_pilot",
        customerName: "Aarav",
        customerPhone: "9876543210",
        customerEmail: "aarav@example.com",
        date: "2026-12-10",
        startTime: "10:00",
        price: 500,
        business: { name: "Pilot Clinic", address: "Pune" },
        service: { name: "Consultation" },
        customer: { optedOut: false },
      };

      const growthBooking = {
        id: "book_growth_1",
        businessId: "biz_growth",
        customerName: "Priya",
        customerPhone: "9876543211",
        customerEmail: "priya@example.com",
        date: "2026-12-10",
        startTime: "11:00",
        price: 1500,
        business: { name: "Growth Clinic", address: "Mumbai" },
        service: { name: "Dental Scaling" },
        customer: { optedOut: false },
      };

      // First call: 24h bookings; Second call: 2h bookings
      mockPrisma.booking.findMany
        .mockResolvedValueOnce([pilotBooking, growthBooking])
        .mockResolvedValueOnce([pilotBooking, growthBooking]);

      mockPrisma.booking.update.mockResolvedValue({});

      mockHasFeature.mockImplementation(async (businessId: string, featureKey: string) => {
        if (featureKey === FEATURE_KEYS.PREVISIT_REMINDERS) {
          return businessId === "biz_growth";
        }
        return false;
      });

      const req = new NextRequest("http://localhost:3000/api/cron/reminders?test=true", {
        method: "GET",
        headers: { authorization: "Bearer test_cron_secret" },
      });

      const res = await cronRemindersGET(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.reminders24hSent).toBe(1);
      expect(data.reminders2hSent).toBe(1);
      expect(data.skippedEntitlement).toBe(2);

      // Only Growth clinic received WhatsApp & Email reminders
      expect(mockDispatchWhatsAppMessage).toHaveBeenCalledTimes(2);
      expect(mockDispatchWhatsAppMessage).toHaveBeenCalledWith(
        expect.objectContaining({ businessId: "biz_growth", messageType: "REMINDER_24HR" })
      );
      expect(mockDispatchWhatsAppMessage).toHaveBeenCalledWith(
        expect.objectContaining({ businessId: "biz_growth", messageType: "REMINDER_2HR" })
      );
      expect(mockSendBookingConfirmationEmail).toHaveBeenCalledTimes(1);
      expect(mockSendBookingConfirmationEmail).toHaveBeenCalledWith(
        expect.objectContaining({ toEmail: "priya@example.com" })
      );
    });
  });

  describe("4. Booking Confirmation & WhatsApp AI Assistant Runtime Gating", () => {
    it("skips WhatsApp and Email booking confirmations on Pilot when features are disabled", async () => {
      mockHasFeature.mockResolvedValue(false);

      const txMock = {
        business: {
          findFirst: vi.fn().mockResolvedValue({ id: "biz_pilot", name: "Pilot Clinic", slug: "pilot-clinic" }),
        },
        service: {
          findUnique: vi.fn().mockResolvedValue({
            id: "srv_1",
            businessId: "biz_pilot",
            name: "Checkup",
            duration: 30,
            price: 500,
            isActive: true,
          }),
        },
        booking: {
          findMany: vi.fn().mockResolvedValue([]),
          create: vi.fn().mockResolvedValue({
            id: "book_p1",
            businessId: "biz_pilot",
            serviceId: "srv_1",
            staffId: null,
            customerId: "cust_1",
            endTime: "10:30",
            duration: 30,
            price: 500,
            status: "CONFIRMED",
            paymentStatus: "UNPAID",
            paymentMethod: "UPI",
            service: { name: "Checkup" },
          }),
        },
        customer: {
          upsert: vi.fn().mockResolvedValue({ id: "cust_1" }),
        },
      };

      mockPrisma.$transaction.mockImplementation(async (cb: any) => cb(txMock));

      await createPublicBooking({
        businessId: "biz_pilot",
        serviceId: "srv_1",
        customerName: "Rohan",
        customerPhone: "9876543210",
        customerEmail: "rohan@example.com",
        date: "2026-12-15",
        startTime: "10:00",
      });

      expect(mockVerifyNDRBooking).not.toHaveBeenCalled();
      expect(mockSendBookingConfirmationEmail).not.toHaveBeenCalled();
    });

    it("skips generateAIResponse and sends booking CTA fallback on WhatsApp webhook when AI_ASSISTANT is disabled", async () => {
      mockHasFeature.mockResolvedValue(false);
      mockPrisma.business.findFirst.mockResolvedValue({
        id: "biz_starter",
        name: "Starter Dental",
        industry: "Dental",
        address: "Pune",
        city: "Pune",
        slug: "starter-dental",
        services: [],
        workingHours: [],
        knowledgeBases: [],
      });
      mockPrisma.conversation.upsert.mockResolvedValue({ id: "conv_s1", isBotPaused: false });
      mockPrisma.chatMessage.create.mockResolvedValue({});
      mockPrisma.whatsAppLog.create.mockResolvedValue({});
      mockPrisma.customer.findFirst.mockResolvedValue(null);

      const req = new NextRequest("http://localhost:3000/api/webhooks/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entry: [
            {
              changes: [
                {
                  value: {
                    metadata: { display_phone_number: "919284310604" },
                    messages: [
                      {
                        id: "wamid_starter_1",
                        from: "919876543210",
                        text: { body: "What are your clinic timings?" },
                      },
                    ],
                  },
                },
              ],
            },
          ],
        }),
      });

      const res = await whatsappWebhookPOST(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.status).toBe("AI_ASSISTANT_NOT_ENABLED");
      expect(mockGenerateAIResponse).not.toHaveBeenCalled();
      expect(mockDispatchWhatsAppMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          businessId: "biz_starter",
          customMessage: expect.stringContaining("https://docodo.in/book/starter-dental"),
        })
      );
    });
  });

  describe("5. getDashboardData() Subscription, Entitlements & ConciergeOrder", () => {
    it("returns subscription, resolved entitlements map, and latest conciergeOrder", async () => {
      const futureEnd = new Date(Date.now() + 25 * 24 * 60 * 60 * 1000);
      const mockBusiness = {
        id: "biz_dash_1",
        name: "Dash Dental",
        slug: "dash-dental",
        services: [],
        staff: [],
        workingHours: [],
        bookings: [],
      };

      mockPrisma.user.findFirst.mockResolvedValue({
        id: "user_owner_1",
        plan: "CONCIERGE",
        businesses: [mockBusiness],
      });
      mockPrisma.booking.findMany.mockResolvedValue([]);
      mockPrisma.customer.count.mockResolvedValue(0);
      mockPrisma.enquiry.findMany.mockResolvedValue([]);
      mockPrisma.subscription.findFirst.mockResolvedValue({
        planId: "growth",
        status: "ACTIVE",
        currentPeriodEnd: futureEnd,
      });
      mockPrisma.conciergeOrder.findFirst.mockResolvedValue({
        id: "concierge_ord_1",
        businessId: "biz_dash_1",
        status: "PAYMENT_RECEIVED",
        assignedSpecialist: "Ameya Kshirsagar",
        onboardingStatus: "SPECIALIST_ASSIGNED",
        growthEnd: futureEnd,
      });
      mockPrisma.businessEntitlement.findMany.mockResolvedValue([
        { featureKey: FEATURE_KEYS.AI_ASSISTANT, value: "true", expiresAt: futureEnd },
        { featureKey: FEATURE_KEYS.PREVISIT_REMINDERS, value: "true", expiresAt: futureEnd },
        { featureKey: FEATURE_KEYS.CONCIERGE_ONBOARDING, value: "true", expiresAt: futureEnd },
      ]);

      const data = await getDashboardData();

      expect(data).not.toBeNull();
      expect(data?.subscription).toEqual({
        planId: "GROWTH",
        status: "ACTIVE",
        currentPeriodEnd: futureEnd,
      });
      expect(data?.conciergeOrder).toEqual(
        expect.objectContaining({
          id: "concierge_ord_1",
          assignedSpecialist: "Ameya Kshirsagar",
        })
      );
      expect(data?.entitlements).toEqual(
        expect.objectContaining({
          [FEATURE_KEYS.AI_ASSISTANT]: true,
          [FEATURE_KEYS.PREVISIT_REMINDERS]: true,
          [FEATURE_KEYS.CONCIERGE_ONBOARDING]: true,
        })
      );
    });
  });
});
