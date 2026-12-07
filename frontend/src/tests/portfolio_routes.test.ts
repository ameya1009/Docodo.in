import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { renderToStaticMarkup } from "react-dom/server";

const mockOrderCreate = vi.fn();

vi.mock("@/lib/razorpay", () => ({
  razorpay: {
    orders: {
      create: (...args: unknown[]) => mockOrderCreate(...args),
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(() => Promise.resolve(null)),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    business: {
      findUnique: vi.fn(() => Promise.resolve(null)),
    },
    booking: {
      findMany: vi.fn(() => Promise.resolve([])),
    },
  },
}));

vi.mock("@/lib/supabase-db", () => ({
  db: {
    business: {
      findUnique: vi.fn(() => Promise.resolve(null)),
    },
  },
}));

vi.mock("@/app/book/[slug]/BookingPageClient", () => ({
  default: () => null,
}));

import { POST as createOrder } from "../app/api/create-order/route";
import BookingPage from "../app/book/[slug]/page";

describe("Portfolio Route & Fallback Coverage", () => {
  beforeEach(() => {
    mockOrderCreate.mockReset();
  });

  describe("POST /api/create-order SaaS Subscription Validation", () => {
    it("rejects subscription orders below 100 paise or with non-numeric amounts", async () => {
      const underMinReq = new NextRequest("https://docodo.in/api/create-order", {
        method: "POST",
        body: JSON.stringify({
          planId: "starter",
          amount: 99,
          currency: "INR",
        }),
      });

      const underMinRes = await createOrder(underMinReq);
      expect(underMinRes.status).toBe(400);
      const underMinData = await underMinRes.json();
      expect(underMinData.error).toContain("Minimum amount is 100 paise");
      expect(mockOrderCreate).not.toHaveBeenCalled();

      const nanReq = new NextRequest("https://docodo.in/api/create-order", {
        method: "POST",
        body: JSON.stringify({
          planId: "starter",
          amount: "not-a-number",
        }),
      });

      const nanRes = await createOrder(nanReq);
      expect(nanRes.status).toBe(400);
      expect(mockOrderCreate).not.toHaveBeenCalled();
    });

    it("creates a Razorpay SaaS order with normalized currency, rounded amount, and 40-char receipt", async () => {
      const longReceipt = "rcpt_docodo_subscription_very_long_identifier_123456";
      mockOrderCreate.mockResolvedValueOnce({
        id: "order_saas_001",
        amount: 99900,
        currency: "INR",
        receipt: longReceipt.slice(0, 40),
        notes: {
          planId: "growth",
          planName: "Growth Plan",
          customerEmail: "dr@clinic.in",
          customerPhone: "9876543210",
          customerName: "Dr. Sharma",
          businessName: "Sharma Clinic",
          userId: "usr_1",
        },
      });

      const req = new NextRequest("https://docodo.in/api/create-order", {
        method: "POST",
        body: JSON.stringify({
          planId: "growth",
          planName: "Growth Plan",
          amount: 99900.4,
          currency: "inr",
          receipt: longReceipt,
          customerEmail: "dr@clinic.in",
          customerPhone: "9876543210",
          customerName: "Dr. Sharma",
          businessName: "Sharma Clinic",
          userId: "usr_1",
        }),
      });

      const res = await createOrder(req);
      expect(res.status).toBe(200);
      expect(mockOrderCreate).toHaveBeenCalledTimes(1);
      expect(mockOrderCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 99900,
          currency: "INR",
          receipt: longReceipt.slice(0, 40),
        })
      );

      const data = await res.json();
      expect(data.order_id).toBe("order_saas_001");
      expect(data.currency).toBe("INR");
      expect(data.receipt.length).toBeLessThanOrEqual(40);
      expect(data.plan_id).toBe("growth");
    });
  });

  describe("BookingPage (/book/[slug]) Unclaimed Storefront Fallback", () => {
    it("renders Business Not Found with slug and Return to Docodo Home link when business is missing", async () => {
      const element = await BookingPage({
        params: Promise.resolve({ slug: "demo-missing-clinic" }),
      });
      const html = renderToStaticMarkup(element);

      expect(html).toContain("Business Not Found");
      expect(html).toContain("/demo-missing-clinic");
      expect(html).toContain("/onboarding?slug=demo-missing-clinic");
      expect(html).toContain('href="/"');
      expect(html).toContain("Return to Docodo Home");
    });
  });
});
