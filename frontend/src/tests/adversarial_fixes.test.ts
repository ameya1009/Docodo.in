import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  PLAN_IDS,
  PLANS_CONFIG,
  PILOT_BOOKING_LIMIT,
  PILOT_TRIAL_DAYS,
  WHATSAPP_MONTHLY_LIMIT,
} from "../lib/plans-config";
import { calculateBillingPeriod } from "../lib/services/entitlement-service";
import { checkRateLimitAsync, clearRateLimits } from "../lib/rate-limit";

describe("16-Phase Adversarial Review Fixes", () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  beforeEach(() => {
    clearRateLimits();
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  describe("A. Pilot Conversion Trap & WhatsApp Margin Caps", () => {
    it("enforces WHATSAPP_MONTHLY_LIMIT per tier (50 / 300 / 1500)", () => {
      expect(WHATSAPP_MONTHLY_LIMIT.PILOT).toBe(50);
      expect(WHATSAPP_MONTHLY_LIMIT.STARTER).toBe(300);
      expect(WHATSAPP_MONTHLY_LIMIT.GROWTH).toBe(1500);
    });

    it("configures Pilot as a 14-day free trial with 50 booking limit", () => {
      expect(PILOT_TRIAL_DAYS).toBe(14);
      expect(PILOT_BOOKING_LIMIT).toBe(50);

      const pilot = PLANS_CONFIG[PLAN_IDS.PILOT];
      expect(pilot.billingInterval).toBe("TRIAL");
      expect(pilot.displayPeriod).toBe("14-day free trial");
      expect(pilot.displayPeriod.toLowerCase()).not.toContain("forever");
    });

    it("calculateBillingPeriod returns a 14-day trial window for Pilot and 30-day window for paid plans", () => {
      const baseDate = new Date("2026-10-01T00:00:00.000Z");

      const pilotPeriod = calculateBillingPeriod(baseDate, PLAN_IDS.PILOT);
      const pilotDays =
        (pilotPeriod.periodEnd.getTime() - pilotPeriod.periodStart.getTime()) /
        (1000 * 60 * 60 * 24);
      expect(pilotPeriod.periodStart.toISOString()).toBe("2026-10-01T00:00:00.000Z");
      expect(pilotDays).toBe(14);

      const starterPeriod = calculateBillingPeriod(baseDate, PLAN_IDS.STARTER);
      const starterDays =
        (starterPeriod.periodEnd.getTime() - starterPeriod.periodStart.getTime()) /
        (1000 * 60 * 60 * 24);
      expect(starterDays).toBe(30);
    });
  });

  describe("B. Distributed Rate Limiting (Upstash Redis REST + In-Memory Fallback)", () => {
    it("falls back to synchronous in-memory checkRateLimit when Upstash env vars are unset", async () => {
      const key = "test_fallback_ip";
      const opts = { intervalMs: 60_000, maxTokens: 2 };

      const r1 = await checkRateLimitAsync(key, opts);
      expect(r1.allowed).toBe(true);
      expect(r1.remaining).toBe(1);

      const r2 = await checkRateLimitAsync(key, opts);
      expect(r2.allowed).toBe(true);
      expect(r2.remaining).toBe(0);

      const r3 = await checkRateLimitAsync(key, opts);
      expect(r3.allowed).toBe(false);
      expect(r3.remaining).toBe(0);
    });

    it("uses Upstash Redis REST /pipeline when UPSTASH_REDIS_REST_URL and TOKEN are configured", async () => {
      process.env.UPSTASH_REDIS_REST_URL = "https://mock-upstash.upstash.io";
      process.env.UPSTASH_REDIS_REST_TOKEN = "mock_upstash_token_123";

      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(
          new Response(JSON.stringify([{ result: 1 }, { result: -1 }]), { status: 200 })
        )
        .mockResolvedValueOnce(new Response(JSON.stringify({ result: 1 }), { status: 200 }))
        .mockResolvedValueOnce(
          new Response(JSON.stringify([{ result: 4 }, { result: 45_000 }]), { status: 200 })
        );

      global.fetch = fetchMock as unknown as typeof fetch;

      const allowedRes = await checkRateLimitAsync("clinic_api_1", {
        intervalMs: 60_000,
        maxTokens: 3,
      });

      expect(allowedRes.allowed).toBe(true);
      expect(allowedRes.remaining).toBe(2);
      expect(allowedRes.resetInMs).toBe(60_000);
      expect(fetchMock).toHaveBeenCalledWith(
        "https://mock-upstash.upstash.io/pipeline",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            Authorization: "Bearer mock_upstash_token_123",
          }),
        })
      );

      const blockedRes = await checkRateLimitAsync("clinic_api_1", {
        intervalMs: 60_000,
        maxTokens: 3,
      });

      expect(blockedRes.allowed).toBe(false);
      expect(blockedRes.remaining).toBe(0);
      expect(blockedRes.resetInMs).toBe(45_000);
    });

    it("falls back to in-memory limiter if Upstash Redis REST fetch throws", async () => {
      process.env.UPSTASH_REDIS_REST_URL = "https://mock-upstash.upstash.io";
      process.env.UPSTASH_REDIS_REST_TOKEN = "mock_upstash_token_123";

      global.fetch = vi.fn().mockRejectedValue(new Error("Network timeout")) as unknown as typeof fetch;

      const res = await checkRateLimitAsync("resilient_key", {
        intervalMs: 60_000,
        maxTokens: 1,
      });
      expect(res.allowed).toBe(true);
      expect(res.remaining).toBe(0);

      const res2 = await checkRateLimitAsync("resilient_key", {
        intervalMs: 60_000,
        maxTokens: 1,
      });
      expect(res2.allowed).toBe(false);
    });

    it("falls back to in-memory limiter if Upstash Redis REST returns malformed or non-numeric result", async () => {
      process.env.UPSTASH_REDIS_REST_URL = "https://mock-upstash.upstash.io";
      process.env.UPSTASH_REDIS_REST_TOKEN = "mock_upstash_token_123";

      global.fetch = vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify([{ result: "not-a-number" }, { result: 1000 }]), {
            status: 200,
          })
        ) as unknown as typeof fetch;

      const res = await checkRateLimitAsync("malformed_key", {
        intervalMs: 60_000,
        maxTokens: 1,
      });
      expect(res.allowed).toBe(true);
      expect(res.remaining).toBe(0);

      const res2 = await checkRateLimitAsync("malformed_key", {
        intervalMs: 60_000,
        maxTokens: 1,
      });
      expect(res2.allowed).toBe(false);
    });
  });
});
