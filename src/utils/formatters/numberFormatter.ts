import type { NumberFormatterOptions } from '@/types/formatters';

const DEFAULT_FALLBACK = '—';

function groupIntegerPart(intPart: string, separator: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/**
 * Приводить значення до скінченного числа або повертає `null`, якщо воно невалідне/порожнє.
 */
export function parseNumericValue(
  value: number | string | null | undefined,
): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  const compact = value.trim().replace(/\s+/g, '');
  if (!compact) {
    return null;
  }

  const lastComma = compact.lastIndexOf(',');
  const lastDot = compact.lastIndexOf('.');

  let normalized = compact;
  if (lastComma !== -1 && lastDot !== -1) {
    normalized =
      lastComma > lastDot
        ? compact.replace(/\./g, '').replace(',', '.')
        : compact.replace(/,/g, '');
  } else if (lastComma !== -1) {
    normalized = compact.replace(',', '.');
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Перевіряє, чи є число невалідним або неприйнятним з урахуванням `allowZero`.
 */
export function isInvalidNumber(
  value: number | string | null | undefined,
  allowZero = false,
): boolean {
  const numericValue = parseNumericValue(value);

  if (numericValue === null) {
    return true;
  }

  if (numericValue === 0) {
    return !allowZero;
  }

  return numericValue < 0;
}

export function formatNumber(
  value: number | string | null | undefined,
  options: NumberFormatterOptions = {},
): string {
  const {
    fallback = DEFAULT_FALLBACK,
    prefix = '',
    suffix = '',
    decimals,
    separator = ' ',
    groupThousands = true,
    allowZero = true,
  } = options;

  const numericValue = parseNumericValue(value);

  if (numericValue === null) {
    return fallback;
  }

  if (numericValue === 0 && !allowZero) {
    return fallback;
  }

  const fixedStr =
    typeof decimals === 'number'
      ? numericValue.toFixed(Math.max(0, decimals))
      : String(numericValue);

  const [rawInt, rawFrac] = fixedStr.split('.');
  const isNegative = rawInt.startsWith('-');
  const cleanInt = isNegative ? rawInt.slice(1) : rawInt;
  const formattedInt = groupThousands
    ? groupIntegerPart(cleanInt, separator)
    : cleanInt;

  const sign = isNegative ? '-' : '';
  const formattedNumber = rawFrac
    ? `${sign}${formattedInt}.${rawFrac}`
    : `${sign}${formattedInt}`;

  return `${prefix}${formattedNumber}${suffix}`;
}
