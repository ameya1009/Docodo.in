import { describe, it, expect, vi, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";

const mockQueryRaw = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $queryRaw: (...args: unknown[]) => mockQueryRaw(...args),
  },
}));

import {
  generateInvoiceData,
  nextSequentialInvoiceNumber,
} from "@/lib/services/invoice-email-service";
import {
  matchDeterministicClinicFaq,
  MAX_FAQ_INPUT_LENGTH,
  type ClinicFaqContext,
} from "@/lib/ai/clinic-faq";

const REPO_ROOT = path.resolve(__dirname, "../../..");

const FULL_CLINIC_CTX: ClinicFaqContext = {
  clinicName: "Asha Skin Clinic",
  doctorName: "Dr. Meera Joshi",
  timings: "Mon-Sat 10:00 AM - 7:00 PM",
  address: "Shop 4, FC Road, Pune 411004",
  mapUrl: "https://maps.google.com/?q=18.52,73.84",
  consultationFeeInr: 600,
  upiId: "ashaskin@upi",
  bookingUrl: "https://www.docodo.in/book/asha-skin",
  phone: "+91-9876543210",
};

describe("Cycle 5 Hackathon Winners Verification", () => {
  beforeEach(() => {
    mockQueryRaw.mockReset();
  });

  describe("1. DOC-EMP-020 — CI Playwright Mobile/Booking Smoke Workflow", () => {
    const workflowPath = path.join(REPO_ROOT, ".github/workflows/e2e-smoke.yml");

    it("exists with read-only permissions and runs smoke.spec.ts", () => {
      expect(fs.existsSync(workflowPath)).toBe(true);
      const content = fs.readFileSync(workflowPath, "utf-8");

      expect(content).toMatch(/permissions:\s*\r?\n\s*contents:\s*read/);
      expect(content).not.toMatch(/contents:\s*write/);
      expect(content).toContain("workflow_dispatch");
      expect(content).toContain("https://www.docodo.in");
      expect(content).toContain("pull_request");
      expect(content).toContain("frontend/**");
      expect(content).toContain("npx playwright install --with-deps chromium");
      expect(content).toContain("smoke.spec.ts");
      expect(content).toContain("SERVER_READY=1");
      expect(content).toContain("/tmp/next-smoke.log");
    });
  });

  describe("2. DOC-EMP-026 — Sequential Bill-of-Supply Receipt Numbering", () => {
    const migrationPath = path.join(
      REPO_ROOT,
      "supabase/migrations/20261230000001_receipt_sequence.sql"
    );
    const servicePath = path.join(
      REPO_ROOT,
      "frontend/src/lib/services/invoice-email-service.ts"
    );

    it("defines forward-only Postgres sequence docodo_receipt_seq", () => {
      expect(fs.existsSync(migrationPath)).toBe(true);
      const sql = fs.readFileSync(migrationPath, "utf-8");
      expect(sql).toMatch(
        /CREATE SEQUENCE IF NOT EXISTS\s+"docodo_receipt_seq"\s+START WITH\s+1001\s+INCREMENT BY\s+1;/i
      );
    });

    it("removes Math.random() from invoice-email-service.ts", () => {
      const source = fs.readFileSync(servicePath, "utf-8");
      expect(source).not.toContain("Math.random");
    });

    it("nextSequentialInvoiceNumber formats DB sequence values cleanly", async () => {
      mockQueryRaw.mockResolvedValueOnce([{ seq: BigInt(1007) }]);
      const inv1 = await nextSequentialInvoiceNumber();
      expect(inv1).toMatch(/^DOC-INV-\d{6}-1007$/);

      mockQueryRaw.mockResolvedValueOnce([{ seq: BigInt(42) }]);
      const inv2 = await nextSequentialInvoiceNumber();
      expect(inv2).toMatch(/^DOC-INV-\d{6}-0042$/);

      // Does not truncate real sequence numbers >= 10000
      mockQueryRaw.mockResolvedValueOnce([{ seq: BigInt(12345) }]);
      const inv3 = await nextSequentialInvoiceNumber();
      expect(inv3).toMatch(/^DOC-INV-\d{6}-12345$/);
    });

    it("nextSequentialInvoiceNumber falls back deterministically when DB fails", async () => {
      mockQueryRaw.mockRejectedValue(new Error("connection refused"));

      const a = await nextSequentialInvoiceNumber();
      const b = await nextSequentialInvoiceNumber();

      expect(a).toMatch(/^DOC-INV-\d{6}-\d{4,}$/);
      expect(b).toMatch(/^DOC-INV-\d{6}-\d{4,}$/);

      const seqA = Number(a.split("-").pop());
      const seqB = Number(b.split("-").pop());
      expect(seqB).toBe(seqA + 1);
    });

    it("generateInvoiceData preserves DOC-INV-YYYYMM-XXXX format and honors explicit invoiceNumber", () => {
      const auto1 = generateInvoiceData({
        clientName: "Dr. A",
        clientEmail: "a@clinic.in",
        businessName: "Clinic A",
        planId: "starter",
        planName: "Starter",
        amountPaid: 1499,
        paymentId: "pay_1",
        orderId: "ord_1",
      });
      const auto2 = generateInvoiceData({
        clientName: "Dr. B",
        clientEmail: "b@clinic.in",
        businessName: "Clinic B",
        planId: "starter",
        planName: "Starter",
        amountPaid: 1499,
        paymentId: "pay_2",
        orderId: "ord_2",
      });

      expect(auto1.invoiceNumber).toMatch(/^DOC-INV-\d{6}-\d{4}$/);
      expect(auto2.invoiceNumber).toMatch(/^DOC-INV-\d{6}-\d{4}$/);
      expect(auto1.invoiceNumber).not.toBe(auto2.invoiceNumber);

      const explicit = generateInvoiceData({
        invoiceNumber: "DOC-INV-202612-1042",
        clientName: "Dr. C",
        clientEmail: "c@clinic.in",
        businessName: "Clinic C",
        planId: "growth",
        planName: "Growth",
        amountPaid: 3499,
        paymentId: "pay_3",
        orderId: "ord_3",
      });
      expect(explicit.invoiceNumber).toBe("DOC-INV-202612-1042");

      // Explicit invoiceNumber must not consume a fallback sequence number
      const auto3 = generateInvoiceData({
        clientName: "Dr. D",
        clientEmail: "d@clinic.in",
        businessName: "Clinic D",
        planId: "starter",
        planName: "Starter",
        amountPaid: 1499,
        paymentId: "pay_4",
        orderId: "ord_4",
      });
      const seq2 = Number(auto2.invoiceNumber.split("-").pop());
      const seq3 = Number(auto3.invoiceNumber.split("-").pop());
      expect(seq3).toBe(seq2 + 1);
    });
  });

  describe("3. DOC-EMP-027 — Zero-LLM Deterministic Clinic FAQ Helper (EN / HI / MR)", () => {
    it("matches timings in EN, HI, and MR", () => {
      const en = matchDeterministicClinicFaq("What are your clinic timings?", FULL_CLINIC_CTX);
      expect(en.matched).toBe(true);
      if (en.matched) {
        expect(en.intent).toBe("TIMINGS");
        expect(en.reply).toContain(FULL_CLINIC_CTX.timings!);
      }

      const hi = matchDeterministicClinicFaq("क्लिनिक खुलने का समय क्या है?", FULL_CLINIC_CTX);
      expect(hi.matched).toBe(true);
      if (hi.matched) {
        expect(hi.intent).toBe("TIMINGS");
        expect(hi.reply).toContain(FULL_CLINIC_CTX.timings!);
        expect(hi.reply).toContain("समय");
      }

      const mr = matchDeterministicClinicFaq("क्लिनिकची वेळ काय आहे?", FULL_CLINIC_CTX);
      expect(mr.matched).toBe(true);
      if (mr.matched) {
        expect(mr.intent).toBe("TIMINGS");
        expect(mr.reply).toContain(FULL_CLINIC_CTX.timings!);
        expect(mr.reply).toContain("वेळा");
      }
    });

    it("matches address / location in EN, HI, and MR", () => {
      const en = matchDeterministicClinicFaq("Where is the clinic location?", FULL_CLINIC_CTX);
      expect(en.matched).toBe(true);
      if (en.matched) {
        expect(en.intent).toBe("ADDRESS");
        expect(en.reply).toContain(FULL_CLINIC_CTX.address!);
        expect(en.reply).toContain(FULL_CLINIC_CTX.mapUrl!);
      }

      const hi = matchDeterministicClinicFaq("क्लिनिक का पता कहां है?", FULL_CLINIC_CTX);
      expect(hi.matched).toBe(true);
      if (hi.matched) {
        expect(hi.intent).toBe("ADDRESS");
        expect(hi.reply).toContain(FULL_CLINIC_CTX.address!);
      }

      const mr = matchDeterministicClinicFaq("क्लिनिकचा पत्ता कुठे आहे?", FULL_CLINIC_CTX);
      expect(mr.matched).toBe(true);
      if (mr.matched) {
        expect(mr.intent).toBe("ADDRESS");
        expect(mr.reply).toContain(FULL_CLINIC_CTX.address!);
      }
    });

    it("matches consultation fee / UPI payment in EN, HI, and MR", () => {
      const en = matchDeterministicClinicFaq("What is the consultation fee and UPI?", FULL_CLINIC_CTX);
      expect(en.matched).toBe(true);
      if (en.matched) {
        expect(en.intent).toBe("FEE_PAYMENT");
        expect(en.reply).toContain("₹600");
        expect(en.reply).toContain("ashaskin@upi");
      }

      const hi = matchDeterministicClinicFaq("फीस कितनी है?", FULL_CLINIC_CTX);
      expect(hi.matched).toBe(true);
      if (hi.matched) {
        expect(hi.intent).toBe("FEE_PAYMENT");
        expect(hi.reply).toContain("₹600");
      }

      const mr = matchDeterministicClinicFaq("फी किती आहे?", FULL_CLINIC_CTX);
      expect(mr.matched).toBe(true);
      if (mr.matched) {
        expect(mr.intent).toBe("FEE_PAYMENT");
        expect(mr.reply).toContain("₹600");
      }
    });

    it("matches booking link requests in EN, HI, and MR", () => {
      const en = matchDeterministicClinicFaq("Can I book an appointment online?", FULL_CLINIC_CTX);
      expect(en.matched).toBe(true);
      if (en.matched) {
        expect(en.intent).toBe("BOOKING");
        expect(en.reply).toContain(FULL_CLINIC_CTX.bookingUrl!);
      }

      const hi = matchDeterministicClinicFaq("अपॉइंटमेंट बुक करना है", FULL_CLINIC_CTX);
      expect(hi.matched).toBe(true);
      if (hi.matched) {
        expect(hi.intent).toBe("BOOKING");
        expect(hi.reply).toContain(FULL_CLINIC_CTX.bookingUrl!);
      }

      const mr = matchDeterministicClinicFaq("मला अपॉइंटमेंट बुक करायचे आहे", FULL_CLINIC_CTX);
      expect(mr.matched).toBe(true);
      if (mr.matched) {
        expect(mr.intent).toBe("BOOKING");
        expect(mr.reply).toContain(FULL_CLINIC_CTX.bookingUrl!);
      }
    });

    it("matches human handover requests in EN, HI, and MR", () => {
      const en = matchDeterministicClinicFaq("Please connect me to a receptionist", FULL_CLINIC_CTX);
      expect(en.matched).toBe(true);
      if (en.matched) {
        expect(en.intent).toBe("HUMAN_HANDOVER");
        expect(en.reply).toContain(FULL_CLINIC_CTX.phone!);
      }

      const hi = matchDeterministicClinicFaq("मुझे स्टाफ से बात करनी है", FULL_CLINIC_CTX);
      expect(hi.matched).toBe(true);
      if (hi.matched) {
        expect(hi.intent).toBe("HUMAN_HANDOVER");
      }

      const mr = matchDeterministicClinicFaq("मला माणसाशी बोलायचे आहे", FULL_CLINIC_CTX);
      expect(mr.matched).toBe(true);
      if (mr.matched) {
        expect(mr.intent).toBe("HUMAN_HANDOVER");
      }
    });

    it("returns { matched: false } for clinical, emergency, empty, or unknown queries", () => {
      expect(matchDeterministicClinicFaq("", FULL_CLINIC_CTX)).toEqual({ matched: false });
      expect(matchDeterministicClinicFaq("   ", FULL_CLINIC_CTX)).toEqual({ matched: false });
      expect(matchDeterministicClinicFaq("hello good morning", FULL_CLINIC_CTX)).toEqual({ matched: false });
      expect(matchDeterministicClinicFaq("I have chest pain and fever", FULL_CLINIC_CTX)).toEqual({ matched: false });
      expect(matchDeterministicClinicFaq("मुझे बुखार है, कौन सी दवा लूं?", FULL_CLINIC_CTX)).toEqual({ matched: false });
      expect(matchDeterministicClinicFaq("मला ताप आहे, वेळ काय?", FULL_CLINIC_CTX)).toEqual({ matched: false });
      expect(matchDeterministicClinicFaq("What is normal bp? fee?", FULL_CLINIC_CTX)).toEqual({ matched: false });
      // Substring false-positive protection
      expect(matchDeterministicClinicFaq("I feel unwell", FULL_CLINIC_CTX)).toEqual({ matched: false });
      expect(matchDeterministicClinicFaq("Please give me feedback", FULL_CLINIC_CTX)).toEqual({ matched: false });
      expect(matchDeterministicClinicFaq("I saw your facebook page", FULL_CLINIC_CTX)).toEqual({ matched: false });
      expect(matchDeterministicClinicFaq("What is the next level?", FULL_CLINIC_CTX)).toEqual({ matched: false });
      expect(matchDeterministicClinicFaq("Can I disclose my details?", FULL_CLINIC_CTX)).toEqual({ matched: false });
      expect(matchDeterministicClinicFaq("Your roadmap is confusing", FULL_CLINIC_CTX)).toEqual({ matched: false });
    });

    it("detects Hindi correctly even when shared word बंद is present", () => {
      const hiClose = matchDeterministicClinicFaq("क्लिनिक कब बंद होता है?", FULL_CLINIC_CTX);
      expect(hiClose.matched).toBe(true);
      if (hiClose.matched) {
        expect(hiClose.intent).toBe("TIMINGS");
        expect(hiClose.reply).toContain("के समय:");
      }
    });

    it("bounds long input cleanly without failing or hanging", () => {
      const padding = "x".repeat(MAX_FAQ_INPUT_LENGTH + 200);
      expect(matchDeterministicClinicFaq(padding, FULL_CLINIC_CTX)).toEqual({ matched: false });
      const truncatedHit = matchDeterministicClinicFaq(
        `What are your timings? ${padding}`,
        FULL_CLINIC_CTX
      );
      expect(truncatedHit.matched).toBe(true);
      if (truncatedHit.matched) {
        expect(truncatedHit.intent).toBe("TIMINGS");
      }
    });

    it("never fabricates missing clinic context fields", () => {
      const emptyCtx: ClinicFaqContext = { clinicName: "Demo Clinic" };

      const timings = matchDeterministicClinicFaq("timings?", emptyCtx);
      expect(timings.matched).toBe(true);
      if (timings.matched) {
        expect(timings.reply.toLowerCase()).toContain("desk");
        expect(timings.reply).not.toMatch(/\d{1,2}:\d{2}\s*(AM|PM)/i);
      }

      const address = matchDeterministicClinicFaq("where is the clinic?", emptyCtx);
      expect(address.matched).toBe(true);
      if (address.matched) {
        expect(address.reply.toLowerCase()).toContain("desk");
        expect(address.reply).not.toMatch(/road|street|pune|mumbai/i);
      }

      const fee = matchDeterministicClinicFaq("consultation fee?", emptyCtx);
      expect(fee.matched).toBe(true);
      if (fee.matched) {
        expect(fee.reply.toLowerCase()).toContain("desk");
        expect(fee.reply).not.toContain("₹");
        expect(fee.reply).not.toContain("@upi");
      }

      const booking = matchDeterministicClinicFaq("book appointment", emptyCtx);
      expect(booking.matched).toBe(true);
      if (booking.matched) {
        expect(booking.reply.toLowerCase()).toContain("desk");
        expect(booking.reply).not.toContain("http");
      }
    });
  });
});
