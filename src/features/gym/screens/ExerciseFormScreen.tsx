import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { db, EQUIPMENT, MUSCLE_GROUPS, TRACKING_TYPES, type ExerciseRecord } from '@/core/db';
import { reportError } from '@/core/monitoring';
import { ListSection, NavButton, Screen, SelectRow, TextFieldRow } from '@/ui';
import {
  createExercise,
  DuplicateExerciseError,
  updateExercise,
  type ExerciseInput,
} from '../data/exercises';
import { useExercise } from '../data/hooks';
import { addExerciseToWorkout } from '../data/workouts';
import { EQUIPMENT_LABELS, MUSCLE_LABELS, TRACKING_LABELS } from '../labels';

const EMPTY: ExerciseInput = {
  name: '',
  primaryMuscle: 'chest',
  equipment: 'machine',
  trackingType: 'weight_reps',
};

/** Create a custom exercise, or edit one (`/gym/exercises/:exerciseId/edit`). */
export function ExerciseFormScreen() {
  const { exerciseId } = useParams();
  const existing = useExercise(exerciseId);

  if (exerciseId && existing === undefined) return null;
  if (exerciseId && (existing === null || existing?.isCustom !== 1)) {
    return <Navigate to="/gym/exercises" replace />;
  }
  return <ExerciseForm existing={existing ?? null} key={existing?.id ?? 'new'} />;
}

function ExerciseForm({ existing }: { existing: ExerciseRecord | null }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const addToWorkoutId = searchParams.get('addTo');
  const [values, setValues] = useState<ExerciseInput>(
    existing
      ? {
          name: existing.name,
          primaryMuscle: existing.primaryMuscle,
          equipment: existing.equipment,
          trackingType: existing.trackingType,
        }
      : EMPTY,
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const canSave = values.name.trim().length > 0 && !saving;

  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      if (existing) {
        await updateExercise(db, existing.id, values);
        void navigate(-1);
      } else {
        const created = await createExercise(db, values);
        if (addToWorkoutId) {
          await addExerciseToWorkout(db, addToWorkoutId, created.id);
          // Back past the picker, to the workout.
          void navigate(-2);
        } else {
          void navigate(`/gym/exercises/${created.id}`, { replace: true });
        }
      }
    } catch (caught) {
      if (caught instanceof DuplicateExerciseError) setError(caught.message);
      else {
        reportError(caught);
        setError('Could not save the exercise. Please try again.');
      }
      setSaving(false);
    }
  }

  return (
    <Screen
      title={existing ? 'Edit exercise' : 'New exercise'}
      largeTitle={false}
      leading={<NavButton onClick={() => void navigate(-1)}>Cancel</NavButton>}
      actions={
        <NavButton bold disabled={!canSave} onClick={() => void save()}>
          Save
        </NavButton>
      }
    >
      <form onSubmit={(event) => void save(event)}>
        <ListSection footer={error ?? undefined}>
          <TextFieldRow
            label="Name"
            placeholder="e.g. Belt Squat"
            value={values.name}
            autoFocus={!existing}
            autoCapitalize="words"
            enterKeyHint="done"
            maxLength={80}
            onChange={(event) => setValues({ ...values, name: event.target.value })}
          />
        </ListSection>
        <ListSection>
          <SelectRow
            label="Muscle group"
            value={values.primaryMuscle}
            onChange={(event) =>
              setValues({
                ...values,
                primaryMuscle: event.target.value as ExerciseInput['primaryMuscle'],
              })
            }
          >
            {MUSCLE_GROUPS.map((muscle) => (
              <option key={muscle} value={muscle}>
                {MUSCLE_LABELS[muscle]}
              </option>
            ))}
          </SelectRow>
          <SelectRow
            label="Equipment"
            value={values.equipment}
            onChange={(event) =>
              setValues({ ...values, equipment: event.target.value as ExerciseInput['equipment'] })
            }
          >
            {EQUIPMENT.map((equipment) => (
              <option key={equipment} value={equipment}>
                {EQUIPMENT_LABELS[equipment]}
              </option>
            ))}
          </SelectRow>
          <SelectRow
            label="Tracking"
            value={values.trackingType}
            onChange={(event) =>
              setValues({
                ...values,
                trackingType: event.target.value as ExerciseInput['trackingType'],
              })
            }
          >
            {TRACKING_TYPES.map((type) => (
              <option key={type} value={type}>
                {TRACKING_LABELS[type]}
              </option>
            ))}
          </SelectRow>
        </ListSection>
      </form>
    </Screen>
  );
}
