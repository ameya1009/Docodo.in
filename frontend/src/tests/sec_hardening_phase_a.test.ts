import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { NextRequest } from "next/server";

const {
  mockAuth,
  mockCookiesGet,
  mockCookiesSet,
  mockCookiesDelete,
  mockCheckRateLimitAsync,
  mockRazorpayOrdersCreate,
  mockRazorpaySubscriptionsCreate,
  mockSendTelegramAlert,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockCookiesGet: vi.fn(),
  mockCookiesSet: vi.fn(),
  mockCookiesDelete: vi.fn(),
  mockCheckRateLimitAsync: vi.fn(),
  mockRazorpayOrdersCreate: vi.fn(),
  mockRazorpaySubscriptionsCreate: vi.fn(),
  mockSendTelegramAlert: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(() =>
    Promise.resolve({
      get: mockCookiesGet,
      set: mockCookiesSet,
      delete: mockCookiesDelete,
    })
  ),
}));

vi.mock("@/lib/auth", () => ({
  auth: mockAuth,
}));

vi.mock("@/lib/rate-limit", async () => {
  const actual = await vi.importActual<typeof import("@/lib/rate-limit")>("@/lib/rate-limit");
  return {
    ...actual,
    checkRateLimitAsync: mockCheckRateLimitAsync,
  };
});

vi.mock("@/lib/razorpay", () => ({
  razorpay: {
    orders: {
      create: mockRazorpayOrdersCreate,
    },
    subscriptions: {
      create: mockRazorpaySubscriptionsCreate,
    },
  },
}));

vi.mock("@/lib/telegram", () => ({
  sendTelegramAlert: mockSendTelegramAlert,
}));

const TEST_FOUNDER_PASSWORD = "TestFounderPass@PhaseA";
const TEST_FOUNDER_SECRET = "test-founder-secret-phase-a-vitest";
process.env.FOUNDER_PASSWORD = TEST_FOUNDER_PASSWORD;
process.env.FOUNDER_SECRET = TEST_FOUNDER_SECRET;

import {
  FOUNDER_CONFIG,
  createFounderToken,
  verifyFounderToken,
  isFounderAuthenticated,
} from "@/lib/founder-auth";
import { POST as founderAuthPOST } from "@/app/api/founder/auth/route";
import { POST as createOrderPOST } from "@/app/api/create-order/route";
import { POST as createSubscriptionPOST } from "@/app/api/create-subscription/route";

