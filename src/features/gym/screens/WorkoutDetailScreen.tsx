import { Navigate, useNavigate, useParams } from 'react-router';
import { db } from '@/core/db';
import { formatWeight } from '@/core/lib/units';
import { reportError } from '@/core/monitoring';
import { useSettings } from '@/core/settings';
import { Button, ListRow, ListSection, NavButton, Screen, StatGrid, TrophyIcon } from '@/ui';
import { setLabels } from '../components/setLabels';
import { SetLine } from '../components/SetLine';
import { MetaLine, RecordChip, RecordList, ScreenFooter } from '../components/shared.styles';
import { useSessionRecords, useWorkoutDetail } from '../data/hooks';
import { deleteWorkout } from '../data/workouts';
import { describeRecord, describeSet } from '../describe';
import {
  countedSets,
  estimateOneRepMax,
  formatDuration,
  totalVolumeKg,
  type RecordType,
} from '../domain';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });

export function WorkoutDetailScreen() {
  const { workoutId } = useParams();
  const navigate = useNavigate();
  const { weightUnit } = useSettings();
  const detail = useWorkoutDetail(workoutId);
  const sessionRecords = useSessionRecords(workoutId);

  if (detail === undefined) return null;
  if (detail === null) return <Navigate to="/gym" replace />;
  const { workout, exercises } = detail;
  if (workout.endedAt === null) return <Navigate to={`/gym/workouts/${workout.id}/log`} replace />;

  const allSets = exercises.flatMap((entry) => entry.sets);
  const recordCount = (sessionRecords ?? []).reduce((n, r) => n + Object.keys(r.records).length, 0);
  const recordsByExercise = new Map((sessionRecords ?? []).map((r) => [r.exercise.id, r.records]));

  async function handleDelete() {
    if (!window.confirm('Delete this workout? This cannot be undone from the app.')) return;
    try {
      await deleteWorkout(db, workout.id);
      void navigate('/gym', { replace: true });
    } catch (error) {
      reportError(error);
    }
  }

  return (
    <Screen
      title={workout.name}
      largeTitle={false}
      backTo="/gym"
      backLabel="Gym"
      actions={
        <NavButton onClick={() => void navigate(`/gym/workouts/${workout.id}/edit`)}>
          Edit
        </NavButton>
      }
    >
      <MetaLine>
        {dateFormat.format(workout.startedAt)} · {timeFormat.format(workout.startedAt)}–
        {timeFormat.format(workout.endedAt)}
      </MetaLine>

      <StatGrid
        stats={[
          { label: 'Duration', value: formatDuration(workout.endedAt - workout.startedAt) },
          { label: 'Volume', value: formatWeight(totalVolumeKg(allSets), weightUnit) },
          { label: 'Sets', value: countedSets(allSets).length },
          { label: 'Records', value: recordCount, highlight: recordCount > 0 },
        ]}
      />

      {exercises.map(({ workoutExercise, exercise, sets }) => {
        const records = recordsByExercise.get(exercise.id);
        const labels = setLabels(sets);
        return (
          <ListSection
            key={workoutExercise.id}
            header={exercise.name}
            footer={
              records && (
                <RecordList>
                  {(Object.keys(records) as RecordType[]).map((type) => (
                    <RecordChip key={type}>
                      <TrophyIcon size={13} /> {describeRecord(type, records[type]!, weightUnit)}
                    </RecordChip>
                  ))}
                </RecordList>
              )
            }
          >
            {sets.map((set, index) => {
              const oneRepMax =
                set.setType === 'working' ? estimateOneRepMax(set.weightKg, set.reps) : null;
              return (
                <ListRow
                  key={set.id}
                  label={
                    <SetLine
                      set={set}
                      label={labels[index] ?? ''}
                      text={describeSet(set, weightUnit)}
                    />
                  }
                  detail={oneRepMax ? `1RM ≈ ${formatWeight(oneRepMax, weightUnit)}` : undefined}
                />
              );
            })}
            <ListRow label="Exercise history" to={`/gym/exercises/${exercise.id}`} tone="accent" />
          </ListSection>
        );
      })}

      <ScreenFooter>
        <Button variant="danger" onClick={() => void handleDelete()}>
          Delete workout
        </Button>
      </ScreenFooter>
    </Screen>
  );
}
