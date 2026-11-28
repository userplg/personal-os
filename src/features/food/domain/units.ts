/**
 * Ingredient units. Amounts are added up within a "family" (all masses, all
 * volumes…) using a base unit, then shown in the most readable unit.
 */

export type Unit = 'g' | 'kg' | 'ml' | 'l' | 'tsp' | 'tbsp' | 'pcs';
export type UnitFamily = 'mass' | 'volume' | 'spoon' | 'count';

interface UnitInfo {
  family: UnitFamily;
  /** How many base units one of this unit is (g for mass, ml for volume, tsp for spoons). */
  toBase: number;
  label: string;
}

export const UNIT_INFO: Record<Unit, UnitInfo> = {
  g: { family: 'mass', toBase: 1, label: 'g' },
  kg: { family: 'mass', toBase: 1000, label: 'kg' },
  ml: { family: 'volume', toBase: 1, label: 'ml' },
  l: { family: 'volume', toBase: 1000, label: 'l' },
  tsp: { family: 'spoon', toBase: 1, label: 'tsp' },
  tbsp: { family: 'spoon', toBase: 3, label: 'tbsp' },
  pcs: { family: 'count', toBase: 1, label: 'pcs' },
};

/** Display order of families when an ingredient has amounts in several. */
const FAMILY_ORDER: UnitFamily[] = ['mass', 'volume', 'count', 'spoon'];

const numberFormat = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });

function format(value: number): string {
  return numberFormat.format(Math.round(value * 100) / 100);
}

export function toBaseAmount(quantity: number, unit: Unit): { family: UnitFamily; base: number } {
  const info = UNIT_INFO[unit];
  return { family: info.family, base: quantity * info.toBase };
}

/** "1.5 kg", "250 g", "2 tbsp", "1 tsp", "3" (pieces). */
export function formatBaseAmount(base: number, family: UnitFamily): string {
  switch (family) {
    case 'mass':
      return base >= 1000 ? `${format(base / 1000)} kg` : `${format(base)} g`;
    case 'volume':
      return base >= 1000 ? `${format(base / 1000)} l` : `${format(base)} ml`;
    case 'spoon':
      // Whole tablespoons read best; anything else stays in teaspoons.
      return base >= 3 && Math.abs(base / 3 - Math.round(base / 3)) < 1e-9
        ? `${format(base / 3)} tbsp`
        : `${format(base)} tsp`;
    case 'count':
      return format(base);
  }
}

/** Formats a single recipe amount as entered, e.g. "500 g", "2 tbsp", "3". */
export function formatQuantity(quantity: number | null, unit: Unit | null): string {
  if (quantity === null) return '';
  if (unit === null || unit === 'pcs') return format(quantity);
  return `${format(quantity)} ${UNIT_INFO[unit].label}`;
}

/** Sums amounts per family and formats them: "500 g + 2 tbsp". */
export function sumAmounts(amounts: readonly { quantity: number; unit: Unit }[]): string {
  const totals = new Map<UnitFamily, number>();
  for (const { quantity, unit } of amounts) {
    const { family, base } = toBaseAmount(quantity, unit);
    totals.set(family, (totals.get(family) ?? 0) + base);
  }
  return FAMILY_ORDER.filter((family) => totals.has(family))
    .map((family) => formatBaseAmount(totals.get(family)!, family))
    .join(' + ');
}

/** Scales a recipe amount from the servings it was written for to the servings planned. */
export function scaleQuantity(
  quantity: number | null,
  recipeServings: number,
  targetServings: number,
): number | null {
  if (quantity === null) return null;
  if (recipeServings <= 0) return quantity;
  return (quantity * targetServings) / recipeServings;
}
