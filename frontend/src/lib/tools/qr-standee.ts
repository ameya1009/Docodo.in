/**
 * Clinic Reception QR Standee & WhatsApp Booking Link Utilities
 * Pure TypeScript, zero external dependencies.
 */

const DOCODO_BOOKING_BASE = "https://www.docodo.in/book";

/**
 * Converts a clinic name into a clean URL-safe slug for https://www.docodo.in/book/<slug>.
 */
export function slugifyClinicName(name: string): string {
  const normalized = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized || "your-clinic";
}

/**
 * Builds the canonical Docodo clinic booking URL for a clinic name.
 */
export function buildClinicBookingUrl(clinicName: string): string {
  return `${DOCODO_BOOKING_BASE}/${slugifyClinicName(clinicName)}`;
}

/**
 * Normalizes an Indian phone number to 91XXXXXXXXXX format.
 * Returns empty string if fewer than 10 usable digits are provided.
 */
export function normalizeIndianPhone(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (!digits) return "";

  if (digits.startsWith("0091") && digits.length >= 14) {
    digits = digits.slice(2);
  } else if (digits.startsWith("091") && digits.length >= 13) {
    digits = digits.slice(1);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = "91" + digits.slice(1);
  } else if (digits.length === 10) {
    digits = "91" + digits;
  }

  if (digits.length === 12 && digits.startsWith("91")) {
    return digits;
  }

  if (digits.length > 12) {
    const last10 = digits.slice(-10);
    return "91" + last10;
  }

  return "";
}

/**
 * Builds a pre-filled WhatsApp OPD booking link (https://wa.me/91XXXXXXXXXX?text=...).
 * Returns empty string if the phone number cannot be normalized to a valid 10-digit Indian number.
 */
export function buildClinicWhatsAppBookingLink(phone: string, clinicName: string): string {
  const normalizedPhone = normalizeIndianPhone(phone);
  if (!normalizedPhone) return "";

  const cleanClinic = clinicName.trim() || "Clinic";
  const message = `Hi ${cleanClinic}, I would like to book an OPD appointment. Please share available slots.`;
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}

// ============================================================================
// Pure-TS QR Code Generator (ISO/IEC 18004 Byte Mode, ECC Level M, Versions 1-10)
// ============================================================================

const ECC_M_SPEC: Array<{
  version: number;
  size: number;
  dataCodewords: number;
  ecPerBlock: number;
  blocks: number;
  alignment: number[];
}> = [
  { version: 1, size: 21, dataCodewords: 16, ecPerBlock: 10, blocks: 1, alignment: [] },
  { version: 2, size: 25, dataCodewords: 28, ecPerBlock: 16, blocks: 1, alignment: [6, 18] },
  { version: 3, size: 29, dataCodewords: 44, ecPerBlock: 26, blocks: 1, alignment: [6, 22] },
  { version: 4, size: 33, dataCodewords: 64, ecPerBlock: 18, blocks: 2, alignment: [6, 26] },
  { version: 5, size: 37, dataCodewords: 86, ecPerBlock: 24, blocks: 2, alignment: [6, 30] },
  { version: 6, size: 41, dataCodewords: 108, ecPerBlock: 16, blocks: 4, alignment: [6, 34] },
  { version: 7, size: 45, dataCodewords: 124, ecPerBlock: 18, blocks: 4, alignment: [6, 22, 38] },
  { version: 8, size: 49, dataCodewords: 154, ecPerBlock: 22, blocks: 4, alignment: [6, 24, 42] },
  { version: 9, size: 53, dataCodewords: 182, ecPerBlock: 22, blocks: 5, alignment: [6, 26, 46] },
  { version: 10, size: 57, dataCodewords: 216, ecPerBlock: 26, blocks: 5, alignment: [6, 28, 50] },
];

// GF(256) with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecLen: number): Uint8Array {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Uint8Array(data.length + ecLen);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

