import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import styled, { css } from 'styled-components';
import { db } from '@/core/db';
import { reportError } from '@/core/monitoring';
import { Button, ListRow, ListSection, NavButton, Screen, StatGrid, Stepper } from '@/ui';
import { useRecipeDetail } from '../data/hooks';
import { archiveRecipe } from '../data/recipes';
import { formatMinutes, formatQuantity, scaleQuantity } from '../domain';
import { COURSE_LABELS } from '../labels';

export function RecipeDetailScreen() {
  const { recipeId } = useParams();
  const navigate = useNavigate();
  const detail = useRecipeDetail(recipeId);
  const [servings, setServings] = useState<number | null>(null);

  if (detail === undefined) return null;
  if (detail === null) return <Navigate to="/food/recipes" replace />;
  const { recipe, ingredients } = detail;
  const shownServings = servings ?? recipe.servings;

  async function handleArchive() {
    if (
      !window.confirm(
        `Remove ${recipe.title} from your recipe book? Meals already planned keep it.`,
      )
    )
      return;
    try {
      await archiveRecipe(db, recipe.id);
      void navigate('/food/recipes', { replace: true });
    } catch (error) {
      reportError(error);
    }
  }

  return (
    <Screen
      title={recipe.title}
      largeTitle={false}
      backTo="/food/recipes"
      backLabel="Recipes"
      actions={
        <NavButton onClick={() => void navigate(`/food/recipes/${recipe.id}/edit`)}>Edit</NavButton>
      }
    >
      <Title>{recipe.title}</Title>
      <Meta>
        {COURSE_LABELS[recipe.course]}
        {recipe.archivedAt !== null && ' · Removed from book'}
      </Meta>

      <StatGrid
        stats={[
          {
            label: 'Makes',
            value: `${recipe.servings}`,
            note: recipe.servings === 1 ? 'serving' : 'servings',
          },
          { label: 'Prep', value: formatMinutes(recipe.prepMinutes) ?? '–' },
          { label: 'Cook', value: formatMinutes(recipe.cookMinutes) ?? '–' },
        ]}
      />

      <ListSection
        header="Ingredients"
        footer={
          shownServings !== recipe.servings
            ? `Amounts scaled from ${recipe.servings} to ${shownServings} servings.`
            : undefined
        }
      >
        <ListRow
          label="Servings"
          control={
            <Stepper label="Servings" value={shownServings} onChange={setServings} max={50} />
          }
        />
        {ingredients.length === 0 && <ListRow label="No ingredients added" />}
        {ingredients.map(({ line, ingredient }) => (
          <ListRow
            key={line.id}
            label={ingredient.name}
            subtitle={line.note ?? undefined}
            detail={
              formatQuantity(
                scaleQuantity(line.quantity, recipe.servings, shownServings),
                line.unit,
              ) || 'To taste'
            }
          />
        ))}
      </ListSection>

      {recipe.steps.length > 0 && (
        <ListSection header="Method">
          {recipe.steps.map((step, index) => (
            <Step key={index}>
              <StepNumber>{index + 1}</StepNumber>
              <p>{step}</p>
            </Step>
          ))}
        </ListSection>
      )}

      {recipe.notes && (
        <ListSection header="Notes">
          <Notes>{recipe.notes}</Notes>
        </ListSection>
      )}

      {recipe.archivedAt === null && (
        <Footer>
          <Button variant="danger" onClick={() => void handleArchive()}>
            Remove from recipe book
          </Button>
        </Footer>
      )}
    </Screen>
  );
}

const Title = styled.h2`
  ${({ theme }) => css`
    margin: ${theme.space[2]} 0 0;
    font-size: ${theme.font.title1};
    font-weight: 800;
    letter-spacing: -0.02em;
  `}
`;

const Meta = styled.p`
  ${({ theme }) => css`
    margin: ${theme.space[1]} 0 ${theme.space[5]};
    font-size: ${theme.font.subheadline};
    color: ${theme.colors.food};
    font-weight: 600;
  `}
`;

const Step = styled.div`
  ${({ theme }) => css`
    position: relative;
    display: flex;
    gap: ${theme.space[3]};
    padding: ${theme.space[3]} ${theme.space[4]};

    &:not(:last-child)::after {
      content: '';
      position: absolute;
      right: 0;
      bottom: 0;
      left: 52px;
      height: 0.5px;
      background: ${theme.colors.separator};
    }

    p {
      margin: 0;
      line-height: 1.45;
    }
  `}
`;

const StepNumber = styled.span`
  ${({ theme }) => css`
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.foodSoft};
    color: ${theme.colors.food};
    font-size: ${theme.font.caption};
    font-weight: 800;
  `}
`;

const Notes = styled.p`
  ${({ theme }) => css`
    margin: 0;
    padding: ${theme.space[3]} ${theme.space[4]};
    line-height: 1.45;
    white-space: pre-wrap;
  `}
`;

const Footer = styled.div`
  display: flex;
  justify-content: center;
  margin-top: ${({ theme }) => theme.space[4]};
`;
