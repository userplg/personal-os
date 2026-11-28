import { useNavigate, useParams } from 'react-router';
import { db } from '@/core/db';
import { reportError } from '@/core/monitoring';
import { NavButton, Screen } from '@/ui';
import { ExerciseList } from '../components/ExerciseList';
import { useExercises } from '../data/hooks';
import { addExerciseToWorkout } from '../data/workouts';

/** Picks an exercise to add to a workout. */
export function AddExerciseScreen() {
  const { workoutId } = useParams();
  const navigate = useNavigate();
  const exercises = useExercises();

  return (
    <Screen
      title="Add exercise"
      largeTitle={false}
      backTo={`/gym/workouts/${workoutId}/log`}
      backLabel="Workout"
      actions={
        <NavButton onClick={() => void navigate(`/gym/exercises/new?addTo=${workoutId}`)}>
          New
        </NavButton>
      }
    >
      {exercises && (
        <ExerciseList
          exercises={exercises}
          onSelect={async (exercise) => {
            if (!workoutId) return;
            try {
              await addExerciseToWorkout(db, workoutId, exercise.id);
              void navigate(-1);
            } catch (error) {
              reportError(error);
            }
          }}
        />
      )}
    </Screen>
  );
}
