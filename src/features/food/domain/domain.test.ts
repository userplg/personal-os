import { describe, expect, it } from 'vitest';
import {
  buildShoppingList,
  formatMinutes,
  formatQuantity,
  guessAisle,
  ingredientKey,
  joinNameAndNote,
  splitNameAndNote,
  scaleQuantity,
  sumAmounts,
  tidyIngredientName,
  weekDates,
  weekRangeLabel,
  type PlannedIngredient,
} from '.';

describe('units', () => {
  it('formats single amounts as entered', () => {
    expect(formatQuantity(500, 'g')).toBe('500 g');
    expect(formatQuantity(1.5, 'kg')).toBe('1.5 kg');
    expect(formatQuantity(2, 'pcs')).toBe('2');
    expect(formatQuantity(2, null)).toBe('2');
    expect(formatQuantity(null, 'g')).toBe('');
  });

  it('adds up amounts within a family and picks a readable unit', () => {
    expect(
      sumAmounts([
        { quantity: 600, unit: 'g' },
        { quantity: 0.5, unit: 'kg' },
      ]),
    ).toBe('1.1 kg');
    expect(
      sumAmounts([
        { quantity: 250, unit: 'ml' },
        { quantity: 250, unit: 'ml' },
      ]),
    ).toBe('500 ml');
    expect(
      sumAmounts([
        { quantity: 1, unit: 'l' },
        { quantity: 500, unit: 'ml' },
      ]),
    ).toBe('1.5 l');
    expect(
      sumAmounts([
        { quantity: 1, unit: 'tbsp' },
        { quantity: 3, unit: 'tsp' },
      ]),
    ).toBe('2 tbsp');
    expect(
      sumAmounts([
        { quantity: 1, unit: 'tsp' },
        { quantity: 1, unit: 'tsp' },
      ]),
    ).toBe('2 tsp');
    expect(
      sumAmounts([
        { quantity: 2, unit: 'pcs' },
        { quantity: 1, unit: 'pcs' },
      ]),
    ).toBe('3');
  });

  it('keeps different families separate', () => {
    expect(
      sumAmounts([
        { quantity: 100, unit: 'ml' },
        { quantity: 2, unit: 'tbsp' },
      ]),
    ).toBe('100 ml + 2 tbsp');
    expect(sumAmounts([])).toBe('');
  });

  it('scales amounts by servings', () => {
    expect(scaleQuantity(400, 4, 1)).toBe(100);
    expect(scaleQuantity(100, 1, 5)).toBe(500);
    expect(scaleQuantity(null, 4, 2)).toBeNull();
    expect(scaleQuantity(100, 0, 2)).toBe(100);
  });
});

describe('guessAisle', () => {
  it.each([
    ['Chicken breast', 'meat_fish'],
    ['Red onions', 'produce'],
    ['Cherry tomatoes', 'produce'],
    ['Chopped tomatoes', 'pantry'],
    ['Coconut milk', 'pantry'],
    ['Semi-skimmed milk', 'dairy_eggs'],
    ['Free-range eggs', 'dairy_eggs'],
    ['Chicken stock', 'pantry'],
    ['Black pepper', 'spices'],
    ['Red pepper', 'produce'],
    ['Smoked paprika', 'spices'],
    ['Frozen peas', 'frozen'],
    ['Basmati rice', 'pantry'],
    ['Wholemeal wraps', 'bakery'],
    ['Butternut squash', 'produce'],
    ['Green beans', 'produce'],
    ['Salted butter', 'dairy_eggs'],
    ['Blueberries', 'produce'],
    ['Orange juice', 'drinks'],
    ['Kitchen roll thing', 'bakery'],
    ['Tofu', 'other'],
  ])('%s → %s', (name, aisle) => {
    expect(guessAisle(name)).toBe(aisle);
  });
});

