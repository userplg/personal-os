import { describe, expect, it } from 'vitest';
import type { Course, MealPlanEntryRecord, MealSlot } from '@/core/db';
import { mealKey, type PlannedMeal, type WeekPlan } from './data/plan';
import { summariseFoodToday } from './today';

const TODAY = '2026-11-29';

function plan(entries: [MealSlot, Course, string][]): WeekPlan {
  const meals = new Map<string, PlannedMeal>();
  for (const [slot, course, label] of entries) {
    meals.set(mealKey(TODAY, slot, course), {
      entry: {} as MealPlanEntryRecord,
      recipe: null,
      label,
    });
  }
  return { weekStart: '2026-11-23', days: [], meals };
}

describe('food today summary', () => {
  it('lists lunch and dinner, with desserts', () => {
    const result = summariseFoodToday(
      plan([
        ['lunch', 'main', 'Soup'],
        ['dinner', 'main', 'Curry'],
        ['dinner', 'dessert', 'Crumble'],
      ]),
      { total: 10, checkedCount: 7 },
      TODAY,
    );
    expect(result.headline).toBe("Today's meals are planned");
    expect(result.lines).toEqual([
      { label: 'Lunch', value: 'Soup' },
      { label: 'Dinner', value: 'Curry + Crumble' },
    ]);
    expect(result.detail).toBe('3 items left to buy this week');
    expect(result.action).toBe('Open');
  });

  it('says what is missing', () => {
    const one = summariseFoodToday(
      plan([['dinner', 'main', 'Curry']]),
      { total: 0, checkedCount: 0 },
      TODAY,
    );
    expect(one.headline).toBe('1 of 2 meals planned');
    expect(one.lines?.[0]).toEqual({ label: 'Lunch', value: 'Not planned' });
    expect(one.detail).toBeNull();
    expect(summariseFoodToday(plan([]), { total: 1, checkedCount: 0 }, TODAY).headline).toBe(
      'No meals planned today',
    );
  });
});
