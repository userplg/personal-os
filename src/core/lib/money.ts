/** Money is stored as integer minor units (pence) to avoid floating-point errors. */
export const CURRENCIES = ['GBP', 'EUR', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

export function formatMoney(minorUnits: number, currency: Currency, locale = 'en-GB'): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(minorUnits / 100);
}

/** Converts a major-unit amount (e.g. 12.34) to minor units (1234), rounding to the nearest unit. */
export function toMinorUnits(major: number): number {
  return Math.round(major * 100);
}