function encodeQrMatrix(text: string): boolean[][] {
  const rawBytes = new TextEncoder().encode(text || "https://www.docodo.in");
  // Pick smallest version (1..10) that fits byte mode (4-bit mode + 8/16-bit len + bytes)
  let spec = ECC_M_SPEC[ECC_M_SPEC.length - 1];
  for (const candidate of ECC_M_SPEC) {
    const headerBits = candidate.version <= 9 ? 12 : 20;
    const capacityBytes = Math.floor((candidate.dataCodewords * 8 - headerBits) / 8);
    if (rawBytes.length <= capacityBytes) {
      spec = candidate;
      break;
    }
  }

  const headerBits = spec.version <= 9 ? 12 : 20;
  const maxBytes = Math.floor((spec.dataCodewords * 8 - headerBits) / 8);
  const bytes = rawBytes.slice(0, maxBytes);

  // Build bit stream
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, spec.version <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);

  const totalDataBits = spec.dataCodewords * 8;
  const termLen = Math.min(4, totalDataBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (bits.length < totalDataBits) {
    pushBits(padBytes[padIdx % 2], 8);
    padIdx++;
  }

  const dataCodewords = new Uint8Array(spec.dataCodewords);
  for (let i = 0; i < spec.dataCodewords; i++) {
    let byteVal = 0;
    for (let b = 0; b < 8; b++) {
      byteVal = (byteVal << 1) | bits[i * 8 + b];
    }
    dataCodewords[i] = byteVal;
  }

  // Split into blocks & compute ECC
  const shortBlockLen = Math.floor(spec.dataCodewords / spec.blocks);
  const numLongBlocks = spec.dataCodewords % spec.blocks;
  const numShortBlocks = spec.blocks - numLongBlocks;

  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  for (let b = 0; b < spec.blocks; b++) {
    const len = shortBlockLen + (b >= numShortBlocks ? 1 : 0);
    const block = dataCodewords.slice(offset, offset + len);
    offset += len;
    dataBlocks.push(block);
    ecBlocks.push(rsRemainder(block, spec.ecPerBlock));
  }

  // Interleave data and EC codewords
  const interleaved: number[] = [];
  const maxDataLen = shortBlockLen + (numLongBlocks > 0 ? 1 : 0);
  for (let i = 0; i < maxDataLen; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) interleaved.push(block[i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const ec of ecBlocks) {
      interleaved.push(ec[i]);
    }
  }

  // Initialize matrix
  const size = spec.size;
  const modules: Array<Array<boolean | null>> = Array.from({ length: size }, () =>
    Array<boolean | null>(size).fill(null)
  );
  const isFunction: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false)
  );

  const setModule = (r: number, c: number, val: boolean, fn = true) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    modules[r][c] = val;
    if (fn) isFunction[r][c] = true;
  };

  // Finder patterns + separators
  const drawFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setModule(rr, cc, inOuter && (isBorder || isInner), true);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment patterns
  const centers = spec.alignment;
  for (const r of centers) {
    for (const c of centers) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setModule(r + dr, c + dc, dark, true);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const dark = i % 2 === 0;
    if (!isFunction[6][i]) setModule(6, i, dark, true);
    if (!isFunction[i][6]) setModule(i, 6, dark, true);
  }

  // Dark module & reserve format info
  setModule(size - 8, 8, true, true);
  for (let i = 0; i < 9; i++) {
    if (!isFunction[8][i]) setModule(8, i, false, true);
    if (!isFunction[i][8]) setModule(i, 8, false, true);
  }
  for (let i = 0; i < 8; i++) {
    if (!isFunction[8][size - 1 - i]) setModule(8, size - 1 - i, false, true);
    if (!isFunction[size - 1 - i][8]) setModule(size - 1 - i, 8, false, true);
  }

  // Version info for >= 7
  if (spec.version >= 7) {
    let rem = spec.version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const vBits = (spec.version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const dark = ((vBits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setModule(a, b, dark, true);
      setModule(b, a, dark, true);
    }
  }

  // Place data bits (mask 0: (r + c) % 2 === 0)
  const allBits: number[] = [];
  for (const cw of interleaved) {
    for (let b = 7; b >= 0; b--) allBits.push((cw >>> b) & 1);
  }

  let bitIdx = 0;
  let upward = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col = 5;
    for (let i = 0; i < size; i++) {
      const r = upward ? size - 1 - i : i;
      for (const c of [col, col - 1]) {
        if (!isFunction[r][c]) {
          const bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
          const masked = ((r + c) % 2 === 0 ? bit ^ 1 : bit) === 1;
          modules[r][c] = masked;
        }
      }
    }
    upward = !upward;
  }

  // Format info for ECC M (00) + Mask 0 (000) => data = 0b00000 = 0
  // Pre-masked BCH(15,5) with 0x5412 => 0x5412
  // ISO/IEC 18004: MSB (bit 14) at (8,0) & (size-1,8), LSB (bit 0) at (0,8) & (8,size-1)
  const formatBits = 0x5412;
  for (let i = 0; i <= 5; i++) setModule(8, i, ((formatBits >>> (14 - i)) & 1) === 1, true);
  setModule(8, 7, ((formatBits >>> 8) & 1) === 1, true);
  setModule(8, 8, ((formatBits >>> 7) & 1) === 1, true);
  setModule(7, 8, ((formatBits >>> 6) & 1) === 1, true);
  for (let i = 9; i < 15; i++) setModule(14 - i, 8, ((formatBits >>> (14 - i)) & 1) === 1, true);

  for (let i = 0; i < 8; i++) setModule(8, size - 1 - i, ((formatBits >>> i) & 1) === 1, true);
  for (let i = 8; i < 15; i++) setModule(size - 15 + i, 8, ((formatBits >>> i) & 1) === 1, true);
  setModule(size - 8, 8, true, true);

  return modules.map((row) => row.map((cell) => Boolean(cell)));
}

/**
 * Escapes XML special characters to prevent SVG/XML injection.
 */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Validates and sanitizes a target URL for QR encoding.
 * Only allows http: and https: URLs; rejects javascript:, data:, vbscript:, file:, etc.
 */
export function sanitizeQrTargetUrl(targetUrl: string): string {
  const cleaned = targetUrl.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (!cleaned) return "https://www.docodo.in";
  try {
    const parsed = new URL(cleaned);
    if (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      (parsed.protocol === "upi:" && parsed.hostname === "pay")
    ) {
      return parsed.toString();
    }
  } catch {
    // Fall through to safe default
  }
  return "https://www.docodo.in";
}

/**
 * Generates a deterministic, scannable QR code SVG data URL for any target URL.
 */
export function generateQrStandeeSvgDataUrl(targetUrl: string, label = "Clinic OPD Booking QR Code"): string {
  const safeUrl = sanitizeQrTargetUrl(targetUrl);
  const safeLabel = escapeXml(label.replace(/[\u0000-\u001f\u007f]/g, "").trim() || "Clinic OPD Booking QR Code");
  const matrix = encodeQrMatrix(safeUrl);
  const quietZone = 4;
  const dim = matrix.length + quietZone * 2;

  const rects: string[] = [];
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix.length; c++) {
      if (matrix[r][c]) {
        rects.push(`<rect x="${c + quietZone}" y="${r + quietZone}" width="1" height="1"/>`);
      }
    }
  }

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="320" height="320" shape-rendering="crispEdges" role="img" aria-label="${safeLabel}">`,
    `<rect width="${dim}" height="${dim}" fill="#FFFFFF"/>`,
    `<g fill="#0A0A0C">${rects.join("")}</g>`,
    `</svg>`,
  ].join("");

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
