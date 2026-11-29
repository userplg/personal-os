import { useLiveQuery } from 'dexie-react-hooks';
import { db, MEAL_SLOTS } from '@/core/db';
import { startOfWeek, type LocalDate, type WeekStart } from '@/core/lib/dates';
import type { TodaySummary } from '@/core/lib/today';
import { loadWeekPlan, mealKey, type WeekPlan } from './data/plan';
import { loadShoppingList, type ShoppingList } from './data/shopping';
import { SLOT_LABELS } from './labels';

/** The food card on Home: today's lunch and dinner, and what's left to buy. */
export function summariseFoodToday(
  plan: WeekPlan,
  shopping: Pick<ShoppingList, 'total' | 'checkedCount'>,
  today: LocalDate,
): TodaySummary {
  const lines = MEAL_SLOTS.map((slot) => {
    const main = plan.meals.get(mealKey(today, slot, 'main'));
    const dessert = plan.meals.get(mealKey(today, slot, 'dessert'));
    const value = [main?.label, dessert?.label].filter(Boolean).join(' + ');
    return { label: SLOT_LABELS[slot], value: value || 'Not planned', planned: !!value };
  });
  const planned = lines.filter((line) => line.planned).length;
  const toBuy = shopping.total - shopping.checkedCount;

  return {
    headline:
      planned === 0
        ? 'No meals planned today'
        : planned === lines.length
          ? "Today's meals are planned"
          : `${planned} of ${lines.length} meals planned`,
    detail: toBuy > 0 ? `${toBuy} ${toBuy === 1 ? 'item' : 'items'} left to buy this week` : null,
    lines: lines.map(({ label, value }) => ({ label, value })),
    to: '/food',
    action: planned === lines.length ? 'Open' : 'Plan',
  };
}

/** Live version of {@link summariseFoodToday}; undefined while loading. */
export function useFoodToday(today: LocalDate, weekStart: WeekStart): TodaySummary | undefined {
  return useLiveQuery(async () => {
    const week = startOfWeek(today, weekStart);
    const [plan, shopping] = await Promise.all([
      loadWeekPlan(db, week),
      loadShoppingList(db, week),
    ]);
    return summariseFoodToday(plan, shopping, today);
  }, [today, weekStart]);
}
