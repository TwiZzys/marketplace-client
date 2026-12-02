export function normalizeText(value: string | null | undefined): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim().replace(/\s+/g, " ");
}

export function formatText(
  value: string | null | undefined,
  fallback = "—"
): string {
  const normalized = normalizeText(value);
  return normalized || fallback;
}

export function truncateText(
  value: string | null | undefined,
  maxLength: number,
  ellipsis = "…"
): string {
  const normalized = normalizeText(value);
  if (!normalized || maxLength <= 0) {
    return "";
  }
  if (normalized.length <= maxLength) {
    return normalized;
  }
  const sliceLength = Math.max(0, maxLength - ellipsis.length);
  return `${normalized.slice(0, sliceLength).trimEnd()}${ellipsis}`;
}
