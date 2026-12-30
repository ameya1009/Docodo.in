/**
 * Validates that a callback/redirect target is strictly a safe single-slash
 * relative path on the same origin. Prevents open-redirect attacks via
 * `https://evil.com`, `//evil.com`, `/\evil.com`, or scheme-prefixed values.
 */
export function safeCallbackPath(
  raw: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  // Reject control characters and backslashes
  if (/[\u0000-\u001f\u007f\\]/.test(trimmed)) return fallback;

  // Must start with a single "/" and NOT "//" or "/\"
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }

  // Reject any protocol colon before the first path slash (defense in depth)
  const colonIdx = trimmed.indexOf(":");
  const slashIdx = trimmed.indexOf("/", 1);
  if (colonIdx !== -1 && (slashIdx === -1 || colonIdx < slashIdx)) {
    return fallback;
  }

  // Final origin sanity check against canonical host
  try {
    const parsed = new URL(trimmed, "https://docodo.in");
    if (parsed.origin !== "https://docodo.in") {
      return fallback;
    }
    const result = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    if (!result.startsWith("/") || result.startsWith("//") || result.startsWith("/\\")) {
      return fallback;
    }
    return result;
  } catch {
    return fallback;
  }
}
