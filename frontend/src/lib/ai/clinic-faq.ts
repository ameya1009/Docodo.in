/**
 * Zero-LLM Deterministic Clinic FAQ Pre-Router (DOC-EMP-027)
 *
 * Pure, dependency-free, ReDoS-safe matcher for common patient inquiries
 * in English, Hindi (Devanagari / Hinglish), and Marathi (Devanagari / romanized).
 *
 * Safety rules:
 * - Bounded input length (<= 500 chars)
 * - Never fabricates missing clinic fees, timings, addresses, or phone numbers
 * - Never intercepts clinical/symptom/emergency queries (returns { matched: false })
 */

export const MAX_FAQ_INPUT_LENGTH = 500;

export type ClinicFaqIntent =
  | "TIMINGS"
  | "ADDRESS"
  | "FEE_PAYMENT"
  | "BOOKING"
  | "HUMAN_HANDOVER";

export type ClinicFaqLanguage = "en" | "hi" | "mr";

export interface ClinicFaqContext {
  clinicName?: string;
  doctorName?: string;
  timings?: string;
  address?: string;
  mapUrl?: string;
  consultationFeeInr?: number;
  upiId?: string;
  bookingUrl?: string;
  phone?: string;
}

export type ClinicFaqResult =
  | { matched: true; intent: ClinicFaqIntent; reply: string }
  | { matched: false };

const CLINICAL_KEYWORDS = [
  "fever",
  "pain",
  "cough",
  "cold",
  "headache",
  "bleeding",
  "breathing",
  "breath",
  "chest",
  "emergency",
  "symptom",
  "symptoms",
  "medicine",
  "medicines",
  "tablet",
  "dose",
  "dosage",
  "prescription",
  "report",
  "reports",
  "blood test",
  "x-ray",
  "xray",
  "scan",
  "infection",
  "rash",
  "vomit",
  "vomiting",
  "dizzy",
  "sugar",
  "bp",
  "बुखार",
  "दर्द",
  "खांसी",
  "दवा",
  "दवाई",
  "गोली",
  "रिपोर्ट",
  "आपातकाल",
  "छाती",
  "सांस",
  "ताप",
  "दुखणे",
  "दुखत",
  "खोकला",
  "औषध",
  "गोळ्या",
  "छातीत",
  "श्वास",
];

const MARATHI_MARKERS = [
  "आहे",
  "कुठे",
  "किती",
  "वेळ",
  "पत्ता",
  "कधी",
  "करा",
  "करायचे",
  "घ्यायची",
  "बोलू",
  "माणसाशी",
  "उघडते",
  "फी किती",
  "kute",
  "kuthe",
  "kiti",
  "vel",
  "patta",
  "kadhi",
  "karayche",
  "ghyaychi",
  "bolayche",
  "ahe",
];

const HINDI_MARKERS = [
  "है",
  "कहां",
  "कहाँ",
  "कितनी",
  "कितना",
  "समय",
  "पता",
  "कब",
  "बात",
  "करनी",
  "बुक",
  "फीस",
  "खुलता",
  "खुलने",
  "kahan",
  "kaha",
  "kitni",
  "kitna",
  "samay",
  "baat",
  "karni",
  "kab",
  "khulta",
  "khulne",
  "paisa",
  "paise",
];

