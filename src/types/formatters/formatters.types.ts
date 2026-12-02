export interface ImageFormatterOptions {
  fallback?: string;
  strict?: boolean;
  urlKeys?: readonly string[];
  allowedExtensions?: readonly string[];
  ensureLeadingSlash?: boolean;
}

export interface NumberFormatterOptions {
  fallback?: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  separator?: string;
  groupThousands?: boolean;
  allowZero?: boolean;
}
