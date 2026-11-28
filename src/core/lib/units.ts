/** Weights are always stored in kilograms and converted only for display. */
export type WeightUnit = 'kg' | 'lb';

export const KG_PER_LB = 0.45359237;

export function kgToLb(kg: number): number {
  return kg / KG_PER_LB;
}

export function lbToKg(lb: number): number {
  return lb * KG_PER_LB;
}

/** Converts a stored kilogram value to the display unit. */
export function fromKg(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? kg : kgToLb(kg);
}

/** Converts a value entered in the display unit to kilograms for storage. */
export function toKg(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : lbToKg(value);
}

/** Formats a stored kilogram value, e.g. "102.5 kg" or "225 lb" (max 1 decimal place). */
export function formatWeight(kg: number, unit: WeightUnit, locale = 'en-GB'): string {
  const value = fromKg(kg, unit);
  const formatted = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);
  return `${formatted} ${unit}`;
}
