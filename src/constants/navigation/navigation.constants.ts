import type {NavItem} from '@lt/navigation';

export const NAVIGATION_ITEMS: readonly NavItem[] = [
  {
    to: "/",
    label: "Головна",
  },
  {
    key: "vehicles",
    label: "Транспорт",
    basePath: "/vehicles",
    dynamicSource: "vehicles",
  },
  {
    key: "parts",
    label: "Запчастини",
    basePath: "/parts",
    dynamicSource: "parts",
  },
  {
    key: "service",
    label: "Сервіс",
    basePath: "/service",
    children: [
      { to: "/service/diagnostics", label: "Діагностика" },
      { to: "/service/repair", label: "Ремонт" },
      { to: "/service/maintenance", label: "ТО та обслуговування" },
      { to: "/service/tire-fitting", label: "Шиномонтаж" },
    ],
  },
  {
    key: "dealers",
    to: "/dealers",
    label: "Дилери",
  },
  {
    key: "supports",
    to: "/supports",
    label: "Підтримка",
  },
];
