import { Navigate, useNavigate, useParams } from 'react-router';
import styled, { css } from 'styled-components';
import { db } from '@/core/db';
import { formatWeight } from '@/core/lib/units';
import { reportError } from '@/core/monitoring';
import { useSettings } from '@/core/settings';
import { Button, ClockIcon, NavButton, Screen } from '@/ui';
import { ScreenFooter } from '../components/shared.styles';
import { WorkoutEditor } from '../components/WorkoutEditor';
import { useWorkoutDetail } from '../data/hooks';
import { countUnfinishedSets, deleteWorkout, finishWorkout } from '../data/workouts';
import { countedSets, formatClock, totalVolumeKg } from '../domain';
import { useNow } from '../hooks/useNow';
import { useRestTimer } from '../hooks/useRestTimer';

/** Logging an in-progress workout. Every change is saved immediately. */
export function WorkoutLogScreen() {
  const { workoutId } = useParams();
  const navigate = useNavigate();
  const { weightUnit } = useSettings();
  const detail = useWorkoutDetail(workoutId);
  const now = useNow(1000);
  const restTimer = useRestTimer();

  if (detail === undefined) return null; // loading
  if (detail === null) return <Navigate to="/gym" replace />;
  if (detail.workout.endedAt !== null) {
    return <Navigate to={`/gym/workouts/${detail.workout.id}`} replace />;
  }
  const { workout } = detail;
  const allSets = detail.exercises.flatMap((entry) => entry.sets);
  const doneSets = countedSets(allSets);

  async function handleFinish() {
    try {
      if (allSets.every((set) => set.completedAt === null)) {
        window.alert('Tick off at least one set before finishing, or discard the workout.');
        return;
      }
      const unfinished = await countUnfinishedSets(db, workout.id);
      const message =
        unfinished > 0
          ? `Finish workout? ${unfinished} unticked ${unfinished === 1 ? 'set' : 'sets'} will be discarded.`
          : 'Finish workout?';
      if (!window.confirm(message)) return;
      await finishWorkout(db, workout.id);
      restTimer.stop();
      void navigate(`/gym/workouts/${workout.id}`, { replace: true });
    } catch (error) {
      reportError(error);
    }
  }

  async function handleDiscard() {
    if (!window.confirm('Discard this workout? Everything logged in it will be deleted.')) return;
    try {
      await deleteWorkout(db, workout.id);
      restTimer.stop();
      void navigate('/gym', { replace: true });
    } catch (error) {
      reportError(error);
    }
  }

  return (
    <Screen
      title="Workout"
      largeTitle={false}
      backTo="/gym"
      backLabel="Gym"
      actions={
        <NavButton bold onClick={() => void handleFinish()}>
          Finish
        </NavButton>
      }
    >
      <WorkoutEditor
        detail={detail}
        meta={
          <Chips>
            <Chip $live>
              <ClockIcon size={14} /> {formatClock((now - workout.startedAt) / 1000)}
            </Chip>
            <Chip>
              {doneSets.length} {doneSets.length === 1 ? 'set' : 'sets'} done
            </Chip>
            {totalVolumeKg(allSets) > 0 && (
              <Chip>{formatWeight(totalVolumeKg(allSets), weightUnit)}</Chip>
            )}
          </Chips>
        }
        onSetCompleted={() => restTimer.start()}
      />
      <ScreenFooter>
        <Button variant="danger" onClick={() => void handleDiscard()}>
          Discard workout
        </Button>
      </ScreenFooter>
    </Screen>
  );
}

const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space[2]};
`;

const Chip = styled.span<{ $live?: boolean }>`
  ${({ theme, $live }) => css`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border-radius: ${theme.radii.full};
    background: ${$live ? theme.colors.gymSoft : theme.colors.fill};
    color: ${$live ? theme.colors.gym : theme.colors.textSecondary};
    font-size: ${theme.font.footnote};
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  `}
`;