describe("Phase A–C Security Hardening Verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    mockCookiesGet.mockReturnValue(undefined);
    mockAuth.mockResolvedValue(null);
    mockCheckRateLimitAsync.mockResolvedValue({
      allowed: true,
      remaining: 4,
      resetInMs: 60_000,
    });
    mockRazorpayOrdersCreate.mockResolvedValue({
      id: "order_test_123",
      amount: 99900,
      currency: "INR",
      receipt: "rcpt_test",
      notes: {},
    });
    mockRazorpaySubscriptionsCreate.mockResolvedValue({
      id: "sub_test_123",
      status: "created",
      short_url: null,
    });
    mockSendTelegramAlert.mockResolvedValue(undefined);
  });

  afterAll(() => {
    delete process.env.FOUNDER_PASSWORD;
    delete process.env.FOUNDER_SECRET;
    vi.useRealTimers();
  });

  describe("SEC-02: Founder token maxAge (24h)", () => {
    it("accepts a fresh founder token", () => {
      const token = createFounderToken(FOUNDER_CONFIG.email);
      expect(verifyFounderToken(token)).toBe(true);
    });

    it("accepts a founder token just under 24 hours old", () => {
      vi.useFakeTimers();
      const baseTime = new Date("2026-01-01T00:00:00.000Z").getTime();
      vi.setSystemTime(baseTime);

      const token = createFounderToken(FOUNDER_CONFIG.email);

      vi.setSystemTime(baseTime + 23 * 60 * 60 * 1000 + 59 * 60 * 1000);
      expect(verifyFounderToken(token)).toBe(true);
    });

    it("rejects a founder token older than 24 hours", () => {
      vi.useFakeTimers();
      const baseTime = new Date("2026-01-01T00:00:00.000Z").getTime();
      vi.setSystemTime(baseTime);

      const token = createFounderToken(FOUNDER_CONFIG.email);

      // Advance clock by 24 hours + 1 second
      vi.setSystemTime(baseTime + 24 * 60 * 60 * 1000 + 1_000);
      expect(verifyFounderToken(token)).toBe(false);
    });
  });

  describe("SEC-02: isFounderAuthenticated requires emailVerified for NextAuth fallback", () => {
    it("rejects NextAuth session matching founder email when emailVerified is missing", async () => {
      mockAuth.mockResolvedValue({
        user: { email: FOUNDER_CONFIG.email },
      });

      expect(await isFounderAuthenticated()).toBe(false);
    });

    it("rejects NextAuth session matching founder email when emailVerified is false or null", async () => {
      mockAuth.mockResolvedValue({
        user: { email: FOUNDER_CONFIG.email, emailVerified: false },
      });
      expect(await isFounderAuthenticated()).toBe(false);

      mockAuth.mockResolvedValue({
        user: { email: FOUNDER_CONFIG.email, emailVerified: null },
      });
      expect(await isFounderAuthenticated()).toBe(false);
    });

    it("accepts NextAuth session matching founder email when emailVerified is truthy", async () => {
      mockAuth.mockResolvedValue({
        user: { email: FOUNDER_CONFIG.email, emailVerified: new Date().toISOString() },
      });

      expect(await isFounderAuthenticated()).toBe(true);
    });
  });

  describe("SEC-03: Routes use distributed checkRateLimitAsync", () => {
    it("POST /api/founder/auth calls checkRateLimitAsync and returns 429 when rate-limited", async () => {
      mockCheckRateLimitAsync.mockResolvedValueOnce({
        allowed: false,
        remaining: 0,
        resetInMs: 30_000,
      });

      const req = new NextRequest("http://localhost:3000/api/founder/auth", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.10",
        },
        body: JSON.stringify({
          action: "login",
          email: FOUNDER_CONFIG.email,
          password: TEST_FOUNDER_PASSWORD,
        }),
      });

      const res = await founderAuthPOST(req);
      expect(mockCheckRateLimitAsync).toHaveBeenCalledWith(
        "founder_login_203.0.113.10",
        { maxTokens: 5, intervalMs: 15 * 60 * 1000 }
      );
      expect(res.status).toBe(429);
      expect(res.headers.get("Retry-After")).toBe("30");
    });

    it("POST /api/founder/auth sets founder cookie with 24-hour maxAge on valid login", async () => {
      const req = new NextRequest("http://localhost:3000/api/founder/auth", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.11",
        },
        body: JSON.stringify({
          action: "login",
          email: FOUNDER_CONFIG.email,
          password: TEST_FOUNDER_PASSWORD,
        }),
      });

      const res = await founderAuthPOST(req);
      expect(res.status).toBe(200);
      expect(mockCookiesSet).toHaveBeenCalledWith(
        FOUNDER_CONFIG.cookieName,
        expect.any(String),
        expect.objectContaining({
          httpOnly: true,
          sameSite: "lax",
          maxAge: 24 * 60 * 60,
        })
      );
    });

    it("POST /api/create-order calls checkRateLimitAsync and returns 429 when rate-limited", async () => {
      mockCheckRateLimitAsync.mockResolvedValueOnce({
        allowed: false,
        remaining: 0,
        resetInMs: 45_000,
      });

      const req = new NextRequest("http://localhost:3000/api/create-order", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.20",
        },
        body: JSON.stringify({
          planId: "starter",
        }),
      });

      const res = await createOrderPOST(req);
      expect(mockCheckRateLimitAsync).toHaveBeenCalledWith(
        "create_order_203.0.113.20",
        { maxTokens: 15, intervalMs: 60_000 }
      );
      expect(res.status).toBe(429);
      expect(res.headers.get("Retry-After")).toBe("45");
      expect(mockRazorpayOrdersCreate).not.toHaveBeenCalled();
    });

    it("POST /api/create-subscription calls checkRateLimitAsync and returns 429 when rate-limited", async () => {
      mockAuth.mockResolvedValueOnce({
        user: { id: "user_sub_1", email: "owner@example.com" },
      });
      mockCheckRateLimitAsync.mockResolvedValueOnce({
        allowed: false,
        remaining: 0,
        resetInMs: 60_000,
      });

      const req = new NextRequest("http://localhost:3000/api/create-subscription", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.30",
        },
        body: JSON.stringify({
          planId: "starter",
        }),
      });

      const res = await createSubscriptionPOST(req);
      expect(mockCheckRateLimitAsync).toHaveBeenCalledWith(
        "create_sub:user_sub_1:203.0.113.30",
        { maxTokens: 15, intervalMs: 15 * 60 * 1000 }
      );
      expect(res.status).toBe(429);
      expect(mockRazorpaySubscriptionsCreate).not.toHaveBeenCalled();
    });
  });

  describe("SEC-02: NextAuth Credentials authorize() rate limiting", () => {
    it("calls checkRateLimitAsync with normalized email and returns null when rate-limited", async () => {
      type CapturedNextAuthConfig = {
        providers?: Array<{
          authorize?: (credentials: Record<string, unknown>) => Promise<unknown>;
        }>;
      };
      const captured: { config: CapturedNextAuthConfig | null } = { config: null };
      const mockPrismaUserFindUnique = vi.fn();
      const mockDbUserFindUnique = vi.fn();

      vi.resetModules();
      vi.doUnmock("@/lib/auth");
      vi.doMock("next-auth", () => ({
        default: (config: CapturedNextAuthConfig) => {
          captured.config = config;
          return {
            handlers: {},
            auth: vi.fn(),
            signIn: vi.fn(),
            signOut: vi.fn(),
          };
        },
      }));
      vi.doMock("next-auth/providers/credentials", () => ({
        default: (opts: Record<string, unknown>) => opts,
      }));
      vi.doMock("@/lib/prisma", () => ({
        prisma: {
          user: { findUnique: mockPrismaUserFindUnique },
          business: { findFirst: vi.fn() },
        },
      }));
      vi.doMock("@/lib/supabase-db", () => ({
        db: {
          user: { findUnique: mockDbUserFindUnique },
          business: { findFirst: vi.fn() },
        },
      }));

      await import("@/lib/auth");

      const authorize = captured.config?.providers?.[0]?.authorize;
      expect(typeof authorize).toBe("function");

      mockCheckRateLimitAsync.mockResolvedValueOnce({
        allowed: false,
        remaining: 0,
        resetInMs: 60_000,
      });

      const result = await authorize!({
        email: "Owner@Example.COM",
        password: "any-password",
      });

      expect(result).toBeNull();
      expect(mockCheckRateLimitAsync).toHaveBeenCalledWith(
        "nextauth_login:owner@example.com",
        { maxTokens: 10, intervalMs: 15 * 60 * 1000 }
      );
      expect(mockPrismaUserFindUnique).not.toHaveBeenCalled();
      expect(mockDbUserFindUnique).not.toHaveBeenCalled();

      vi.doUnmock("next-auth");
      vi.doUnmock("next-auth/providers/credentials");
      vi.doUnmock("@/lib/prisma");
      vi.doUnmock("@/lib/supabase-db");
      vi.doMock("@/lib/auth", () => ({ auth: mockAuth }));
      vi.resetModules();
    });
  });
});