describe('buildShoppingList', () => {
  const line = (
    ingredientId: string,
    name: string,
    quantity: number | null,
    unit: PlannedIngredient['unit'],
    recipeTitle: string,
    aisle: PlannedIngredient['aisle'] = 'other',
  ): PlannedIngredient => ({ ingredientId, name, aisle, quantity, unit, recipeTitle });

  it('combines the same ingredient across recipes and groups by section', () => {
    const sections = buildShoppingList([
      line('chicken', 'Chicken breast', 250, 'g', 'Curry', 'meat_fish'),
      line('chicken', 'Chicken breast', 250, 'g', 'Fajitas', 'meat_fish'),
      line('onion', 'Onion', 1, 'pcs', 'Curry', 'produce'),
      line('onion', 'Onion', 2, 'pcs', 'Fajitas', 'produce'),
      line('salt', 'Salt', null, null, 'Curry', 'spices'),
      line('garlic', 'Garlic', 2, 'pcs', 'Curry', 'produce'),
    ]);

    expect(sections.map((s) => s.aisle)).toEqual(['produce', 'meat_fish', 'spices']);
    expect(sections[0]!.lines.map((l) => [l.name, l.amountText])).toEqual([
      ['Garlic', '2'],
      ['Onion', '3'],
    ]);
    expect(sections[1]!.lines[0]).toMatchObject({
      amountText: '500 g',
      recipes: ['Curry', 'Fajitas'],
      includesUnmeasured: false,
    });
    expect(sections[2]!.lines[0]).toMatchObject({ amountText: '', includesUnmeasured: true });
  });

  it('lists a recipe once even if it is planned several times', () => {
    const [section] = buildShoppingList([
      line('oats', 'Oats', 50, 'g', 'Porridge'),
      line('oats', 'Oats', 50, 'g', 'Porridge'),
    ]);
    expect(section!.lines[0]).toMatchObject({ amountText: '100 g', recipes: ['Porridge'] });
  });

  it('returns no sections for an empty plan', () => {
    expect(buildShoppingList([])).toEqual([]);
  });
});

describe('week and text helpers', () => {
  it('lists the 7 days of a week', () => {
    const days = weekDates('2026-11-23');
    expect(days).toHaveLength(7);
    expect(days[0]).toBe('2026-11-23');
    expect(days[6]).toBe('2026-11-29');
  });

  it('labels week ranges', () => {
    expect(weekRangeLabel('2026-11-23')).toBe('23 – 29 Nov');
    expect(weekRangeLabel('2026-11-30')).toBe('30 Nov – 6 Dec');
  });

  it('formats cooking times', () => {
    expect(formatMinutes(25)).toBe('25 min');
    expect(formatMinutes(60)).toBe('1 h');
    expect(formatMinutes(70)).toBe('1 h 10 min');
    expect(formatMinutes(null)).toBeNull();
    expect(formatMinutes(0)).toBeNull();
  });

  it('normalises and tidies ingredient names', () => {
    expect(ingredientKey('  Chicken   Breast ')).toBe('chicken breast');
    expect(tidyIngredientName('  chicken   breast ')).toBe('Chicken breast');
  });
});

describe('ingredient text', () => {
  it('splits the name from a preparation note at the first comma', () => {
    expect(splitNameAndNote(' Chicken breast , diced ')).toEqual({
      name: 'Chicken breast',
      note: 'diced',
    });
    expect(splitNameAndNote('Tomatoes, chopped, deseeded')).toEqual({
      name: 'Tomatoes',
      note: 'chopped, deseeded',
    });
    expect(splitNameAndNote('Onion')).toEqual({ name: 'Onion', note: null });
    expect(splitNameAndNote('Onion,  ')).toEqual({ name: 'Onion', note: null });
  });

  it('joins them back for editing', () => {
    expect(joinNameAndNote('Chicken breast', 'diced')).toBe('Chicken breast, diced');
    expect(joinNameAndNote('Onion', null)).toBe('Onion');
  });
});
