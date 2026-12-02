import type { VehicleCategoryKey} from '@lt/vehicles/vehicles.types';

export const FUEL_TYPES = [
  { label: "Бензин", value: "бензин" },
  { label: "Дизель", value: "дизель" },
  { label: "Електро", value: "електро" },
  { label: "Гібрид", value: "гібрид" },
] as const;

export const TRANSMISSIONS = [
  { label: "Механіка", value: "механіка" },
  { label: "Автомат", value: "автомат" },
  { label: "Варіатор", value: "варіатор" },
] as const;

export const VEHICLE_CATEGORY_NAMES = {
  buses: "Автобуси",
  cars: "Легкові",
  trucks: "Вантажні",
  motorcycles: "Мотоцикли",
  special: "Спецтехніка",
  trailers: "Причіпи",
} as const;

export const VEHICLE_CATEGORY_ORDER: readonly VehicleCategoryKey[] = [
  "cars",
  "trucks",
  "buses",
  "motorcycles",
  "trailers",
  "special",
];
