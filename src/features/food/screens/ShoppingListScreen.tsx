import { useState } from 'react';
import { useNavigate } from 'react-router';
import styled, { css } from 'styled-components';
import { db } from '@/core/db';
import { reportError } from '@/core/monitoring';
import { BasketIcon, Button, EmptyState, ListSection, NavButton, Screen } from '@/ui';
import { CheckRow } from '../components/CheckRow';
import { useShoppingList } from '../data/hooks';
import {
  addShoppingItem,
  deleteShoppingItem,
  resetShoppingTicks,
  toggleShoppingItem,
  toggleShoppingLine,
} from '../data/shopping';
import { AISLE_LABELS, weekRangeLabel } from '../domain';
import { useSelectedWeek } from '../hooks/useSelectedWeek';

/** The week's shopping list, worked out from the meal plan. Tick items off in the shop. */
export function ShoppingListScreen() {
  const navigate = useNavigate();
  const { weekStart, relativeLabel } = useSelectedWeek();
  const list = useShoppingList(weekStart);
  const [newItem, setNewItem] = useState('');

  const run = (action: Promise<unknown>) => void action.catch(reportError);
  const progress = list && list.total > 0 ? list.checkedCount / list.total : 0;
  const hasPlannedItems = (list?.sections.length ?? 0) > 0;

  return (
    <Screen
      title="Shopping list"
      eyebrow={`${relativeLabel ?? 'Week of'} · ${weekRangeLabel(weekStart)}`}
      backTo={`/food?week=${weekStart}`}
      backLabel="Food"
      actions={
        list && list.checkedCount > 0 ? (
          <NavButton
            onClick={() => {
              if (window.confirm('Untick every item on this list?'))
                run(resetShoppingTicks(db, weekStart));
            }}
          >
            Untick all
          </NavButton>
        ) : undefined
      }
    >
      {list && list.total > 0 && (
        <Progress
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={list.total}
          aria-valuenow={list.checkedCount}
        >
          <ProgressText>
            <strong>
              {list.checkedCount === list.total
                ? 'All done'
                : `${list.total - list.checkedCount} to buy`}
            </strong>
            <span>
              {list.checkedCount} of {list.total} ticked
            </span>
          </ProgressText>
          <Track>
            <Fill style={{ transform: `scaleX(${progress})` }} />
          </Track>
        </Progress>
      )}

      {list && !hasPlannedItems && (
        <EmptyState
          icon={<BasketIcon size={32} />}
          title="Nothing from your plan yet"
          message="Plan meals from your recipe book and their ingredients appear here, added up and grouped by section."
          action={
            <Button variant="tinted" onClick={() => void navigate(`/food?week=${weekStart}`)}>
              Plan meals
            </Button>
          }
        />
      )}

      {list?.sections.map((section) => (
        <ListSection
          key={section.aisle}
          header={AISLE_LABELS[section.aisle]}
          headerDetail={`${section.lines.filter((l) => !l.checked).length} left`}
        >
          {section.lines.map((line) => (
            <CheckRow
              key={line.key}
              label={line.name}
              amount={
                line.amountText
                  ? line.includesUnmeasured
                    ? `${line.amountText} +`
                    : line.amountText
                  : undefined
              }
              subtitle={line.recipes.join(', ')}
              checked={line.checked}
              onToggle={() => run(toggleShoppingLine(db, weekStart, line.key))}
            />
          ))}
        </ListSection>
      ))}

      {list && (
        <ListSection
          header="Added by you"
          footer="For anything not in a recipe: kitchen roll, snacks, milk…"
        >
          {list.manualItems.map((item) => (
            <CheckRow
              key={item.id}
              label={item.name}
              checked={item.checkedAt !== null}
              onToggle={() => run(toggleShoppingItem(db, item.id))}
              onRemove={() => run(deleteShoppingItem(db, item.id))}
            />
          ))}
          <AddRow
            onSubmit={(event) => {
              event.preventDefault();
              if (!newItem.trim()) return;
              run(addShoppingItem(db, weekStart, newItem));
              setNewItem('');
            }}
          >
            <AddInput
              aria-label="Add an item"
              placeholder="Add an item"
              value={newItem}
              enterKeyHint="done"
              maxLength={80}
              onChange={(event) => setNewItem(event.target.value)}
            />
            <Button type="submit" variant="tinted" disabled={!newItem.trim()}>
              Add
            </Button>
          </AddRow>
        </ListSection>
      )}
    </Screen>
  );
}

const Progress = styled.div`
  ${({ theme }) => css`
    margin-bottom: ${theme.space[6]};
    padding: ${theme.space[4]};
    border: 0.5px solid ${theme.colors.border};
    border-radius: ${theme.radii.lg};
    background: ${theme.colors.surface};
  `}
`;

const ProgressText = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: ${theme.space[3]};

    strong {
      font-size: ${theme.font.title2};
      font-weight: 800;
    }

    span {
      font-size: ${theme.font.footnote};
      color: ${theme.colors.textSecondary};
      font-variant-numeric: tabular-nums;
    }
  `}
`;

const Track = styled.div`
  ${({ theme }) => css`
    height: 8px;
    overflow: hidden;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.fill};
  `}
`;

const Fill = styled.div`
  ${({ theme }) => css`
    height: 100%;
    border-radius: ${theme.radii.full};
    background: ${theme.gradients.food};
    transform-origin: left;
    transition: transform ${theme.motion.medium} ${theme.motion.ease};
  `}
`;

const AddRow = styled.form`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.space[2]};
    padding: ${theme.space[2]} ${theme.space[2]} ${theme.space[2]} ${theme.space[4]};
  `}
`;

const AddInput = styled.input`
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
