import { useState } from 'react';
import { Link } from 'react-router';
import styled, { css } from 'styled-components';
import { db, type WorkoutSetRecord } from '@/core/db';
import type { WeightUnit } from '@/core/lib/units';
import { reportError } from '@/core/monitoring';
import { MoreIcon, PlusIcon } from '@/ui';
import { usePreviousSets } from '../data/hooks';
import type { WorkoutExerciseDetail } from '../data/queries';
import {
  addSet,
  deleteSet,
  moveWorkoutExercise,
  removeWorkoutExercise,
  toggleSetComplete,
  updateSet,
} from '../data/workouts';
import { describeSet } from '../describe';
import { EQUIPMENT_LABELS } from '../labels';
import { SetRow, type SetValues } from './SetRow';
import { setLabels } from './setLabels';

interface ExerciseCardProps {
  entry: WorkoutExerciseDetail;
  workoutStartedAt: number;
  unit: WeightUnit;
  isFirst: boolean;
  isLast: boolean;
  /** Called after a set is ticked off (starts the rest timer while logging). */
  onSetCompleted?: () => void;
}

export function ExerciseCard({
  entry,
  workoutStartedAt,
  unit,
  isFirst,
  isLast,
  onSetCompleted,
}: ExerciseCardProps) {
  const { workoutExercise, exercise, sets } = entry;
  const previousSets = usePreviousSets(exercise.id, workoutStartedAt);
  const [showMenu, setShowMenu] = useState(false);
  const [warningSetId, setWarningSetId] = useState<string | null>(null);
  const labels = setLabels(sets);
  const doneCount = sets.filter((set) => set.completedAt !== null).length;
  const allDone = sets.length > 0 && doneCount === sets.length;

  const run = (action: Promise<unknown>) => void action.catch(reportError);

  async function handleToggle(set: WorkoutSetRecord, previous: SetValues | undefined) {
    const wasCompleted = set.completedAt !== null;
    const ok = await toggleSetComplete(db, set.id, exercise.trackingType, previous);
    if (!ok) {
      setWarningSetId(set.id);
      setTimeout(() => setWarningSetId(null), 400);
    } else if (!wasCompleted) {
      onSetCompleted?.();
    }
  }

  return (
    <Card aria-label={exercise.name} $done={allDone}>
      <Header>
        <TitleBlock>
          <Name to={`/gym/exercises/${exercise.id}`}>{exercise.name}</Name>
          <Meta>
            {EQUIPMENT_LABELS[exercise.equipment]} · {doneCount}/{sets.length} sets
          </Meta>
        </TitleBlock>
        <MenuButton
          type="button"
          aria-label={`${exercise.name} options`}
          aria-expanded={showMenu}
          onClick={() => setShowMenu((open) => !open)}
        >
          <MoreIcon size={20} />
        </MenuButton>
      </Header>

      {showMenu && (
        <Menu>
          <MenuItem
            type="button"
            disabled={isFirst}
            onClick={() => run(moveWorkoutExercise(db, workoutExercise.id, -1))}
          >
            Move up
          </MenuItem>
          <MenuItem
            type="button"
            disabled={isLast}
            onClick={() => run(moveWorkoutExercise(db, workoutExercise.id, 1))}
          >
            Move down
          </MenuItem>
          <MenuItem
            type="button"
            $danger
            onClick={() => {
              if (window.confirm(`Remove ${exercise.name} and its sets from this workout?`)) {
                run(removeWorkoutExercise(db, workoutExercise.id));
              }
            }}
          >
            Remove
          </MenuItem>
        </Menu>
      )}

      <Table $tracking={exercise.trackingType}>
        <Columns aria-hidden="true">
          <span>Set</span>
          <span>Previous</span>
          {exercise.trackingType === 'weight_reps' && <Centered>{unit}</Centered>}
          <Centered>{exercise.trackingType === 'time' ? 'Sec' : 'Reps'}</Centered>
          <span />
        </Columns>
        {sets.map((set, index) => {
          const previous = previousSets[index];
          return (
            <SetRow
              key={set.id}
              set={set}
              label={labels[index] ?? ''}
              trackingType={exercise.trackingType}
              unit={unit}
              previous={previous}
              previousText={describeSet(previous, unit)}
              needsValues={warningSetId === set.id}
              onChange={(patch) => run(updateSet(db, set.id, patch))}
              onToggleComplete={() => run(handleToggle(set, previous))}
              onToggleWarmup={() =>
                run(
                  updateSet(db, set.id, {
                    setType: set.setType === 'warmup' ? 'working' : 'warmup',
                  }),
                )
              }
              onDelete={() => run(deleteSet(db, set.id))}
            />
          );
        })}
      </Table>

      <AddSetButton type="button" onClick={() => run(addSet(db, workoutExercise.id))}>
        <PlusIcon size={16} /> Add set
      </AddSetButton>
    </Card>
  );
}

