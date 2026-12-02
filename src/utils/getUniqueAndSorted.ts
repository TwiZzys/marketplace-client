export function getUniqueAndSorted(
  values: readonly (string | null | undefined)[] | null | undefined,
  locale = "uk"
): string[] {
  if (!Array.isArray(values) || values.length === 0) {
    return [];
  }

  const uniqueMap = new Map<string, string>();

  for (const raw of values) {
    if (typeof raw !== "string") {
      continue;
    }
    const cleaned = raw.trim().replace(/\s+/g, " ");
    if (!cleaned) {
      continue;
    }
    const key = cleaned.toLocaleLowerCase(locale);
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, cleaned);
    }
  }

  return Array.from(uniqueMap.values()).sort((a, b) =>
    a.localeCompare(b, locale, { sensitivity: "base" })
  );
}
