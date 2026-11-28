import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import styled, { css } from 'styled-components';
import { COURSES, db, MEAL_SLOTS, type Course, type MealSlot } from '@/core/db';
import { isLocalDate, type LocalDate } from '@/core/lib/dates';
import { reportError } from '@/core/monitoring';
import { Button, ListRow, ListSection, NavButton, Screen, SearchField, Stepper } from '@/ui';
import { DayChips } from '../components/DayChips';
import { useRecipes, useWeekPlan } from '../data/hooks';
import { clearMeal, mealKey, planMeal, type MealChoice } from '../data/plan';
import { formatMinutes } from '../domain';
import { COURSE_LABELS, COURSE_PLURALS, SLOT_LABELS } from '../labels';

/**
 * Choose what to eat for one course of one meal. Tick extra days to plan the
 * same thing on each (cook once, eat all week).
 * URL: /food/plan?week=…&date=…&slot=lunch|dinner&course=main|dessert
 */
export function MealPickerScreen() {
  const [params] = useSearchParams();
  const week = params.get('week');
  const date = params.get('date');
  const slot = params.get('slot') as MealSlot | null;
  const course = params.get('course') as Course | null;

  if (
    !week ||
    !date ||
    !isLocalDate(week) ||
    !isLocalDate(date) ||
    !slot ||
    !MEAL_SLOTS.includes(slot) ||
    !course ||
    !COURSES.includes(course)
  ) {
    return <Navigate to="/food" replace />;
  }
  return (
    <MealPicker
      key={`${date}|${slot}|${course}`}
      week={week}
      date={date}
      slot={slot}
      course={course}
    />
  );
}

interface MealPickerProps {
  week: LocalDate;
  date: LocalDate;
  slot: MealSlot;
  course: Course;
}

function MealPicker({ week, date, slot, course }: MealPickerProps) {
  const navigate = useNavigate();
  const plan = useWeekPlan(week);
  const recipes = useRecipes();
  const current = plan?.meals.get(mealKey(date, slot, course));
  const [days, setDays] = useState<Set<LocalDate>>(() => new Set([date]));
  const [servings, setServings] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [freeText, setFreeText] = useState('');
  const effectiveServings = servings ?? current?.entry.servings ?? 1;

  const groups = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matching = (recipes ?? []).filter((recipe) =>
      words.every((word) => recipe.title.toLowerCase().includes(word)),
    );
    // The course being planned comes first.
    const order: Course[] = course === 'main' ? ['main', 'dessert'] : ['dessert', 'main'];
    return order
      .map((c) => ({ course: c, items: matching.filter((recipe) => recipe.course === c) }))
      .filter((group) => group.items.length > 0);
  }, [recipes, query, course]);

  function toggleDay(day: LocalDate) {
    setDays((selected) => {
      const next = new Set(selected);
      if (next.has(day) && next.size > 1) next.delete(day);
      else next.add(day);
      return next;
    });
  }

  async function choose(choice: Omit<MealChoice, 'servings'>) {
    try {
      await planMeal(db, [...days], slot, course, { ...choice, servings: effectiveServings });
      void navigate(`/food?week=${week}`, { replace: true });
    } catch (error) {
      reportError(error);
    }
  }

  async function remove() {
    try {
      for (const day of days) await clearMeal(db, day, slot, course);
      void navigate(`/food?week=${week}`, { replace: true });
    } catch (error) {
      reportError(error);
    }
  }

  const title = `${SLOT_LABELS[slot]} · ${COURSE_LABELS[course]}`;
  const dayCount = days.size;

  return (
    <Screen
      title={title}
      largeTitle={false}
      backTo={`/food?week=${week}`}
      backLabel="Food"
      actions={
        <NavButton onClick={() => void navigate(`/food/recipes/new?course=${course}&fromPicker=1`)}>
          New recipe
        </NavButton>
      }
    >
      <ListSection
        header="Plan for"
        footer="Tap more days to plan the same meal on each, handy when you cook once for the week."
      >
        {plan && <DayChips days={plan.days} selected={days} onToggle={toggleDay} />}
      </ListSection>

      <ListSection>
        <ListRow
          label="Servings"
          subtitle="Ingredient amounts scale to this"
          control={
            <Stepper label="Servings" value={effectiveServings} onChange={setServings} max={20} />
          }
        />
        {current && (
          <ListRow
            label={`Planned: ${current.label}`}
            subtitle={dayCount > 1 ? `Remove from ${dayCount} days` : 'Remove from this day'}
            tone="danger"
            onClick={() => void remove()}
          />
        )}
      </ListSection>

      <SearchField value={query} onChange={setQuery} placeholder="Search recipes" />

      {recipes && recipes.length === 0 && (
        <ListSection footer="Add recipes to your book to plan them, or type a meal below.">
          <ListRow
            label="Create your first recipe"
            tone="accent"
            onClick={() => void navigate(`/food/recipes/new?course=${course}&fromPicker=1`)}
          />
        </ListSection>
      )}

      {groups.map((group) => (
        <ListSection key={group.course} header={COURSE_PLURALS[group.course]}>
          {group.items.map((recipe) => (
            <ListRow
              key={recipe.id}
              label={recipe.title}
              subtitle={[
                `Serves ${recipe.servings}`,
                formatMinutes((recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0)),
              ]
                .filter(Boolean)
                .join(' · ')}
              detail={current?.recipe?.id === recipe.id ? 'Planned' : undefined}
              onClick={() => void choose({ recipeId: recipe.id, title: null })}
            />
          ))}
        </ListSection>
      ))}

      <ListSection
        header="Something else"
        footer="For meals without a recipe, like eating out or leftovers. These don't add anything to the shopping list."
      >
        <FreeTextRow
          onSubmit={(event) => {
            event.preventDefault();
            if (freeText.trim()) void choose({ recipeId: null, title: freeText });
          }}
        >
          <FreeTextInput
            aria-label="Meal name"
            placeholder="e.g. Eating out"
            value={freeText}
            enterKeyHint="done"
            maxLength={80}
            onChange={(event) => setFreeText(event.target.value)}
          />
          <Button type="submit" variant="tinted" disabled={!freeText.trim()}>
            Add
          </Button>
        </FreeTextRow>
      </ListSection>
    </Screen>
  );
}

const FreeTextRow = styled.form`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.space[2]};
    padding: ${theme.space[2]} ${theme.space[2]} ${theme.space[2]} ${theme.space[4]};
  `}
`;

const FreeTextInput = styled.input`
  ${({ theme }) => css`
    flex: 1;
    min-width: 0;
    min-height: 44px;
    border: 0;
    background: transparent;
    outline: none;

    &::placeholder {
      color: ${theme.colors.textTertiary};
    }
  `}
`;