const INTENT_PATTERNS: ReadonlyArray<{
  intent: ClinicFaqIntent;
  keywords: readonly string[];
}> = [
  {
    intent: "HUMAN_HANDOVER",
    keywords: [
      "human",
      "staff",
      "reception",
      "receptionist",
      "agent",
      "representative",
      "call me",
      "callback",
      "call back",
      "talk to someone",
      "speak to someone",
      "speak to doctor",
      "talk to doctor",
      "बात करनी",
      "स्टाफ",
      "रिसेप्शन",
      "रिसेप्शनिस्ट",
      "कॉल करें",
      "मनुष्य",
      "इंसान",
      "माणसाशी",
      "बोलू",
      "बोलायचे",
      "कॉल करा",
      "मदत",
    ],
  },
  {
    intent: "BOOKING",
    keywords: [
      "book appointment",
      "book a slot",
      "booking link",
      "book online",
      "book",
      "appointment",
      "schedule",
      "slot",
      "अपॉइंटमेंट",
      "बुकिंग",
      "स्लॉट",
      "नंबर लगाना",
      "बुक",
      "नोंदणी",
      "वेळ घ्या",
      "वेळ बुक",
    ],
  },
  {
    intent: "TIMINGS",
    keywords: [
      "timing",
      "timings",
      "hours",
      "working hours",
      "opd hours",
      "open",
      "opening",
      "close",
      "closing",
      "when are you open",
      "samay",
      "timing kya",
      "vel",
      "kadhi ughadte",
      "समय",
      "टाइमिंग",
      "खुलता",
      "खुलने",
      "बंद होता",
      "वेळ",
      "वेळापत्रक",
      "उघडते",
      "कधी उघडे",
      "कधी बंद",
    ],
  },
  {
    intent: "ADDRESS",
    keywords: [
      "address",
      "location",
      "where are you",
      "where is",
      "directions",
      "direction",
      "google map",
      "map link",
      "map",
      "landmark",
      "kahan hai",
      "kaha hai",
      "kuthe ahe",
      "kute ahe",
      "patta",
      "पता",
      "लोकेशन",
      "कहां",
      "कहाँ",
      "रास्ता",
      "पत्ता",
      "कुठे",
      "ठिकाण",
      "नकाशा",
    ],
  },
  {
    intent: "FEE_PAYMENT",
    keywords: [
      "fee",
      "fees",
      "charge",
      "charges",
      "consultation fee",
      "cost",
      "price",
      "upi",
      "gpay",
      "phonepe",
      "paytm",
      "payment",
      "pay",
      "fees kitni",
      "fee kiti",
      "paise",
      "फीस",
      "शुल्क",
      "कितनी है",
      "भुगतान",
      "पेमेंट",
      "यूपीआई",
      "फी",
      "किती आहे",
      "पैसे",
    ],
  },
];

function isAsciiAlnum(ch: string): boolean {
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  return (code >= 97 && code <= 122) || (code >= 48 && code <= 57);
}

function isPureAscii(str: string): boolean {
  for (let i = 0; i < str.length; i++) {
    if (str.charCodeAt(i) > 127) return false;
  }
  return true;
}

/**
 * O(N), zero-regex, ReDoS-safe keyword check.
 * Enforces ASCII alphanumeric word boundaries for pure-ASCII keywords so short tokens
 * like "fee", "book", "vel", "map", "open", "close", and "bp" do not match inside
 * unrelated English words ("feedback", "facebook", "level", "roadmap", "disclose").
 */
function containsKeyword(haystack: string, needle: string): boolean {
  const ascii = isPureAscii(needle);
  let fromIndex = 0;

  while (fromIndex <= haystack.length - needle.length) {
    const idx = haystack.indexOf(needle, fromIndex);
    if (idx === -1) return false;

    if (!ascii) {
      return true;
    }

    const before = idx > 0 ? haystack[idx - 1] : "";
    const afterIndex = idx + needle.length;
    const after = afterIndex < haystack.length ? haystack[afterIndex] : "";

    if (!isAsciiAlnum(before) && !isAsciiAlnum(after)) {
      return true;
    }

    fromIndex = idx + 1;
  }

  return false;
}

function containsAny(haystack: string, needles: readonly string[]): boolean {
  for (let i = 0; i < needles.length; i++) {
    if (containsKeyword(haystack, needles[i])) {
      return true;
    }
  }
  return false;
}

function countMatches(haystack: string, needles: readonly string[]): number {
  let count = 0;
  for (let i = 0; i < needles.length; i++) {
    if (containsKeyword(haystack, needles[i])) {
      count += 1;
    }
  }
  return count;
}

function detectLanguage(normalized: string): ClinicFaqLanguage {
  const mrScore = countMatches(normalized, MARATHI_MARKERS);
  const hiScore = countMatches(normalized, HINDI_MARKERS);
  if (mrScore === 0 && hiScore === 0) return "en";
  return mrScore > hiScore ? "mr" : "hi";
}

