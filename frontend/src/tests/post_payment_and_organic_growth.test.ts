import { describe, it, expect, vi, beforeEach } from "vitest";

const {
  mockWebhookEventUpdate,
  mockSubscriptionUpdateMany,
  mockBusinessFindUnique,
  mockBusinessFindMany,
  mockBusinessFindFirst,
  mockUserFindUnique,
  mockWorkingHoursCreate,
  mockServiceCreate,
  mockSendTelegramAlert,
  mockResendSend,
} = vi.hoisted(() => ({
  mockWebhookEventUpdate: vi.fn().mockResolvedValue({}),
  mockSubscriptionUpdateMany: vi.fn().mockResolvedValue({ count: 1 }),
  mockBusinessFindUnique: vi.fn(),
  mockBusinessFindMany: vi.fn().mockResolvedValue([]),
  mockBusinessFindFirst: vi.fn(),
  mockUserFindUnique: vi.fn().mockResolvedValue({ id: "user_1" }),
  mockWorkingHoursCreate: vi.fn().mockResolvedValue({}),
  mockServiceCreate: vi.fn().mockResolvedValue({}),
  mockSendTelegramAlert: vi.fn().mockResolvedValue({ success: true }),
  mockResendSend: vi.fn().mockResolvedValue({ data: { id: "email_123" }, error: null }),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    webhookEvent: {
      findUnique: vi.fn().mockResolvedValue(null),
      upsert: vi.fn().mockResolvedValue({}),
      update: mockWebhookEventUpdate,
    },
    subscription: {
      updateMany: mockSubscriptionUpdateMany,
    },
    booking: {
      findFirst: vi.fn().mockResolvedValue(null),
    },
    business: {
      findUnique: mockBusinessFindUnique,
      findMany: mockBusinessFindMany,
      findFirst: mockBusinessFindFirst,
    },
    user: {
      findUnique: mockUserFindUnique,
      create: vi.fn().mockResolvedValue({ id: "user_1" }),
      update: vi.fn().mockResolvedValue({}),
    },
    workingHours: {
      create: mockWorkingHoursCreate,
    },
    service: {
      create: mockServiceCreate,
    },
    clinicContract: {
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
  },
}));

vi.mock("@/lib/telegram", () => ({
  sendTelegramAlert: mockSendTelegramAlert,
}));

vi.mock("@/lib/services/provisioning-service", () => ({
  provisionStarter: vi.fn().mockResolvedValue({}),
  provisionGrowth: vi.fn().mockResolvedValue({}),
  provisionConcierge: vi.fn().mockResolvedValue({}),
}));

vi.mock("resend", () => ({
  Resend: vi.fn().mockImplementation(function () {
    return {
      emails: {
        send: mockResendSend,
      },
    };
  }),
}));

import {
  SAAS_SAC_CODE,
  createSaasReceiptData,
  renderSaasReceiptHtml,
} from "@/lib/billing/saas-receipt";
import { WebhookQueueManager } from "@/lib/queue/webhook-queue";
import { calculateClinicRevenueLeak } from "@/lib/tools/roi-calculator";
import sitemap from "@/app/sitemap";
import { SUBSCRIPTION_STATES } from "@/lib/plans-config";

