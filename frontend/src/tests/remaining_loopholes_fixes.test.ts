import crypto from "crypto";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { clearRateLimits } from "@/lib/rate-limit";

const {
  mockAuth,
  mockCookiesSet,
  mockCookiesDelete,
  mockVerifyFounderCredentials,
  mockCreateFounderToken,
  mockIsFounderAuthenticated,
  mockPrismaWebhookFindUnique,
  mockPrismaWebhookUpsert,
  mockPrismaWebhookUpdate,
  mockPrismaBookingFindUnique,
  mockPrismaClinicContractFindUnique,
  mockRazorpayOrdersCreate,
  mockSupabaseFrom,
  mockInsertPayload,
  mockUpdatePayload,
  mockEqCalls,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockCookiesSet: vi.fn(),
  mockCookiesDelete: vi.fn(),
  mockVerifyFounderCredentials: vi.fn(),
  mockCreateFounderToken: vi.fn(),
  mockIsFounderAuthenticated: vi.fn(),
  mockPrismaWebhookFindUnique: vi.fn(),
  mockPrismaWebhookUpsert: vi.fn(),
  mockPrismaWebhookUpdate: vi.fn(),
  mockPrismaBookingFindUnique: vi.fn(),
  mockPrismaClinicContractFindUnique: vi.fn(),
  mockRazorpayOrdersCreate: vi.fn(),
  mockSupabaseFrom: vi.fn(),
  mockInsertPayload: vi.fn(),
  mockUpdatePayload: vi.fn(),
  mockEqCalls: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: mockAuth,
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    set: mockCookiesSet,
    delete: mockCookiesDelete,
  })),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/founder-auth", () => ({
  FOUNDER_CONFIG: {
    email: "founder@docodo.in",
    cookieName: "docodo_founder_session",
  },
  verifyFounderCredentials: mockVerifyFounderCredentials,
  createFounderToken: mockCreateFounderToken,
  isFounderAuthenticated: mockIsFounderAuthenticated,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    booking: {
      findUnique: mockPrismaBookingFindUnique,
      update: vi.fn(),
      findFirst: vi.fn(),
    },
    webhookEvent: {
      findUnique: mockPrismaWebhookFindUnique,
      create: vi.fn().mockResolvedValue({ id: "wh_1" }),
      upsert: mockPrismaWebhookUpsert,
      update: mockPrismaWebhookUpdate,
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    clinicContract: {
      findUnique: mockPrismaClinicContractFindUnique,
      updateMany: vi.fn(),
    },
    subscription: {
      updateMany: vi.fn(),
    },
  },
}));

vi.mock("@/lib/razorpay", () => ({
  razorpay: {
    orders: {
      create: mockRazorpayOrdersCreate,
    },
  },
}));

vi.mock("@supabase/supabase-js", () => {
  const buildChain = (existingRow: any = null) => {
    const chain: any = {
      select: vi.fn(() => chain),
      eq: vi.fn((col: string, val: any) => {
        mockEqCalls(col, val);
        return chain;
      }),
      limit: vi.fn(() => chain),
      maybeSingle: vi.fn(async () => ({ data: existingRow })),
      single: vi.fn(async () => ({ data: existingRow || { id: "ent_mock_1" } })),
      insert: vi.fn((payload: any) => {
        mockInsertPayload(payload);
        return chain;
      }),
      update: vi.fn((payload: any) => {
        mockUpdatePayload(payload);
        return chain;
      }),
    };
    return chain;
  };

  return {
    createClient: vi.fn(() => ({
      from: (table: string) => {
        mockSupabaseFrom(table);
        const existingRow = mockSupabaseFrom.mock.results.at(-1)?.value ?? null;
        return buildChain(existingRow);
      },
    })),
  };
});

import { createCheckoutOrder, verifyPayment } from "@/lib/actions/checkout";
import { POST as founderAuthPost } from "@/app/api/founder/auth/route";
import { POST as createOrderPost } from "@/app/api/create-order/route";
import { db } from "@/lib/supabase-db";
import { WebhookQueueManager } from "@/lib/queue/webhook-queue";

