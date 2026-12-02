import type { PART_CATEGORY_NAMES } from '@consts/parts';

export type PartCategoryKey = keyof typeof PART_CATEGORY_NAMES;

export interface Part {
  id: string;
  category: string;
  target_category: string;
  sub_category: string;
  brand: string;
  model: string;
  part_number: string;
  compatibility: string | null;
  year: number | null;
  is_new: boolean;
  price: number;
  currency: string;
  city: string;
  region: string;
  created_at: string;
  is_active: boolean;
  views_count: number;
  is_imported: boolean;
  is_customs_cleared: boolean;
  description: string | null;
  features: readonly string[];
  images: readonly string[];
  seller_id: string;
}