describe("Post-Payment Standards, Fulfillment & Organic Growth Engine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.RESEND_API_KEY = "re_test_key";
  });

  describe("1. B2B SaaS Receipt & HTML Escaping (saas-receipt.ts)", () => {
    it("escapes HTML in dynamic fields and includes Order ID, Payment ID, and SAC 998314", () => {
      const receipt = createSaasReceiptData({
        invoiceNumber: "DOC-RCPT-202612-1001",
        planName: '<script>alert("xss")</script>Growth',
        billingPeriod: "Monthly",
        amountInr: 2499,
        razorpayOrderId: "order_test_12345",
        razorpayPaymentId: "pay_test_67890",
        businessName: "Aarav & <Dental> Clinic",
        customerName: 'Dr. "Aarav" <Sharma>',
        customerEmail: "dr@clinic.in",
      });

      expect(receipt.sacCode).toBe(SAAS_SAC_CODE);
      expect(receipt.sacCode).toBe("998314");

      const html = renderSaasReceiptHtml(receipt);
      expect(html).not.toContain("<script>");
      expect(html).toContain("&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;Growth");
      expect(html).toContain("Aarav &amp; &lt;Dental&gt; Clinic");
      expect(html).toContain("DOC-RCPT-202612-1001");
      expect(html).toContain("order_test_12345");
      expect(html).toContain("pay_test_67890");
      expect(html).toContain("998314");
      expect(html).toContain("2499.00");
    });
  });

  describe("2. WebhookQueueManager Failure & Fulfillment Handling", () => {
    it("handles payment.failed by marking subscription PAYMENT_FAILED and sending PAYMENT_FAILED Telegram alert", async () => {
      await WebhookQueueManager.processWorkerJob({
        eventId: "evt_fail_1",
        eventType: "payment.failed",
        rawBody: "{}",
        attempts: 1,
        payload: {
          payload: {
            payment: {
              entity: {
                id: "pay_failed_001",
                order_id: "order_sub_001",
                error_code: "BAD_REQUEST_ERROR",
                error_description: "Insufficient funds in UPI account",
                email: "owner@clinic.in",
                contact: "+919876543210",
                notes: {
                  businessName: "Pune Care Clinic",
                  customerName: "Dr. Kulkarni",
                },
              },
            },
          },
        },
      });

      expect(mockSubscriptionUpdateMany).toHaveBeenCalledWith({
        where: { providerSubscriptionId: "order_sub_001" },
        data: { status: SUBSCRIPTION_STATES.PAYMENT_FAILED },
      });

      expect(mockSendTelegramAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: "PAYMENT_FAILED",
          clinicName: "Pune Care Clinic",
          detectedProblem: "Insufficient funds in UPI account",
          metadata: expect.objectContaining({
            OrderId: "order_sub_001",
            PaymentId: "pay_failed_001",
          }),
        })
      );

      expect(mockWebhookEventUpdate).toHaveBeenCalledWith({
        where: { eventId: "evt_fail_1" },
        data: { status: "PROCESSED" },
      });
    });

    it("falls back to notes.businessId on payment.failed when providerSubscriptionId matches 0 rows", async () => {
      mockSubscriptionUpdateMany
        .mockResolvedValueOnce({ count: 0 })
        .mockResolvedValueOnce({ count: 1 });

      await WebhookQueueManager.processWorkerJob({
        eventId: "evt_fail_fallback",
        eventType: "payment.failed",
        rawBody: "{}",
        attempts: 1,
        payload: {
          payload: {
            payment: {
              entity: {
                id: "pay_failed_002",
                order_id: "order_unmatched_002",
                notes: {
                  businessId: "biz_fallback_99",
                  businessName: "Fallback Dental",
                },
              },
            },
          },
        },
      });

      expect(mockSubscriptionUpdateMany).toHaveBeenNthCalledWith(1, {
        where: { providerSubscriptionId: "order_unmatched_002" },
        data: { status: SUBSCRIPTION_STATES.PAYMENT_FAILED },
      });
      expect(mockSubscriptionUpdateMany).toHaveBeenNthCalledWith(2, {
        where: { businessId: "biz_fallback_99" },
        data: { status: SUBSCRIPTION_STATES.PAYMENT_FAILED },
      });
    });

    it("handles subscription.halted by marking subscription PAST_DUE and sending PAYMENT_FAILED Telegram alert", async () => {
      await WebhookQueueManager.processWorkerJob({
        eventId: "evt_halt_1",
        eventType: "subscription.halted",
        rawBody: "{}",
        attempts: 1,
        payload: {
          payload: {
            subscription: {
              entity: {
                id: "sub_halted_999",
                notes: {
                  businessName: "Smile Hub Bengaluru",
                  planId: "growth",
                  customerEmail: "smile@clinic.in",
                },
              },
            },
          },
        },
      });

      expect(mockSubscriptionUpdateMany).toHaveBeenCalledWith({
        where: { providerSubscriptionId: "sub_halted_999" },
        data: { status: SUBSCRIPTION_STATES.PAST_DUE },
      });

      expect(mockSendTelegramAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: "PAYMENT_FAILED",
          clinicName: "Smile Hub Bengaluru",
        })
      );
    });

    it("dispatches itemized B2B SaaS receipt with SAC 998314 on payment.captured", async () => {
      mockBusinessFindUnique.mockResolvedValue({
        id: "biz_1",
        name: "Kothrud Dental",
        slug: "kothrud-dental",
        phone: "919876543210",
        email: "kothrud@clinic.in",
        workingHours: [{ id: "wh1" }],
        services: [{ id: "svc1" }],
      });

      await WebhookQueueManager.processWorkerJob({
        eventId: "evt_cap_1",
        eventType: "payment.captured",
        rawBody: "{}",
        attempts: 1,
        payload: {
          payload: {
            payment: {
              entity: {
                id: "pay_ok_111",
                order_id: "order_ok_222",
                amount: 249900,
                email: "kothrud@clinic.in",
              },
            },
            order: {
              entity: {
                id: "order_ok_222",
                notes: {
                  planId: "growth",
                  businessId: "biz_1",
                  customerEmail: "kothrud@clinic.in",
                  customerName: "Dr. Joshi",
                },
              },
            },
          },
        },
      });

      expect(mockResendSend).toHaveBeenCalledTimes(1);
      const emailArg = mockResendSend.mock.calls[0][0];
      expect(emailArg.html).toContain("998314");
      expect(emailArg.html).toContain("order_ok_222");
      expect(emailArg.html).toContain("pay_ok_111");
      expect(emailArg.html).toContain("Growth");
    });
  });

  describe("3. Clinic Revenue Leak ROI Calculator (roi-calculator.ts)", () => {
    it("computes accurate monthly and annual revenue loss and ROI multiple", () => {
      const res = calculateClinicRevenueLeak({
        dailyAppointments: 20,
        averageConsultationFeeInr: 500,
        missedCallsPerDay: 4,
        noShowRatePercent: 10,
        workingDaysPerMonth: 26,
        docodoMonthlyCostInr: 999,
      });

      // Missed call loss: 4 * 500 * 26 = 52,000
      // No-show loss: 20 * 0.10 * 500 * 26 = 26,000
      // Total monthly: 78,000; Annual: 936,000
      expect(res.monthlyMissedCallLossInr).toBe(52000);
      expect(res.monthlyNoShowLossInr).toBe(26000);
      expect(res.totalMonthlyRevenueLeakInr).toBe(78000);
      expect(res.totalAnnualRevenueLeakInr).toBe(936000);
      expect(res.estimatedRecoverableMonthlyInr).toBe(50700);
      expect(res.netMonthlyGainInr).toBe(49701);
      expect(res.roiMultiple).toBeGreaterThan(50);
    });

    it("clamps negative inputs and out-of-range percentages safely", () => {
      const res = calculateClinicRevenueLeak({
        dailyAppointments: -10,
        averageConsultationFeeInr: 500,
        missedCallsPerDay: -3,
        noShowRatePercent: 150,
      });

      expect(res.monthlyMissedCallLossInr).toBe(0);
      expect(res.monthlyNoShowLossInr).toBe(0);
      expect(res.totalMonthlyRevenueLeakInr).toBe(0);
      expect(res.totalAnnualRevenueLeakInr).toBe(0);
    });
  });

  describe("4. Organic Acquisition Sitemap Coverage (sitemap.ts)", () => {
    it("includes /clinics, /tools/roi-calculator, and top 12 Indian city SEO pages", async () => {
      const entries = await sitemap();
      const urls = entries.map((e) => e.url);

      expect(urls.some((u) => u.endsWith("/clinics"))).toBe(true);
      expect(urls.some((u) => u.endsWith("/tools/roi-calculator"))).toBe(true);

      const cityUrls = urls.filter((u) => u.includes("/clinics/"));
      expect(cityUrls.length).toBeGreaterThanOrEqual(12);
      expect(urls.some((u) => u.endsWith("/clinics/maharashtra/pune"))).toBe(true);
      expect(urls.some((u) => u.endsWith("/clinics/karnataka/bengaluru"))).toBe(true);
      expect(urls.some((u) => u.endsWith("/clinics/delhi/new-delhi"))).toBe(true);
      expect(urls.some((u) => u.endsWith("/clinics/tamil-nadu/chennai"))).toBe(true);
      expect(urls.some((u) => u.endsWith("/clinics/telangana/hyderabad"))).toBe(true);
      expect(urls.some((u) => u.endsWith("/clinics/gujarat/ahmedabad"))).toBe(true);
    });
  });
});
