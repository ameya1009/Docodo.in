/**
 * Safely serializes structured JSON-LD data for embedding inside
 * `<script type="application/ld+json">` tags, preventing `</script>` breakout XSS.
 */
export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
