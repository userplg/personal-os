import { Link } from 'react-router';
import styled, { css } from 'styled-components';
import { COURSES, MEAL_SLOTS, type Course, type MealSlot } from '@/core/db';
import { parseLocalDate, type LocalDate } from '@/core/lib/dates';
import { PlusIcon } from '@/ui';
import { mealKey, type PlannedMeal } from '../data/plan';
import { COURSE_LABELS, SLOT_LABELS } from '../labels';

const dayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long' });
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

interface DayCardProps {
  date: LocalDate;
  isToday: boolean;
  meals: Map<string, PlannedMeal>;
  /** Link for a meal cell (the meal picker). */
  linkFor: (date: LocalDate, slot: MealSlot, course: Course) => string;
}

/** One day of the plan: lunch and dinner, each with a main and a dessert. */
export function DayCard({ date, isToday, meals, linkFor }: DayCardProps) {
  const day = parseLocalDate(date);
  return (
    <Card $today={isToday} aria-label={`${dayFormat.format(day)} ${dateFormat.format(day)}`}>
      <Header>
        <DayName>{dayFormat.format(day)}</DayName>
        <DateText>{dateFormat.format(day)}</DateText>
        {isToday && <TodayBadge>Today</TodayBadge>}
      </Header>
      {MEAL_SLOTS.map((slot) => (
        <SlotRow key={slot}>
          <SlotLabel>{SLOT_LABELS[slot]}</SlotLabel>
          <Cells>
            {COURSES.map((course) => {
              const meal = meals.get(mealKey(date, slot, course));
              const name = `${SLOT_LABELS[slot]} ${COURSE_LABELS[course].toLowerCase()}`;
              return (
                <Cell
                  key={course}
                  to={linkFor(date, slot, course)}
                  $filled={!!meal}
                  $course={course}
                  aria-label={meal ? `${name}: ${meal.label}. Change` : `Add ${name}`}
                >
                  {meal ? (
                    <>
                      <CellCourse>{COURSE_LABELS[course]}</CellCourse>
                      <CellTitle>{meal.label}</CellTitle>
                    </>
                  ) : (
                    <Empty>
                      <PlusIcon size={14} /> {COURSE_LABELS[course]}
                    </Empty>
                  )}
                </Cell>
              );
            })}
          </Cells>
        </SlotRow>
      ))}
    </Card>
  );
}

const Card = styled.section<{ $today: boolean }>`
  ${({ theme, $today }) => css`
    margin-bottom: ${theme.space[3]};
    padding: ${theme.space[3]} ${theme.space[3]} ${theme.space[2]};
    border: 0.5px solid ${$today ? 'rgba(111, 224, 160, 0.45)' : theme.colors.border};
    border-radius: ${theme.radii.lg};
    background: ${
      $today
        ? `linear-gradient(170deg, ${theme.colors.foodSoft}, ${theme.colors.surface} 55%)`
        : theme.colors.surface
    };
    box-shadow: ${theme.shadows.card};
  `}
`;

const Header = styled.header`
  ${({ theme }) => css`
    display: flex;
    align-items: baseline;
    gap: ${theme.space[2]};
    margin: 0 ${theme.space[1]} ${theme.space[2]};
  `}
`;

const DayName = styled.h2`
  ${({ theme }) => css`
    margin: 0;
    font-size: ${theme.font.callout};
    font-weight: 700;
  `}
`;

const DateText = styled.span`
  ${({ theme }) => css`
    flex: 1;
    font-size: ${theme.font.footnote};
    color: ${theme.colors.textSecondary};
  `}
`;

const TodayBadge = styled.span`
  ${({ theme }) => css`
    padding: 2px 8px;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.foodSoft};
    color: ${theme.colors.food};
    font-size: ${theme.font.caption};
    font-weight: 700;
  `}
`;

const SlotRow = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: 58px 1fr;
    align-items: center;
    gap: ${theme.space[2]};
    margin-bottom: ${theme.space[2]};
  `}
`;

const SlotLabel = styled.span`
  ${({ theme }) => css`
    padding-left: ${theme.space[1]};
    font-size: ${theme.font.footnote};
    font-weight: 600;
    color: ${theme.colors.textSecondary};
  `}
`;

const Cells = styled.div`
  display: grid;
  grid-template-columns: 1.6fr 1fr;
  gap: ${({ theme }) => theme.space[2]};
  min-width: 0;
`;

const Cell = styled(Link)<{ $filled: boolean; $course: Course }>`
  ${({ theme, $filled, $course }) => css`
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-width: 0;
    min-height: 52px;
    padding: 6px ${theme.space[3]};
    border: 1px ${$filled ? 'solid' : 'dashed'}
      ${$filled ? ($course === 'main' ? 'rgba(111, 224, 160, 0.3)' : 'rgba(255, 181, 71, 0.3)') : theme.colors.fillStrong};
    border-radius: ${theme.radii.md};
    background: ${$filled ? ($course === 'main' ? theme.colors.foodSoft : theme.colors.warningSoft) : 'transparent'};
    color: ${theme.colors.text};
    text-decoration: none;
    transition: transform ${theme.motion.fast} ${theme.motion.ease};

    &:active {
      transform: scale(0.97);
    }
  `}
`;

const CellCourse = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.font.caption};
    font-weight: 600;
    color: ${theme.colors.textSecondary};
  `}
`;

const CellTitle = styled.span`
  ${({ theme }) => css`
    overflow: hidden;
    font-size: ${theme.font.subheadline};
    font-weight: 600;
    white-space: nowrap;
    text-overflow: ellipsis;
  `}
`;

const Empty = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: ${theme.font.footnote};
    font-weight: 600;
    color: ${theme.colors.textTertiary};
  `}
`;
