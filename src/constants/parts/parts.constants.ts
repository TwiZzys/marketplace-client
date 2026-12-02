import type { PartCategoryKey } from '@lt/parts';

export const PART_CATEGORY_NAMES = {
	engine: 'Двигун',
	suspension: 'Підвіска',
	brakes: 'Гальмівна система',
	transmission: 'Трансмісія',
	filters: 'Фільтри',
	exhaust: 'Вихлопна система',
} as const;

export const PART_CATEGORY_ORDER: readonly PartCategoryKey[] = [
	'engine',
	'suspension',
	'brakes',
	'transmission',
	'filters',
	'exhaust',
];
