import type {THEME} from "@consts/theme/theme.constants";

export type ThemeType = (typeof THEME)[keyof typeof THEME];
