import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import { NextRequest } from "next/server";

const {
  authMock,
  checkRateLimitAsyncMock,
  prismaMock,
  razorpayOrdersCreateMock,
  razorpaySubsCreateMock,
  sendTelegramAlertMock,
  generateContentMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  checkRateLimitAsyncMock: vi.fn().mockResolvedValue({
    allowed: true,
    remaining: 10,
    resetInMs: 60_000,
  }),
  prismaMock: {
    business: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
    knowledgeBase: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    clinicContract: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    partner: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    webhookEvent: {
      findUnique: vi.fn(),
      create: vi.fn(),
      upsert: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
    staff: {
      findFirst: vi.fn(),
    },
  },
  razorpayOrdersCreateMock: vi.fn(),
  razorpaySubsCreateMock: vi.fn(),
  sendTelegramAlertMock: vi.fn().mockResolvedValue(undefined),
  generateContentMock: vi.fn().mockResolvedValue({
    response: { text: () => "[]" },
  }),
}));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimitAsync: checkRateLimitAsyncMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

vi.mock("@/lib/razorpay", () => ({
  razorpay: {
    orders: { create: razorpayOrdersCreateMock },
    subscriptions: { create: razorpaySubsCreateMock },
  },
}));

vi.mock("@/lib/telegram", () => ({
  sendTelegramAlert: sendTelegramAlertMock,
}));

vi.mock("@google/generative-ai", () => ({
  GoogleGenerativeAI: class {
    getGenerativeModel() {
      return {
        generateContent: generateContentMock,
      };
    }
  },
}));

import { safeCallbackPath } from "@/lib/safe-redirect";
import { repurposeContent, simulateWhatsAppMessage } from "@/lib/actions/ai";
import { registerPartner } from "@/lib/actions/partner";
import { POST as createOrderPOST } from "@/app/api/create-order/route";
import { POST as createSubscriptionPOST } from "@/app/api/create-subscription/route";
import { POST as acceptContractPOST } from "@/app/api/contracts/accept/route";
import { GET as greetingsGET } from "@/app/api/cron/greetings/route";
import { WebhookQueueManager } from "@/lib/queue/webhook-queue";

const REPO_ROOT = path.resolve(__dirname, "../../..");

