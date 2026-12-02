import type { ImageFormatterOptions } from "@/types/formatters";

export const DEFAULT_IMAGE_FALLBACK = "/assets/images/no-image-placeholder.svg";

const DEFAULT_URL_KEYS = [
  "url",
  "src",
  "path",
  "image",
  "imageUrl",
  "link",
] as const;

const ALLOWED_RELATIVE_PREFIXES = [
  "/",
  "assets/",
  "images/",
  "media/",
  "public/",
] as const;

const extractUrl = (
  item: unknown,
  urlKeys: readonly string[] = DEFAULT_URL_KEYS
): string | null => {
  if (typeof item === "string") {
    return item;
  }

  if (item !== null && typeof item === "object") {
    const record = item as Record<string, unknown>;
    for (const key of urlKeys) {
      if (key in record && typeof record[key] === "string") {
        return record[key];
      }
    }
  }

  return null;
};

const isValidImageCandidate = (
  value: unknown,
  options: Pick<ImageFormatterOptions, "strict" | "allowedExtensions">
): value is string => {
  if (typeof value !== "string") {
    return false;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return false;
  }

  const lower = trimmed.toLowerCase();
  if (
    lower === "null" ||
    lower === "undefined" ||
    lower === "nan" ||
    lower === "[object object]"
  ) {
    return false;
  }

  if (trimmed.startsWith("data:image/") || trimmed.startsWith("blob:")) {
    return true;
  }

  const hasAllowedSchemeOrPrefix =
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    ALLOWED_RELATIVE_PREFIXES.some((prefix) => trimmed.startsWith(prefix));

  if (!hasAllowedSchemeOrPrefix) {
    return false;
  }

  if (
    options.strict &&
    (trimmed.startsWith("http://") || trimmed.startsWith("https://"))
  ) {
    try {
      new URL(trimmed);
    } catch {
      return false;
    }
  }

  if (options.allowedExtensions && options.allowedExtensions.length > 0) {
    const cleanUrl = trimmed.split("?")[0].split("#")[0].toLowerCase();
    const normalizedExts = options.allowedExtensions.map((ext) =>
      ext.toLowerCase().startsWith(".") ? ext.toLowerCase() : `.${ext.toLowerCase()}`
    );
    const hasValidExt = normalizedExts.some((ext) => cleanUrl.endsWith(ext));
    if (!hasValidExt) {
      return false;
    }
  }

  return true;
};

const normalizeImagePath = (
  url: string,
  ensureLeadingSlash: boolean
): string => {
  const trimmed = url.trim();
  const isSpecialScheme =
    trimmed.startsWith("/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:");

  if (ensureLeadingSlash && !isSpecialScheme) {
    return `/${trimmed}`;
  }

  return trimmed;
};

/**
 * Нормалізує одиночне джерело зображення (рядок або об'єкт) у валідний шлях/URL або повертає `null`.
 */
export function normalizeImage(
  src: unknown,
  options: ImageFormatterOptions = {}
): string | null {
  const urlKeys = options.urlKeys ?? DEFAULT_URL_KEYS;
  const ensureLeadingSlash = options.ensureLeadingSlash ?? true;

  const extracted = extractUrl(src, urlKeys);
  if (!isValidImageCandidate(extracted, options)) {
    return null;
  }

  return normalizeImagePath(extracted, ensureLeadingSlash);
}

/**
 * Форматує одиночне джерело зображення з гарантованим fallback.
 */
export function formatImage(
  src: unknown,
  options: ImageFormatterOptions = {}
): string {
  const fallback = options.fallback ?? DEFAULT_IMAGE_FALLBACK;
  return normalizeImage(src, options) ?? fallback;
}

/**
 * Сумісний хелпер для одиночного зображення.
 */
export function resolveImageSrc(
  src: unknown,
  options: ImageFormatterOptions = {}
): string {
  return formatImage(src, options);
}

/**
 * Обирає перше валідне зображення зі списку або одиночного значення з гарантованим fallback.
 */
export function resolvePrimaryImageSrc(
  images: unknown,
  options: ImageFormatterOptions = {}
): string {
  const fallback = options.fallback ?? DEFAULT_IMAGE_FALLBACK;
  const urlKeys = options.urlKeys ?? DEFAULT_URL_KEYS;
  const ensureLeadingSlash = options.ensureLeadingSlash ?? true;

  const directNormalized = normalizeImage(images, options);
  if (directNormalized) {
    return directNormalized;
  }

  if (!Array.isArray(images) || images.length === 0) {
    return fallback;
  }

  for (const item of images) {
    const extracted = extractUrl(item, urlKeys);
    if (isValidImageCandidate(extracted, options)) {
      return normalizeImagePath(extracted, ensureLeadingSlash);
    }
  }

  return fallback;
}

/**
 * Універсальний форматер зображень (збережена назва для зворотної сумісності).
 */
export function imageFormatter(
  images: unknown,
  options: ImageFormatterOptions = {}
): string {
  return resolvePrimaryImageSrc(images, options);
}
