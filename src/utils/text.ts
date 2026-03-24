export function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function extractKeywords(value: string): string[] {
  return Array.from(
    new Set(
      normalizeWhitespace(value)
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(" ")
        .map((token) => token.trim())
        .filter((token) => token.length >= 3),
    ),
  );
}
