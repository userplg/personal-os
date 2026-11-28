import { Navigate, useNavigate, useParams } from 'react-router';
import { NavButton, Screen } from '@/ui';
import { WorkoutEditor } from '../components/WorkoutEditor';
import { useWorkoutDetail } from '../data/hooks';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

/** Editing a finished workout. Changes are saved as you go. */
export function WorkoutEditScreen() {
  const { workoutId } = useParams();
  const navigate = useNavigate();
  const detail = useWorkoutDetail(workoutId);

  if (detail === undefined) return null;
  if (detail === null) return <Navigate to="/gym" replace />;

  const done = () => void navigate(`/gym/workouts/${detail.workout.id}`, { replace: true });

  return (
    <Screen
      title="Edit workout"
      largeTitle={false}
      leading={<span />}
      actions={
        <NavButton bold onClick={done}>
          Done
        </NavButton>
      }
    >
      <WorkoutEditor detail={detail} meta={dateFormat.format(detail.workout.startedAt)} />
    </Screen>
  );
}
