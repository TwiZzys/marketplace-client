import type {
  FUEL_TYPES,
  TRANSMISSIONS,
  VEHICLE_CATEGORY_NAMES,
} from '@consts/vehicles/vehicles.constants';

export type FuelType = (typeof FUEL_TYPES)[number]['value'];
export type TransmissionType = (typeof TRANSMISSIONS)[number]['value'];
export type VehicleCategoryKey = keyof typeof VEHICLE_CATEGORY_NAMES;

export interface VinInfo {
  code: string | null;
  status: string;
  vinCheckedAt: string | null;
  carfaxUrl: string | null;
  accidents: number;
  theftRecord: boolean;
}

export interface Vehicle {
  id: string;
  category: string;
  sub_category: string | null;
  brand: string;
  model: string;
  trim: string | null;
  year: number;
  is_new: boolean;
  price: number;
  currency: string;
  city: string;
  region: string;
  country_code: string | null;
  plate_number: string | null;
  created_at: string;
  updated_at: string | null;
  is_active: boolean;
  views_count: number;
  vin_info: VinInfo | null;
  mileage: number;
  engine_volume: number | null;
  battery_range: number | null;
  fuel_type: FuelType | string | null;
  transmission: TransmissionType | string | null;
  drive_train: string | null;
  color: string | null;
  is_imported: boolean;
  is_customs_cleared: boolean;
  description: string | null;
  features: readonly string[];
  images: readonly string[];
  seller_id: string;
}

export interface VehicleYearBounds {
  minYear?: number;
  maxYear?: number;
}
