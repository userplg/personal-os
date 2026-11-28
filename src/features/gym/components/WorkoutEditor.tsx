import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import styled, { css } from 'styled-components';
import { db } from '@/core/db';
import { reportError } from '@/core/monitoring';
import { useSettings } from '@/core/settings';
import { PlusIcon } from '@/ui';
import type { WorkoutDetail } from '../data/queries';
import { renameWorkout } from '../data/workouts';
import { ExerciseCard } from './ExerciseCard';

interface WorkoutEditorProps {
  detail: WorkoutDetail;
  /** Shown under the name, e.g. the running clock. */
  meta?: ReactNode;
  onSetCompleted?: () => void;
}

/** The body of the logging/editing screens: name, exercises with sets, "Add exercise". */
export function WorkoutEditor({ detail, meta, onSetCompleted }: WorkoutEditorProps) {
  const { workout, exercises } = detail;
  const { weightUnit } = useSettings();
  const [name, setName] = useState<string | null>(null);

  return (
    <>
      <NameInput
        aria-label="Workout name"
        value={name ?? workout.name}
        onChange={(event) => setName(event.target.value)}
        onBlur={() => {
          if (name !== null) renameWorkout(db, workout.id, name).catch(reportError);
          setName(null);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
      />
      {meta && <Meta>{meta}</Meta>}

      {exercises.length === 0 && (
        <EmptyHint>Add your first exercise to start logging sets.</EmptyHint>
      )}

      {exercises.map((entry, index) => (
        <ExerciseCard
          key={entry.workoutExercise.id}
          entry={entry}
          workoutStartedAt={workout.startedAt}
          unit={weightUnit}
          isFirst={index === 0}
          isLast={index === exercises.length - 1}
          onSetCompleted={onSetCompleted}
        />
      ))}

      <AddExercise to={`/gym/workouts/${workout.id}/add-exercise`}>
        <PlusIcon size={18} /> Add exercise
      </AddExercise>
    </>
  );
}

const NameInput = styled.input`
  ${({ theme }) => css`
    width: 100%;
    margin: ${theme.space[2]} 0 0;
    padding: 0;
    border: 0;
    background: transparent;
    font-size: ${theme.font.title1};
    font-weight: 800;
    letter-spacing: -0.02em;
    outline: none;

    &:focus {
      box-shadow: 0 2px 0 ${theme.colors.accent};
    }
  `}
`;

const Meta = styled.div`
  ${({ theme }) => css`
    margin: ${theme.space[2]} 0 ${theme.space[5]};
  `}
`;

const EmptyHint = styled.p`
  ${({ theme }) => css`
    margin: ${theme.space[8]} 0;
    color: ${theme.colors.textSecondary};
    text-align: center;
  `}
`;

const AddExercise = styled(Link)`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: center;
    gap: ${theme.space[2]};
    min-height: 52px;
    margin-bottom: ${theme.space[6]};
    border-radius: ${theme.radii.lg};
    background: ${theme.colors.accentSoft};
    color: ${theme.colors.accent};
    font-weight: 700;
    text-decoration: none;

    &:active {
      opacity: 0.7;
    }
  `}
`;
