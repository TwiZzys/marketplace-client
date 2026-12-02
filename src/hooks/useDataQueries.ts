import type { Part, Vehicle, VinInfo } from '@lt/';
import { useQuery } from '@tanstack/react-query';
import { parseNumericValue } from '@utils/formatters/numberFormatter';
import { normalizeText } from '@utils/formatters/textFormatter';

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

const VEHICLES_STALE_TIME_MS = 1000 * 60 * 5;
const PARTS_STALE_TIME_MS = 1000 * 60 * 5;

type NumericInput = number | string | null | undefined;

interface ApiListResponse<T> {
  data?: T[];
}

const toNumberOrDefault = (value: unknown, fallback = 0): number =>
  parseNumericValue(value as NumericInput) ?? fallback;

const toNullableNumber = (value: unknown): number | null =>
  parseNumericValue(value as NumericInput);

const toNullableText = (value: unknown): string | null => {
  if (typeof value !== 'string') {
    return null;
  }
  const normalized = normalizeText(value);
  return normalized || null;
};

const toBoolean = (value: unknown, fallback = false): boolean => {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'number') {
    return value === 1;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') {
      return true;
    }
    if (normalized === 'false' || normalized === '0' || normalized === '') {
      return false;
    }
  }
  return fallback;
};

const toStringArray = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value
      .map((item) => normalizeText(String(item ?? '')))
      .filter(Boolean);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return [];
    }
    try {
      const parsed: unknown = JSON.parse(trimmed);
      return Array.isArray(parsed)
        ? parsed
          .map((item) => normalizeText(String(item ?? '')))
          .filter(Boolean)
        : [];
    } catch {
      return [];
    }
  }
  return [];
};

const toVinInfo = (value: unknown): VinInfo | null => {
  let source: unknown = value;
  if (typeof source === 'string') {
    const trimmed = source.trim();
    if (!trimmed) {
      return null;
    }
    try {
      source = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }

  if (!source || typeof source !== 'object') {
    return null;
  }

  const raw = source as Record<string, unknown>;
  return {
    code: toNullableText(raw.code),
    status: normalizeText(String(raw.status ?? 'unknown')) || 'unknown',
    vinCheckedAt: toNullableText(raw.vinCheckedAt),
    carfaxUrl: toNullableText(raw.carfaxUrl),
    accidents: toNumberOrDefault(raw.accidents, 0),
    theftRecord: toBoolean(raw.theftRecord, false),
  };
};

const extractItems = <T>(json: ApiListResponse<T> | T[]): T[] => {
  if (Array.isArray(json)) {
    return json;
  }
  return Array.isArray(json.data) ? json.data : [];
};

const normalizeVehicle = (raw: Record<string, unknown>): Vehicle => ({
  id: String(raw.id ?? ''),
  category: normalizeText(String(raw.category ?? '')),
  sub_category: toNullableText(raw.sub_category),
  brand: normalizeText(String(raw.brand ?? '')),
  model: normalizeText(String(raw.model ?? '')),
  trim: toNullableText(raw.trim),
  year: toNumberOrDefault(raw.year, 0),
  is_new: toBoolean(raw.is_new, false),
  price: toNumberOrDefault(raw.price, 0),
  currency: normalizeText(String(raw.currency ?? 'USD')) || 'USD',
  city: normalizeText(String(raw.city ?? '')),
  region: normalizeText(String(raw.region ?? '')),
  country_code: toNullableText(raw.country_code),
  plate_number: toNullableText(raw.plate_number),
  created_at: String(raw.created_at ?? ''),
  updated_at: toNullableText(raw.updated_at),
  is_active: toBoolean(raw.is_active, true),
  views_count: toNumberOrDefault(raw.views_count, 0),
  vin_info: toVinInfo(raw.vin_info),
  mileage: toNumberOrDefault(raw.mileage, 0),
  engine_volume: toNullableNumber(raw.engine_volume),
  battery_range: toNullableNumber(raw.battery_range),
  fuel_type: toNullableText(raw.fuel_type),
  transmission: toNullableText(raw.transmission),
  drive_train: toNullableText(raw.drive_train),
  color: toNullableText(raw.color),
  is_imported: toBoolean(raw.is_imported, false),
  is_customs_cleared: toBoolean(raw.is_customs_cleared, false),
  description: toNullableText(raw.description),
  features: toStringArray(raw.features),
  images: toStringArray(raw.images),
  seller_id: String(raw.seller_id ?? ''),
});

const normalizePart = (raw: Record<string, unknown>): Part => ({
  id: String(raw.id ?? ''),
  category: normalizeText(String(raw.category ?? '')),
  target_category: normalizeText(String(raw.target_category ?? '')),
  sub_category: normalizeText(String(raw.sub_category ?? '')),
  brand: normalizeText(String(raw.brand ?? '')),
  model: normalizeText(String(raw.model ?? '')),
  part_number: normalizeText(String(raw.part_number ?? '')),
  compatibility: toNullableText(raw.compatibility),
  year: toNullableNumber(raw.year),
  is_new: toBoolean(raw.is_new, false),
  price: toNumberOrDefault(raw.price, 0),
  currency: normalizeText(String(raw.currency ?? 'USD')) || 'USD',
  city: normalizeText(String(raw.city ?? '')),
  region: normalizeText(String(raw.region ?? '')),
  created_at: String(raw.created_at ?? ''),
  is_active: toBoolean(raw.is_active, true),
  views_count: toNumberOrDefault(raw.views_count, 0),
  is_imported: toBoolean(raw.is_imported, false),
  is_customs_cleared: toBoolean(raw.is_customs_cleared, false),
  description: toNullableText(raw.description),
  features: toStringArray(raw.features),
  images: toStringArray(raw.images),
  seller_id: String(raw.seller_id ?? ''),
});

const fetchVehicles = async (): Promise<Vehicle[]> => {
  const res = await fetch(`${API_BASE_URL}/api/vehicles`);
  if (!res.ok) {
    throw new Error(`Помилка завантаження транспорту (${res.status})`);
  }
  const json = (await res.json()) as ApiListResponse<Record<string, unknown>>;
  return extractItems(json).map(normalizeVehicle);
};

const fetchParts = async (): Promise<Part[]> => {
  const res = await fetch(`${API_BASE_URL}/api/parts`);
  if (!res.ok) {
    throw new Error(`Помилка завантаження запчастин (${res.status})`);
  }
  const json = (await res.json()) as ApiListResponse<Record<string, unknown>>;
  return extractItems(json).map(normalizePart);
};

export function useVehicles() {
  return useQuery({
    queryKey: ['vehicles'],
    queryFn: fetchVehicles,
    staleTime: VEHICLES_STALE_TIME_MS,
  });
}

export function useParts() {
  return useQuery({
    queryKey: ['parts'],
    queryFn: fetchParts,
    staleTime: PARTS_STALE_TIME_MS,
  });
}
