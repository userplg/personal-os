import { Link } from 'react-router';
import styled, { css, useTheme } from 'styled-components';
import { toLocalDate } from '@/core/lib/dates';
import {
  BasketIcon,
  BookIcon,
  ChevronRightIcon,
  IconBadge,
  ListRow,
  ListSection,
  Screen,
} from '@/ui';
import { DayCard } from '../components/DayCard';
import { WeekSwitcher } from '../components/WeekSwitcher';
import { useRecipes, useShoppingList, useWeekPlan } from '../data/hooks';
import { useSelectedWeek } from '../hooks/useSelectedWeek';

/** The weekly meal planner: the hub of the food module. */
export function FoodHomeScreen() {
  const theme = useTheme();
  const { weekStart, goToWeek, relativeLabel } = useSelectedWeek();
  const plan = useWeekPlan(weekStart);
  const shopping = useShoppingList(weekStart);
  const recipes = useRecipes();
  const today = toLocalDate();
  const plannedCount = plan?.meals.size ?? 0;

  const shoppingSubtitle = !shopping
    ? ' '
    : shopping.total === 0
      ? 'Plan meals with recipes to build your list'
      : shopping.checkedCount === shopping.total
        ? `All ${shopping.total} items ticked off`
        : `${shopping.total - shopping.checkedCount} of ${shopping.total} items to buy`;

  return (
    <Screen title="Food" eyebrow="Meal prep">
      <WeekSwitcher weekStart={weekStart} relativeLabel={relativeLabel} onChange={goToWeek} />

      <ShoppingCard to={`/food/shopping?week=${weekStart}`}>
        <ShoppingIcon>
          <BasketIcon size={24} />
        </ShoppingIcon>
        <ShoppingText>
          <strong>Shopping list</strong>
          <span>{shoppingSubtitle}</span>
        </ShoppingText>
        <ChevronRightIcon size={20} />
      </ShoppingCard>

      <ListSection>
        <ListRow
          leading={
            <IconBadge $color={theme.colors.food} $background={theme.colors.foodSoft}>
              <BookIcon size={18} />
            </IconBadge>
          }
          label="Recipe book"
          subtitle={
            recipes ? `${recipes.length} ${recipes.length === 1 ? 'recipe' : 'recipes'}` : undefined
          }
          to="/food/recipes"
        />
      </ListSection>

      <PlanHeader>
        <h2>Meal plan</h2>
        <span>{plannedCount} of 28 planned</span>
      </PlanHeader>
      {plan?.days.map((day) => (
        <DayCard
          key={day}
          date={day}
          isToday={day === today}
          meals={plan.meals}
          linkFor={(date, slot, course) =>
            `/food/plan?week=${weekStart}&date=${date}&slot=${slot}&course=${course}`
          }
        />
      ))}
    </Screen>
  );
}

const ShoppingCard = styled(Link)`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.space[4]};
    margin-bottom: ${theme.space[5]};
    padding: ${theme.space[4]} ${theme.space[5]};
    border-radius: ${theme.radii.xl};
    background: ${theme.gradients.food};
    box-shadow: ${theme.shadows.glowFood};
    color: #06281a;
    text-decoration: none;
    transition: transform ${theme.motion.fast} ${theme.motion.ease};

    &:active {
      transform: scale(0.98);
    }
  `}
`;

const ShoppingIcon = styled.span`
  ${({ theme }) => css`
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 48px;
    height: 48px;
    border-radius: ${theme.radii.lg};
    background: rgba(255, 255, 255, 0.3);
  `}
`;

const ShoppingText = styled.span`
  ${({ theme }) => css`
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;

    strong {
      font-size: ${theme.font.title3};
      font-weight: 800;
    }

    span {
      font-size: ${theme.font.subheadline};
      font-weight: 500;
      opacity: 0.85;
    }
  `}
`;

const PlanHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin: 0 ${theme.space[1]} ${theme.space[2]};

    h2 {
      margin: 0;
      font-size: ${theme.font.footnote};
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: ${theme.colors.textSecondary};
    }

    span {
      font-size: ${theme.font.footnote};
      color: ${theme.colors.textTertiary};
    }
  `}
`;