describe("Remaining Loopholes & Bug Fixes", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    clearRateLimits();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  describe("1. checkout.ts server action security", () => {
    it("rejects unauthenticated callers in createCheckoutOrder", async () => {
      mockAuth.mockResolvedValue(null);
      await expect(createCheckoutOrder("booking_123")).rejects.toThrow("Unauthorized");
    });

    it("rejects bookingId orders per RBI_PA_DIRECT_SETTLEMENT_MANDATE even when authenticated", async () => {
      mockAuth.mockResolvedValue({ user: { id: "user_1", role: "OWNER" } });
      await expect(createCheckoutOrder("booking_123")).rejects.toThrow(
        /RBI_PA_DIRECT_SETTLEMENT_MANDATE/
      );
    });

    it("rejects unauthenticated callers in verifyPayment", async () => {
      mockAuth.mockResolvedValue(null);
      await expect(
        verifyPayment("booking_123", "pay_1", "order_1", "sig_1")
      ).rejects.toThrow("Unauthorized");
    });

    it("rejects verifyPayment when authenticated user does not own the booking business", async () => {
      mockAuth.mockResolvedValue({ user: { id: "attacker_user", role: "OWNER" } });
      process.env.RAZORPAY_KEY_SECRET = "test_secret_123";
      const sig = crypto
        .createHmac("sha256", "test_secret_123")
        .update("order_1|pay_1")
        .digest("hex");

      mockPrismaBookingFindUnique.mockResolvedValue({
        id: "booking_123",
        price: 500,
        razorpayOrderId: "order_1",
        business: { ownerId: "victim_owner" },
      });

      await expect(
        verifyPayment("booking_123", "pay_1", "order_1", sig)
      ).rejects.toThrow("Forbidden");
    });

    it("rejects verifyPayment when razorpayOrderId does not match booking.razorpayOrderId", async () => {
      mockAuth.mockResolvedValue({ user: { id: "owner_1", role: "OWNER" } });
      process.env.RAZORPAY_KEY_SECRET = "test_secret_123";
      const sig = crypto
        .createHmac("sha256", "test_secret_123")
        .update("order_other|pay_1")
        .digest("hex");

      mockPrismaBookingFindUnique.mockResolvedValue({
        id: "booking_123",
        price: 500,
        razorpayOrderId: "order_expected",
        business: { ownerId: "owner_1" },
      });

      await expect(
        verifyPayment("booking_123", "pay_1", "order_other", sig)
      ).rejects.toThrow(/order mismatch/);
    });
  });

  describe("2. founder/auth/route.ts rate limiting", () => {
    it("returns 429 after 5 failed login attempts from the same IP", async () => {
      mockVerifyFounderCredentials.mockReturnValue(false);

      for (let i = 0; i < 5; i++) {
        const req = new NextRequest("http://localhost/api/founder/auth", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-forwarded-for": "203.0.113.42",
          },
          body: JSON.stringify({
            action: "login",
            email: "founder@docodo.in",
            password: "wrong-password",
          }),
        });
        const res = await founderAuthPost(req);
        expect(res.status).toBe(401);
      }

      // 6th attempt must be rate-limited
      const blockedReq = new NextRequest("http://localhost/api/founder/auth", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.42",
        },
        body: JSON.stringify({
          action: "login",
          email: "founder@docodo.in",
          password: "wrong-password",
        }),
      });
      const blockedRes = await founderAuthPost(blockedReq);
      expect(blockedRes.status).toBe(429);
    });
  });

  describe("3. create-order/route.ts hardening", () => {
    it("ignores arbitrary body.userId and uses only session.user.id", async () => {
      process.env.RAZORPAY_KEY_ID = "rzp_live_test123";
      mockAuth.mockResolvedValue(null);
      mockRazorpayOrdersCreate.mockResolvedValue({
        id: "order_123",
        amount: 99900,
        currency: "INR",
        receipt: "rcpt_1",
        notes: { userId: "" },
      });

      const req = new NextRequest("http://localhost/api/create-order", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "198.51.100.10",
        },
        body: JSON.stringify({
          planId: "starter",
          userId: "spoofed_admin_user_id",
        }),
      });

      const res = await createOrderPost(req);
      expect(res.status).toBe(200);
      expect(mockRazorpayOrdersCreate).toHaveBeenCalledTimes(1);
      const passedNotes = mockRazorpayOrdersCreate.mock.calls[0][0].notes;
      expect(passedNotes.userId).toBe("");
    });

    it("fails closed in production when RAZORPAY_KEY_ID is unset", async () => {
      (process.env as any).NODE_ENV = "production";
      delete process.env.RAZORPAY_KEY_ID;
      delete process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

      const req = new NextRequest("http://localhost/api/create-order", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "198.51.100.11",
        },
        body: JSON.stringify({ planId: "starter" }),
      });

      const res = await createOrderPost(req);
      expect(res.status).toBe(500);
    });
  });

  describe("4. supabase-db.ts businessEntitlement", () => {
    it("filters by both businessId and featureKey in upsert and omits createdAt/updatedAt", async () => {
      // Simulate no existing row -> create path
      mockSupabaseFrom.mockReturnValue(null);

      await db.businessEntitlement.upsert({
        where: {
          businessId_featureKey: {
            businessId: "biz_1",
            featureKey: "MULTI_STAFF",
          },
        },
        update: { value: "true" },
        create: {
          businessId: "biz_1",
          featureKey: "MULTI_STAFF",
          value: "true",
          source: "PLAN",
        },
      });

      expect(mockEqCalls).toHaveBeenCalledWith("businessId", "biz_1");
      expect(mockEqCalls).toHaveBeenCalledWith("featureKey", "MULTI_STAFF");
      expect(mockInsertPayload).toHaveBeenCalledTimes(1);
      const inserted = mockInsertPayload.mock.calls[0][0];
      expect(inserted).not.toHaveProperty("createdAt");
      expect(inserted).not.toHaveProperty("updatedAt");
      expect(inserted.featureKey).toBe("MULTI_STAFF");

      // Simulate existing row -> update path
      vi.clearAllMocks();
      mockSupabaseFrom.mockReturnValue({ id: "ent_existing_1", businessId: "biz_1", featureKey: "MULTI_STAFF" });

      await db.businessEntitlement.upsert({
        where: { businessId: "biz_1", featureKey: "MULTI_STAFF" },
        update: { value: "false" },
        create: { businessId: "biz_1", featureKey: "MULTI_STAFF", value: "false" },
      });

      expect(mockEqCalls).toHaveBeenCalledWith("businessId", "biz_1");
      expect(mockEqCalls).toHaveBeenCalledWith("featureKey", "MULTI_STAFF");
      expect(mockUpdatePayload).toHaveBeenCalledTimes(1);
      const updated = mockUpdatePayload.mock.calls[0][0];
      expect(updated).not.toHaveProperty("createdAt");
      expect(updated).not.toHaveProperty("updatedAt");
    });
  });

  describe("5. webhook-queue.ts QStash fallback", () => {
    it("falls back to processWorkerJob when QStash fetch fails or returns non-OK", async () => {
      process.env.QSTASH_URL = "https://qstash.upstash.io";
      process.env.QSTASH_TOKEN = "qstash_test_token";

      mockPrismaWebhookFindUnique.mockResolvedValue(null);
      mockPrismaWebhookUpsert.mockResolvedValue({ id: "wh_1" });
      mockPrismaWebhookUpdate.mockResolvedValue({ id: "wh_1", status: "PROCESSED" });

      const processSpy = vi.spyOn(WebhookQueueManager, "processWorkerJob");
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => new Response("Service Unavailable", { status: 503 }))
      );

      const res = await WebhookQueueManager.enqueue(
        "evt_qstash_fail_1",
        "unknown.noop",
        JSON.stringify({ event: "unknown.noop" }),
        { event: "unknown.noop" }
      );

      expect(res).toEqual({ status: "QUEUED", eventId: "evt_qstash_fail_1" });
      expect(processSpy).toHaveBeenCalledTimes(1);
      expect(processSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          eventId: "evt_qstash_fail_1",
          eventType: "unknown.noop",
        })
      );
      expect(mockPrismaWebhookUpdate).toHaveBeenCalledWith({
        where: { eventId: "evt_qstash_fail_1" },
        data: { status: "PROCESSED" },
      });
    });
  });
});
