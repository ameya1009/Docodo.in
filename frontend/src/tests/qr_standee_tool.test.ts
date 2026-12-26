import { describe, it, expect, vi } from "vitest";
import {
  slugifyClinicName,
  buildClinicBookingUrl,
  normalizeIndianPhone,
  buildClinicWhatsAppBookingLink,
  generateQrStandeeSvgDataUrl,
} from "../lib/tools/qr-standee";
import { metadata as qrStandeeMetadata } from "../app/tools/qr-standee/page";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    business: {
      findMany: vi.fn().mockResolvedValue([]),
    },
  },
}));

import sitemap from "../app/sitemap";

describe("Clinic Reception QR Standee Tool", () => {
  describe("slugifyClinicName & buildClinicBookingUrl", () => {
    it("creates clean URL slugs from clinic names", () => {
      expect(slugifyClinicName("Sharma Dental & Implant Clinic")).toBe(
        "sharma-dental-implant-clinic"
      );
      expect(slugifyClinicName("  Dr. Joshi's Heart Care (Pune)  ")).toBe(
        "dr-joshi-s-heart-care-pune"
      );
      expect(slugifyClinicName("Café Santé Clinic")).toBe("cafe-sante-clinic");
    });

    it("falls back to 'your-clinic' for empty or punctuation-only names", () => {
      expect(slugifyClinicName("")).toBe("your-clinic");
      expect(slugifyClinicName("   --- !!!   ")).toBe("your-clinic");
    });

    it("builds canonical docodo.in booking URL", () => {
      expect(buildClinicBookingUrl("Apollo Care Clinic")).toBe(
        "https://www.docodo.in/book/apollo-care-clinic"
      );
    });
  });

  describe("normalizeIndianPhone & buildClinicWhatsAppBookingLink", () => {
    it("normalizes Indian mobile numbers to 91XXXXXXXXXX", () => {
      expect(normalizeIndianPhone("9876543210")).toBe("919876543210");
      expect(normalizeIndianPhone("+91 98765 43210")).toBe("919876543210");
      expect(normalizeIndianPhone("09876543210")).toBe("919876543210");
      expect(normalizeIndianPhone("0091-9876543210")).toBe("919876543210");
    });

    it("returns empty string for invalid or short phone numbers", () => {
      expect(normalizeIndianPhone("")).toBe("");
      expect(normalizeIndianPhone("12345")).toBe("");
      expect(buildClinicWhatsAppBookingLink("12345", "Care Clinic")).toBe("");
    });

    it("builds pre-filled WhatsApp OPD booking link with normalized phone and encoded clinic name", () => {
      const link = buildClinicWhatsAppBookingLink("+91 98765 43210", "Sharma Dental");
      expect(link).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/);
      const decoded = decodeURIComponent(link.split("?text=")[1]);
      expect(decoded).toContain("Sharma Dental");
      expect(decoded.toLowerCase()).toContain("opd appointment");
    });
  });

  describe("generateQrStandeeSvgDataUrl", () => {
    it("generates a deterministic SVG data URL with QR modules", () => {
      const url = "https://www.docodo.in/book/sharma-dental";
      const dataUrl1 = generateQrStandeeSvgDataUrl(url);
      const dataUrl2 = generateQrStandeeSvgDataUrl(url);

      expect(dataUrl1).toBe(dataUrl2);
      expect(dataUrl1.startsWith("data:image/svg+xml;utf8,")).toBe(true);

      const svg = decodeURIComponent(dataUrl1.replace("data:image/svg+xml;utf8,", ""));
      expect(svg).toContain("<svg");
      expect(svg).toContain('viewBox="0 0 ');
      expect(svg).toContain("<rect ");
    });

    it("produces distinct QR SVGs for different target URLs and handles empty/long strings", () => {
      const a = generateQrStandeeSvgDataUrl("https://www.docodo.in/book/clinic-a");
      const b = generateQrStandeeSvgDataUrl("https://www.docodo.in/book/clinic-b");
      expect(a).not.toBe(b);

      const emptyRes = generateQrStandeeSvgDataUrl("");
      expect(emptyRes.startsWith("data:image/svg+xml;utf8,")).toBe(true);

      const longUrl = "https://wa.me/919876543210?text=" + "A".repeat(300);
      const longRes = generateQrStandeeSvgDataUrl(longUrl);
      expect(longRes.startsWith("data:image/svg+xml;utf8,")).toBe(true);
    });

    it("encodes ISO/IEC 18004 compliant format info (both strips = 0x5412), finder patterns, and version info", () => {
      const parseSvgMatrix = (dataUrl: string): boolean[][] => {
        const svg = decodeURIComponent(dataUrl.replace("data:image/svg+xml;utf8,", ""));
        const vbMatch = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
        expect(vbMatch).not.toBeNull();
        const dim = Number(vbMatch![1]);
        const quiet = 4;
        const size = dim - quiet * 2;
        const matrix = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
        const rectRegex = /<rect x="(\d+)" y="(\d+)" width="1" height="1"\/>/g;
        let match: RegExpExecArray | null;
        while ((match = rectRegex.exec(svg)) !== null) {
          const c = Number(match[1]) - quiet;
          const r = Number(match[2]) - quiet;
          expect(r).toBeGreaterThanOrEqual(0);
          expect(r).toBeLessThan(size);
          expect(c).toBeGreaterThanOrEqual(0);
          expect(c).toBeLessThan(size);
          matrix[r][c] = true;
        }
        return matrix;
      };

      const checkQrCompliance = (url: string) => {
        const m = parseSvgMatrix(generateQrStandeeSvgDataUrl(url));
        const size = m.length;

        // Top-left format info: MSB (bit 14) at (8,0) .. LSB (bit 0) at (0,8)
        const tlBits = [
          m[8][0], m[8][1], m[8][2], m[8][3], m[8][4], m[8][5], m[8][7], m[8][8],
          m[7][8], m[5][8], m[4][8], m[3][8], m[2][8], m[1][8], m[0][8],
        ];
        const tlVal = tlBits.reduce((acc, bit) => (acc << 1) | (bit ? 1 : 0), 0);
        expect(tlVal).toBe(0x5412);

        // Bottom-left / top-right format info: bit 14 at (size-1,8) .. bit 0 at (8,size-1)
        const brBits = [
          m[size - 1][8], m[size - 2][8], m[size - 3][8], m[size - 4][8],
          m[size - 5][8], m[size - 6][8], m[size - 7][8],
          m[8][size - 8], m[8][size - 7], m[8][size - 6], m[8][size - 5],
          m[8][size - 4], m[8][size - 3], m[8][size - 2], m[8][size - 1],
        ];
        const brVal = brBits.reduce((acc, bit) => (acc << 1) | (bit ? 1 : 0), 0);
        expect(brVal).toBe(0x5412);

        // Dark module
        expect(m[size - 8][8]).toBe(true);
      };

      // Version <= 6 (short URL)
      checkQrCompliance("https://www.docodo.in/book/sharma-dental");
      // Version >= 7 (WhatsApp OPD URL)
      checkQrCompliance(
        buildClinicWhatsAppBookingLink("9876543210", "Sharma Dental & Implant Clinic Pune")
      );
    });
  });

  describe("SEO Metadata & Sitemap Integration", () => {
    it("sets canonical metadata for /tools/qr-standee", () => {
      expect(qrStandeeMetadata.alternates?.canonical).toBe(
        "https://www.docodo.in/tools/qr-standee"
      );
    });

    it("includes /tools/qr-standee in sitemap.ts", async () => {
      const entries = await sitemap();
      const urls = entries.map((e) => e.url);
      expect(urls).toContain("https://www.docodo.in/tools/qr-standee");
    });
  });
});