const Card = styled.section<{ $done: boolean }>`
  ${({ theme, $done }) => css`
    margin-bottom: ${theme.space[4]};
    padding-bottom: ${theme.space[3]};
    overflow: hidden;
    border: 0.5px solid ${$done ? 'rgba(61, 220, 151, 0.35)' : theme.colors.border};
    border-radius: ${theme.radii.lg};
    background: ${theme.colors.surface};
    box-shadow: ${theme.shadows.card};
    transition: border-color ${theme.motion.medium} ${theme.motion.ease};
  `}
`;

const Header = styled.header`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.space[2]};
    padding: ${theme.space[3]} ${theme.space[2]} ${theme.space[2]} ${theme.space[4]};
  `}
`;

const TitleBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
`;

const Name = styled(Link)`
  ${({ theme }) => css`
    color: ${theme.colors.text};
    font-size: ${theme.font.callout};
    font-weight: 700;
    text-decoration: none;
  `}
`;

const Meta = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.font.footnote};
    color: ${theme.colors.textSecondary};
    font-variant-numeric: tabular-nums;
  `}
`;

const MenuButton = styled.button`
  ${({ theme }) => css`
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 40px;
    height: 40px;
    border: 0;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.fill};
    color: ${theme.colors.textSecondary};
  `}
`;

const Menu = styled.div`
  ${({ theme }) => css`
    display: flex;
    gap: ${theme.space[2]};
    padding: 0 ${theme.space[3]} ${theme.space[3]};
  `}
`;

const MenuItem = styled.button<{ $danger?: boolean }>`
  ${({ theme, $danger }) => css`
    flex: 1;
    min-height: 38px;
    border: 0;
    border-radius: ${theme.radii.sm};
    background: ${$danger ? theme.colors.dangerSoft : theme.colors.fill};
    color: ${$danger ? theme.colors.danger : theme.colors.text};
    font-size: ${theme.font.subheadline};
    font-weight: 600;

    &:disabled {
      opacity: 0.35;
    }
  `}
`;

const Table = styled.div<{ $tracking: string }>`
  --set-columns: ${({ $tracking }) =>
    $tracking === 'weight_reps'
      ? '30px minmax(0, 1fr) 76px 58px 36px'
      : '30px minmax(0, 1fr) 76px 36px'};
`;

const Columns = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: var(--set-columns);
    gap: ${theme.space[2]};
    margin: 0 ${theme.space[2]};
    padding: ${theme.space[1]} ${theme.space[2]};
    font-size: ${theme.font.caption};
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: ${theme.colors.textTertiary};
  `}
`;

const Centered = styled.span`
  text-align: center;
`;

const AddSetButton = styled.button`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: center;
    gap: ${theme.space[1]};
    width: calc(100% - 2 * ${theme.space[4]});
    min-height: 40px;
    margin: ${theme.space[2]} ${theme.space[4]} 0;
    border: 1px dashed ${theme.colors.fillStrong};
    border-radius: ${theme.radii.md};
    background: transparent;
    color: ${theme.colors.textSecondary};
    font-size: ${theme.font.subheadline};
    font-weight: 600;

    &:active {
      background: ${theme.colors.fill};
    }
  `}
`;