describe("Security Red-Team Audit Fixes", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
    checkRateLimitAsyncMock.mockResolvedValue({
      allowed: true,
      remaining: 10,
      resetInMs: 60_000,
    });
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe("1. ai.ts auth, tenant scoping & rate limiting", () => {
    it("rejects unauthenticated repurposeContent calls", async () => {
      authMock.mockResolvedValueOnce(null);
      const res = await repurposeContent("dental clinic tips");
      expect(res.error).toMatch(/unauthorized/i);
      expect(generateContentMock).not.toHaveBeenCalled();
    });

    it("rate-limits authenticated repurposeContent calls", async () => {
      authMock.mockResolvedValueOnce({ user: { id: "u1" } });
      checkRateLimitAsyncMock.mockResolvedValueOnce({
        allowed: false,
        remaining: 0,
        resetInMs: 30_000,
      });
      const res = await repurposeContent("skin clinic tips");
      expect(res.error).toMatch(/too many/i);
      expect(checkRateLimitAsyncMock).toHaveBeenCalledWith(
        "ai_repurpose:u1",
        expect.any(Object)
      );
      expect(generateContentMock).not.toHaveBeenCalled();
    });

    it("blocks simulateWhatsAppMessage for unpublished business owned by another user", async () => {
      authMock.mockResolvedValueOnce({ user: { id: "attacker" } });
      prismaMock.business.findUnique.mockResolvedValueOnce({
        id: "biz-1",
        ownerId: "victim",
        isPublished: false,
        services: [],
        workingHours: [],
      });
      const res = await simulateWhatsAppMessage("hi", [], "private-clinic");
      expect(res.error).toMatch(/unauthorized|not found/i);
      expect(generateContentMock).not.toHaveBeenCalled();
    });

    it("filters knowledgeBase entries to isActive: true and rate-limits simulateWhatsAppMessage", async () => {
      authMock.mockResolvedValueOnce(null);
      prismaMock.business.findUnique.mockResolvedValueOnce({
        id: "biz-pub",
        name: "Public Clinic",
        ownerId: "owner-1",
        isPublished: true,
        services: [],
        workingHours: [],
      });
      generateContentMock.mockResolvedValueOnce({
        response: { text: () => "Hello! How can I help?" },
      });

      const res = await simulateWhatsAppMessage("timings?", [], "public-clinic");
      expect(res.response).toBe("Hello! How can I help?");
      expect(checkRateLimitAsyncMock).toHaveBeenCalledWith(
        "ai_wa_sim:pub:biz-pub",
        expect.any(Object)
      );
      expect(prismaMock.knowledgeBase.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { businessId: "biz-pub", isActive: true },
        })
      );
    });
  });

  describe("2. auth.ts trigger === 'update' ignores forged client fields", () => {
    it("forces authoritative DB refresh on update trigger instead of trusting session payload", () => {
      const src = fs.readFileSync(
        path.join(REPO_ROOT, "frontend/src/lib/auth.ts"),
        "utf-8"
      );
      expect(src).not.toContain("token.businessId = session.businessId");
      expect(src).not.toContain("if (session.plan) token.plan = session.plan");
      expect(src).toContain('trigger === "update"');
    });
  });

  describe("3 & 7. create-order & create-subscription notes allowlist and contract binding", () => {
    it("drops injected notes.businessId and notes.acceptanceToken in create-order", async () => {
      process.env.RAZORPAY_KEY_ID = "rzp_test_123";
      authMock.mockResolvedValueOnce({
        user: { id: "u-owner", email: "doc@clinic.in", name: "Dr. Test" },
      });
      razorpayOrdersCreateMock.mockImplementationOnce(async (opts: any) => ({
        id: "order_test_1",
        amount: opts.amount,
        currency: opts.currency,
        receipt: opts.receipt,
        notes: opts.notes,
      }));

      const req = new NextRequest("https://docodo.in/api/create-order", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          planId: "starter",
          notes: {
            businessId: "victim-biz-id",
            acceptanceToken: "forged-token",
            contractId: "",
            injectedAdminFlag: "true",
          },
        }),
      });

      const res = await createOrderPOST(req);
      expect(res.status).toBe(200);
      const passedNotes = razorpayOrdersCreateMock.mock.calls[0][0].notes;
      expect(passedNotes.businessId).toBeUndefined();
      expect(passedNotes.acceptanceToken).toBeUndefined();
      expect(passedNotes.injectedAdminFlag).toBeUndefined();
    });

    it("rejects create-order with contractId when caller email/token do not match", async () => {
      process.env.RAZORPAY_KEY_ID = "rzp_test_123";
      authMock.mockResolvedValueOnce({
        user: { id: "attacker", email: "evil@attacker.com" },
      });
      prismaMock.clinicContract.findUnique.mockResolvedValueOnce({
        id: "ctr-1",
        setupFeeInr: 7999,
        status: "ACCEPTED",
        doctorEmail: "real@clinic.in",
        acceptanceToken: "tok_secret_123456",
      });

      const req = new NextRequest("https://docodo.in/api/create-order", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          planId: "concierge",
          contractId: "ctr-1",
          customerEmail: "",
        }),
      });

      const res = await createOrderPOST(req);
      expect(res.status).toBe(403);
      expect(razorpayOrdersCreateMock).not.toHaveBeenCalled();
    });

    it("derives acceptanceToken from DB contract in create-subscription", async () => {
      process.env.RAZORPAY_KEY_ID = "rzp_test_123";
      process.env.RAZORPAY_STARTER_PLAN_ID = "plan_starter_test";
      authMock.mockResolvedValueOnce({
        user: { id: "doc-1", email: "real@clinic.in", name: "Dr. Real" },
      });
      prismaMock.clinicContract.findUnique.mockResolvedValueOnce({
        id: "ctr-1",
        doctorEmail: "real@clinic.in",
        status: "ACCEPTED",
        acceptanceToken: "server_verified_token_999",
      });
      razorpaySubsCreateMock.mockResolvedValueOnce({
        id: "sub_1",
        status: "created",
        short_url: "https://rzp.io/i/test",
      });

      const req = new NextRequest("https://docodo.in/api/create-subscription", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          planId: "starter",
          contractId: "ctr-1",
          acceptanceToken: "client_spoofed_token",
          customerEmail: "real@clinic.in",
        }),
      });

      const res = await createSubscriptionPOST(req);
      expect(res.status).toBe(200);
      const passedNotes = razorpaySubsCreateMock.mock.calls[0][0].notes;
      expect(passedNotes.acceptanceToken).toBe("server_verified_token_999");
    });
  });

  describe("4. safeCallbackPath open-redirect defense", () => {
    it("allows safe single-slash relative paths", () => {
      expect(safeCallbackPath("/dashboard")).toBe("/dashboard");
      expect(safeCallbackPath("/checkout?plan=growth")).toBe("/checkout?plan=growth");
      expect(safeCallbackPath("/book/demo-clinic#slots")).toBe("/book/demo-clinic#slots");
    });

    it("rejects external, protocol-relative, backslash, and scheme URLs", () => {
      expect(safeCallbackPath("https://evil.com")).toBe("/dashboard");
      expect(safeCallbackPath("http://evil.com/dashboard")).toBe("/dashboard");
      expect(safeCallbackPath("//evil.com")).toBe("/dashboard");
      expect(safeCallbackPath("/\\evil.com")).toBe("/dashboard");
      expect(safeCallbackPath("javascript:alert(1)")).toBe("/dashboard");
      expect(safeCallbackPath("/foo:bar")).toBe("/dashboard");
      expect(safeCallbackPath("")).toBe("/dashboard");
      expect(safeCallbackPath(null)).toBe("/dashboard");
    });

    it("is wired into auth.config.ts, login, and signup pages", () => {
      for (const rel of [
        "frontend/src/lib/auth.config.ts",
        "frontend/src/app/auth/login/page.tsx",
        "frontend/src/app/auth/signup/page.tsx",
      ]) {
        const src = fs.readFileSync(path.join(REPO_ROOT, rel), "utf-8");
        expect(src).toContain("safeCallbackPath");
      }
    });
  });

  describe("5, 6, 12. Tenant staffId guards, phone normalization & onboarding rate limit", () => {
    it("verifies staffId ownership in booking.ts and dashboard.ts and normalizes phone in booking.ts", () => {
      const bookingSrc = fs.readFileSync(
        path.join(REPO_ROOT, "frontend/src/lib/actions/booking.ts"),
        "utf-8"
      );
      expect(bookingSrc).toContain('replace(/\\D/g, "")');
      expect(bookingSrc).toContain("tx.staff.findFirst");
      expect(bookingSrc).toContain("businessId: data.businessId");
      expect(bookingSrc).toContain("isActive: true");

      const dashboardSrc = fs.readFileSync(
        path.join(REPO_ROOT, "frontend/src/lib/actions/dashboard.ts"),
        "utf-8"
      );
      expect(dashboardSrc).toContain("prisma.staff.findFirst");
      expect(dashboardSrc).toContain("businessId: business.id");
      expect(dashboardSrc).toContain("isActive: true");
    });

    it("rate-limits before bcrypt.compare in onboarding.ts", () => {
      const onboardingSrc = fs.readFileSync(
        path.join(REPO_ROOT, "frontend/src/lib/actions/onboarding.ts"),
        "utf-8"
      );
      const rlIdx = onboardingSrc.indexOf("checkRateLimitAsync");
      const bcryptIdx = onboardingSrc.indexOf("bcrypt.compare");
      expect(rlIdx).toBeGreaterThan(-1);
      expect(bcryptIdx).toBeGreaterThan(rlIdx);
    });
  });

  describe("8. contracts/accept atomic updateMany & webhook-queue concurrent duplicate guard", () => {
    it("treats count === 0 from atomic updateMany as alreadyAccepted without duplicate Telegram alert", async () => {
      prismaMock.clinicContract.findUnique.mockResolvedValueOnce({
        id: "ctr-race",
        status: "SENT",
        clinicName: "Test Clinic",
        doctorName: "Dr. Race",
        doctorEmail: "race@clinic.in",
        doctorPhone: "9876543210",
        setupFeeInr: 7999,
        monthlyPlanId: "starter",
        monthlyFeeInr: 1499,
        acceptanceToken: "valid_token_12345",
      });
      prismaMock.clinicContract.updateMany.mockResolvedValueOnce({ count: 0 });

      const req = new NextRequest("https://docodo.in/api/contracts/accept", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: "valid_token_12345" }),
      });

      const res = await acceptContractPOST(req);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.alreadyAccepted).toBe(true);
      expect(prismaMock.clinicContract.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: "ctr-race",
            status: { notIn: ["ACCEPTED", "PAID", "PROVISIONED"] },
          },
        })
      );
      expect(sendTelegramAlertMock).not.toHaveBeenCalled();
    });

    it("returns DUPLICATE from WebhookQueueManager.enqueue when status is PENDING or PROCESSING", async () => {
      prismaMock.webhookEvent.findUnique.mockResolvedValueOnce({
        eventId: "evt_pending_1",
        status: "PENDING",
      });
      const res1 = await WebhookQueueManager.enqueue("evt_pending_1", "order.paid", "{}", {});
      expect(res1.status).toBe("DUPLICATE");

      prismaMock.webhookEvent.findUnique.mockResolvedValueOnce({
        eventId: "evt_proc_1",
        status: "PROCESSING",
      });
      const res2 = await WebhookQueueManager.enqueue("evt_proc_1", "order.paid", "{}", {});
      expect(res2.status).toBe("DUPLICATE");

      // Simulate concurrent insert winning the race (Prisma P2002 unique violation)
      prismaMock.webhookEvent.findUnique.mockResolvedValueOnce(null);
      prismaMock.webhookEvent.create.mockRejectedValueOnce({ code: "P2002" });
      const res3 = await WebhookQueueManager.enqueue("evt_race_create", "order.paid", "{}", {});
      expect(res3.status).toBe("DUPLICATE");

      // Simulate concurrent worker claiming a retryable FAILED row before us
      prismaMock.webhookEvent.findUnique.mockResolvedValueOnce({
        eventId: "evt_race_retry",
        status: "FAILED",
      });
      prismaMock.webhookEvent.updateMany.mockResolvedValueOnce({ count: 0 });
      const res4 = await WebhookQueueManager.enqueue("evt_race_retry", "order.paid", "{}", {});
      expect(res4.status).toBe("DUPLICATE");
      expect(prismaMock.webhookEvent.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            eventId: "evt_race_retry",
            status: { notIn: ["PROCESSED", "PENDING", "PROCESSING"] },
          },
          data: { status: "PENDING" },
        })
      );
    });
  });

  describe("9. cron/greetings timingSafeEqual auth", () => {
    it("uses crypto.timingSafeEqual and rejects invalid secrets", async () => {
      const src = fs.readFileSync(
        path.join(REPO_ROOT, "frontend/src/app/api/cron/greetings/route.ts"),
        "utf-8"
      );
      expect(src).toContain("crypto.timingSafeEqual");

      process.env.CRON_SECRET = "super-secret-cron-value";
      const req = new NextRequest("https://docodo.in/api/cron/greetings", {
        headers: { authorization: "Bearer wrong-secret-value" },
      });
      const res = await greetingsGET(req);
      expect(res.status).toBe(401);
    });
  });

  describe("10. FounderDashboardClient.tsx has no hardcoded verify secret", () => {
    it("does not contain literal docodo_wa_verify_secret", () => {
      const src = fs.readFileSync(
        path.join(REPO_ROOT, "frontend/src/app/founder/FounderDashboardClient.tsx"),
        "utf-8"
      );
      expect(src).not.toContain("docodo_wa_verify_secret");
      expect(src).toContain("<YOUR_WA_VERIFY_TOKEN>");
    });
  });

  describe("11. partner.ts crypto-random referral code & no duplicate-email PII leak", () => {
    it("generates an 8-hex-char crypto-random suffix on referralCode", async () => {
      prismaMock.partner.findUnique.mockResolvedValueOnce(null);
      prismaMock.partner.create.mockImplementationOnce(async ({ data }: any) => ({
        id: "p1",
        ...data,
      }));

      const res = await registerPartner({
        name: "Dr. Ameya",
        email: "new-partner@clinic.in",
        phone: "9876543210",
      });
      expect(res.success).toBe(true);
      expect(res.partner?.referralCode).toMatch(/^DRAM-[0-9A-F]{8}$/);
    });

    it("does not leak existing partner details on duplicate email registration", async () => {
      prismaMock.partner.findUnique.mockResolvedValueOnce({
        id: "secret-partner-id",
        name: "Private Partner",
        referralCode: "PRIV-1234ABCD",
        commissionRate: 25.0,
      });

      const res = await registerPartner({
        name: "Probe",
        email: "existing@clinic.in",
        phone: "9876543210",
      });
      expect(res.success).toBe(false);
      expect(res.message).toBe("An account with this email is already registered.");
      expect((res as any).partner).toBeUndefined();
    });
  });

  describe("13 & 14. Hackathon CI secret-scan & sales visit-log CSV", () => {
    it("includes a least-privilege diff-only gitleaks workflow", () => {
      const yml = fs.readFileSync(
        path.join(REPO_ROOT, ".github/workflows/secret-scan.yml"),
        "utf-8"
      );
      expect(yml).toContain("contents: read");
      expect(yml).toContain("gitleaks/gitleaks-action@v2");
    });

    it("includes a clean clinic visit-log CSV with zero fake visits", () => {
      const csv = fs.readFileSync(
        path.join(REPO_ROOT, "company/sales/visit-log.csv"),
        "utf-8"
      );
      const lines = csv.trim().split(/\r?\n/);
      expect(lines[0]).toBe(
        "clinic_name,area,phone,visit_date,problem_described,demo_seen,trial_started,booking_received,paid,notes"
      );
      expect(lines.length).toBeGreaterThan(10);
      // Every data row must have empty status columns (no fake visits)
      for (const row of lines.slice(1)) {
        const cols = row.split(",");
        expect(cols.length).toBe(10);
        expect(cols[0]).toBe("");
        expect(cols[4]).toBe("");
        expect(cols[8]).toBe("");
      }
    });
  });
});