function cleanText(value?: string): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function deskFallback(lang: ClinicFaqLanguage, ctx: ClinicFaqContext): string {
  const phone = cleanText(ctx.phone);
  const bookingUrl = cleanText(ctx.bookingUrl);
  const refs: string[] = [];
  if (phone) refs.push(phone);
  if (bookingUrl) refs.push(bookingUrl);

  if (lang === "hi") {
    return refs.length > 0
      ? `अधिक जानकारी के लिए कृपया क्लिनिक डेस्क से संपर्क करें (${refs.join(" | ")})।`
      : "अधिक जानकारी के लिए कृपया क्लिनिक रिसेप्शन डेस्क से संपर्क करें।";
  }
  if (lang === "mr") {
    return refs.length > 0
      ? `अधिक माहितीसाठी कृपया क्लिनिक डेस्कशी संपर्क साधा (${refs.join(" | ")}).`
      : "अधिक माहितीसाठी कृपया क्लिनिक रिसेप्शन डेस्कशी संपर्क साधा.";
  }
  return refs.length > 0
    ? `Please contact the clinic desk for details (${refs.join(" | ")}).`
    : "Please contact the clinic reception desk for details.";
}

function buildReply(
  intent: ClinicFaqIntent,
  lang: ClinicFaqLanguage,
  ctx: ClinicFaqContext
): string {
  const clinicName = cleanText(ctx.clinicName) || "the clinic";
  const timings = cleanText(ctx.timings);
  const address = cleanText(ctx.address);
  const mapUrl = cleanText(ctx.mapUrl);
  const upiId = cleanText(ctx.upiId);
  const bookingUrl = cleanText(ctx.bookingUrl);
  const phone = cleanText(ctx.phone);
  const hasValidFee =
    typeof ctx.consultationFeeInr === "number" &&
    Number.isFinite(ctx.consultationFeeInr) &&
    ctx.consultationFeeInr > 0;

  switch (intent) {
    case "TIMINGS": {
      if (!timings) {
        return lang === "hi"
          ? `${clinicName} के सही समय की जानकारी अभी उपलब्ध नहीं है। ${deskFallback(lang, ctx)}`
          : lang === "mr"
            ? `${clinicName} च्या अचूक वेळापत्रकाची माहिती सध्या उपलब्ध नाही. ${deskFallback(lang, ctx)}`
            : `Exact hours for ${clinicName} are not listed right now. ${deskFallback(lang, ctx)}`;
      }
      if (lang === "hi") {
        return `${clinicName} के समय: ${timings}${bookingUrl ? `। अपॉइंटमेंट बुक करें: ${bookingUrl}` : ""}`;
      }
      if (lang === "mr") {
        return `${clinicName} च्या वेळा: ${timings}.${bookingUrl ? ` अपॉइंटमेंट बुक करा: ${bookingUrl}` : ""}`;
      }
      return `${clinicName} hours: ${timings}.${bookingUrl ? ` Book online: ${bookingUrl}` : ""}`;
    }

    case "ADDRESS": {
      if (!address) {
        return lang === "hi"
          ? `${clinicName} का पता अभी सूचीबद्ध नहीं है। ${deskFallback(lang, ctx)}`
          : lang === "mr"
            ? `${clinicName} चा पत्ता सध्या उपलब्ध नाही. ${deskFallback(lang, ctx)}`
            : `The address for ${clinicName} is not listed right now. ${deskFallback(lang, ctx)}`;
      }
      const mapSuffix = mapUrl ? ` (${mapUrl})` : "";
      if (lang === "hi") {
        return `${clinicName} का पता: ${address}${mapSuffix}`;
      }
      if (lang === "mr") {
        return `${clinicName} चा पत्ता: ${address}${mapSuffix}`;
      }
      return `${clinicName} address: ${address}${mapSuffix}`;
    }

    case "FEE_PAYMENT": {
      if (!hasValidFee && !upiId) {
        return lang === "hi"
          ? `परामर्श शुल्क की जानकारी अभी उपलब्ध नहीं है। ${deskFallback(lang, ctx)}`
          : lang === "mr"
            ? `तपासणी शुल्काची माहिती सध्या उपलब्ध नाही. ${deskFallback(lang, ctx)}`
            : `Consultation fee details are not listed right now. ${deskFallback(lang, ctx)}`;
      }
      const parts: string[] = [];
      if (hasValidFee) {
        const feeText = `₹${ctx.consultationFeeInr!.toLocaleString("en-IN")}`;
        parts.push(
          lang === "hi"
            ? `${clinicName} का परामर्श शुल्क: ${feeText}`
            : lang === "mr"
              ? `${clinicName} चे तपासणी शुल्क: ${feeText}`
              : `${clinicName} consultation fee: ${feeText}`
        );
      }
      if (upiId) {
        parts.push(`UPI: ${upiId}`);
      }
      if (bookingUrl) {
        parts.push(
          lang === "hi"
            ? `बुकिंग: ${bookingUrl}`
            : lang === "mr"
              ? `बुकिंग: ${bookingUrl}`
              : `Book: ${bookingUrl}`
        );
      }
      return parts.join(" | ");
    }

    case "BOOKING": {
      if (!bookingUrl) {
        return lang === "hi"
          ? `${clinicName} का ऑनलाइन बुकिंग लिंक अभी उपलब्ध नहीं है। ${deskFallback(lang, ctx)}`
          : lang === "mr"
            ? `${clinicName} ची ऑनलाइन बुकिंग लिंक सध्या उपलब्ध नाही. ${deskFallback(lang, ctx)}`
            : `Online booking link for ${clinicName} is not listed right now. ${deskFallback(lang, ctx)}`;
      }
      if (lang === "hi") {
        return `आप ${clinicName} में यहां से अपॉइंटमेंट बुक कर सकते हैं: ${bookingUrl}`;
      }
      if (lang === "mr") {
        return `तुम्ही ${clinicName} मध्ये येथे अपॉइंटमेंट बुक करू शकता: ${bookingUrl}`;
      }
      return `Book your appointment at ${clinicName}: ${bookingUrl}`;
    }

    case "HUMAN_HANDOVER": {
      const phoneSuffix = phone ? ` (${phone})` : "";
      if (lang === "hi") {
        return `बिल्कुल — मैंने आपका संदेश ${clinicName} की टीम को भेज दिया है। वे जल्द ही आपसे संपर्क करेंगे${phoneSuffix}।`;
      }
      if (lang === "mr") {
        return `नक्कीच — मी तुमचा संदेश ${clinicName} च्या टीमकडे पाठवला आहे. ते लवकरच तुमच्याशी संपर्क साधतील${phoneSuffix}.`;
      }
      return `Of course — I have flagged your message for the ${clinicName} team. Someone will reply shortly${phoneSuffix}.`;
    }
  }
}

export function matchDeterministicClinicFaq(
  message: string,
  ctx: ClinicFaqContext = {}
): ClinicFaqResult {
  if (typeof message !== "string") {
    return { matched: false };
  }

  const trimmed = message.trim();
  if (!trimmed) {
    return { matched: false };
  }

  // Bound input length for predictable zero-LLM latency and safety
  const bounded =
    trimmed.length > MAX_FAQ_INPUT_LENGTH
      ? trimmed.slice(0, MAX_FAQ_INPUT_LENGTH)
      : trimmed;

  const normalized = ` ${bounded.toLowerCase()} `;

  // Never intercept clinical / symptom / emergency messages
  if (containsAny(normalized, CLINICAL_KEYWORDS)) {
    return { matched: false };
  }

  const lang = detectLanguage(normalized);

  for (let i = 0; i < INTENT_PATTERNS.length; i++) {
    const entry = INTENT_PATTERNS[i];
    if (containsAny(normalized, entry.keywords)) {
      return {
        matched: true,
        intent: entry.intent,
        reply: buildReply(entry.intent, lang, ctx),
      };
    }
  }

  return { matched: false };
}
