import { useMemo, useState } from 'react';
import styled, { css } from 'styled-components';
import { MUSCLE_GROUPS, type ExerciseRecord } from '@/core/db';
import { ListRow, ListSection, SearchField } from '@/ui';
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '../labels';

interface ExerciseListProps {
  exercises: readonly ExerciseRecord[];
  /** Link target per exercise (library), or… */
  linkTo?: (exercise: ExerciseRecord) => string;
  /** …a selection handler (picker). */
  onSelect?: (exercise: ExerciseRecord) => void;
}

/** Searchable exercise list, grouped by muscle group. */
export function ExerciseList({ exercises, linkTo, onSelect }: ExerciseListProps) {
  const [query, setQuery] = useState('');

  const groups = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = exercises.filter((exercise) => {
      const haystack =
        `${exercise.name} ${MUSCLE_LABELS[exercise.primaryMuscle]} ${EQUIPMENT_LABELS[exercise.equipment]}`.toLowerCase();
      return words.every((word) => haystack.includes(word));
    });
    return MUSCLE_GROUPS.map((muscle) => ({
      muscle,
      items: matches.filter((exercise) => exercise.primaryMuscle === muscle),
    })).filter((group) => group.items.length > 0);
  }, [exercises, query]);

  return (
    <>
      <SearchField value={query} onChange={setQuery} placeholder="Search exercises" />
      {groups.length === 0 && <Empty>No exercises match “{query}”.</Empty>}
      {groups.map(({ muscle, items }) => (
        <ListSection key={muscle} header={MUSCLE_LABELS[muscle]} headerDetail={items.length}>
          {items.map((exercise) => (
            <ListRow
              key={exercise.id}
              label={exercise.name}
              subtitle={EQUIPMENT_LABELS[exercise.equipment]}
              to={linkTo?.(exercise)}
              onClick={onSelect ? () => onSelect(exercise) : undefined}
            />
          ))}
        </ListSection>
      ))}
    </>
  );
}

const Empty = styled.p`
  ${({ theme }) => css`
    padding: ${theme.space[6]} 0;
    color: ${theme.colors.textSecondary};
    text-align: center;
  `}
`;
