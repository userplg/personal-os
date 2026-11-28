import { Navigate, useNavigate, useParams } from 'react-router';
import { db } from '@/core/db';
import { reportError } from '@/core/monitoring';
import { useSettings } from '@/core/settings';
import { Button, ListRow, ListSection, NavButton, Screen, StatGrid, type Stat } from '@/ui';
import { setLabels } from '../components/setLabels';
import { SetLine } from '../components/SetLine';
import { MetaLine, ScreenFooter } from '../components/shared.styles';
import { archiveExercise } from '../data/exercises';
import { useExercise, useExerciseHistory, useExerciseRecords } from '../data/hooks';
import { describeRecordValue, describeSet } from '../describe';
import { RECORD_LABELS, type RecordType } from '../domain';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '../labels';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const RECORD_ORDER: RecordType[] = ['heaviest', 'oneRepMax', 'reps', 'duration'];

export function ExerciseDetailScreen() {
  const { exerciseId } = useParams();
  const navigate = useNavigate();
  const { weightUnit } = useSettings();
  const exercise = useExercise(exerciseId);
  const history = useExerciseHistory(exerciseId);
  const records = useExerciseRecords(exerciseId);

  if (exercise === undefined) return null;
  if (exercise === null || exercise.deletedAt !== null) {
    return <Navigate to="/gym/exercises" replace />;
  }

  const stats: Stat[] = RECORD_ORDER.flatMap((type) => {
    const record = records?.[type];
    if (!record) return [];
    if (type === 'reps' && exercise.trackingType === 'time') return [];
    return [
      {
        label: RECORD_LABELS[type],
        value: describeRecordValue(type, record, weightUnit),
        note:
          type === 'oneRepMax' || type === 'reps'
            ? describeSet({ ...record, durationS: null }, weightUnit)
            : undefined,
      },
    ];
  });

  async function handleArchive() {
    if (!window.confirm(`Hide ${exercise!.name}? Its history is kept.`)) return;
    try {
      await archiveExercise(db, exercise!.id);
      void navigate('/gym/exercises', { replace: true });
    } catch (error) {
      reportError(error);
    }
  }

  return (
    <Screen
      title={exercise.name}
      largeTitle={false}
      backTo="/gym/exercises"
      backLabel="Exercises"
      actions={
        exercise.isCustom === 1 ? (
          <NavButton onClick={() => void navigate(`/gym/exercises/${exercise.id}/edit`)}>
            Edit
          </NavButton>
        ) : undefined
      }
    >
      <MetaLine>
        {MUSCLE_LABELS[exercise.primaryMuscle]} · {EQUIPMENT_LABELS[exercise.equipment]}
        {exercise.archivedAt !== null && ' · Hidden'}
      </MetaLine>

      {stats.length > 0 ? (
        <StatGrid stats={stats} />
      ) : (
        <ListSection footer="Personal records appear after you log this exercise.">
          <ListRow label="No records yet" />
        </ListSection>
      )}

      {history?.map(({ workout, sets }) => {
        const labels = setLabels(sets);
        return (
          <ListSection key={workout.id} header={dateFormat.format(workout.startedAt)}>
            {sets.map((set, index) => (
              <ListRow
                key={set.id}
                label={
                  <SetLine
                    set={set}
                    label={labels[index] ?? ''}
                    text={describeSet(set, weightUnit)}
                  />
                }
              />
            ))}
            <ListRow label={workout.name} to={`/gym/workouts/${workout.id}`} tone="accent" />
          </ListSection>
        );
      })}

      {exercise.isCustom === 1 && exercise.archivedAt === null && (
        <ScreenFooter>
          <Button variant="danger" onClick={() => void handleArchive()}>
            Hide exercise
          </Button>
        </ScreenFooter>
      )}
    </Screen>
  );
}
