import { useNavigate } from 'react-router';
import { NavButton, PlusIcon, Screen } from '@/ui';
import { ExerciseList } from '../components/ExerciseList';
import { useExercises } from '../data/hooks';

export function ExerciseLibraryScreen() {
  const navigate = useNavigate();
  const exercises = useExercises();

  return (
    <Screen
      title="Exercises"
      backTo="/gym"
      backLabel="Gym"
      actions={
        <NavButton ariaLabel="New exercise" onClick={() => void navigate('/gym/exercises/new')}>
          <PlusIcon size={22} />
        </NavButton>
      }
    >
      {exercises && (
        <ExerciseList
          exercises={exercises}
          linkTo={(exercise) => `/gym/exercises/${exercise.id}`}
        />
      )}
    </Screen>
  );
}
