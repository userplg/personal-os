import type { Course, MealSlot, Unit } from '@/core/db';

export const SLOT_LABELS: Record<MealSlot, string> = {
  lunch: 'Lunch',
  dinner: 'Dinner',
};

export const COURSE_LABELS: Record<Course, string> = {
  main: 'Main',
  dessert: 'Dessert',
};

export const COURSE_PLURALS: Record<Course, string> = {
  main: 'Mains',
  dessert: 'Desserts',
};

/** Unit picker options; '' means "no unit" (a count, e.g. 2 onions). */
export const UNIT_OPTIONS: { value: Unit | ''; label: string }[] = [
  { value: '', label: '–' },
  { value: 'g', label: 'g' },
  { value: 'kg', label: 'kg' },
  { value: 'ml', label: 'ml' },
  { value: 'l', label: 'l' },
  { value: 'tsp', label: 'tsp' },
  { value: 'tbsp', label: 'tbsp' },
];
