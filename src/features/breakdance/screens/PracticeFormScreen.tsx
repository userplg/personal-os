import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import styled, { css } from 'styled-components';
import { db, DANCE_BRANCHES, type DanceLevel, type DanceMoveRecord } from '@/core/db';
import { isLocalDate, toLocalDate } from '@/core/lib/dates';
import { reportError } from '@/core/monitoring';
import {
  Button,
  ListRow,
  ListSection,
  NavButton,
  PlusIcon,
  Screen,
  SearchField,
  Stepper,
  TextAreaField,
  TextFieldRow,
  XIcon,
} from '@/ui';
import { LevelPicker } from '../components/LevelPicker';
import { usePractice, useMoves } from '../data/hooks';
import {
  deletePractice,
  MAX_PRACTICE_MINUTES,
  PracticeValidationError,
  savePractice,
  type PracticeWithMoves,
} from '../data/practice';
import { suggestNext } from '../domain';
import { BRANCH_LABELS, LEVEL_LABELS } from '../labels';

/** Log a practice session (`/dance/practice/new`) or edit one (`/dance/practice/:practiceId`). */
export function PracticeFormScreen() {
  const { practiceId } = useParams();
  const existing = usePractice(practiceId);
  const moves = useMoves();

  if ((practiceId && existing === undefined) || moves === undefined) return null;
  if (practiceId && existing === null) return <Navigate to="/dance/practice" replace />;
  return (
    <PracticeForm existing={existing ?? null} moves={moves} key={existing?.practice.id ?? 'new'} />
  );
}

function PracticeForm({
  existing,
  moves,
}: {
  existing: PracticeWithMoves | null;
  moves: DanceMoveRecord[];
}) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const startMove = params.get('move');

  const [localDate, setLocalDate] = useState(existing?.practice.localDate ?? toLocalDate());
  const [minutes, setMinutes] = useState(existing?.practice.durationMinutes ?? 30);
  const [notes, setNotes] = useState(existing?.practice.notes ?? '');
  const [selected, setSelected] = useState<string[]>(
    existing
      ? existing.moves.map((move) => move.id)
      : startMove && moves.some((move) => move.id === startMove)
        ? [startMove]
        : [],
  );
  const [levels, setLevels] = useState<Record<string, DanceLevel>>(() =>
    Object.fromEntries(moves.map((move) => [move.id, move.level])),
  );
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const canSave = isLocalDate(localDate) && !saving;

  const byId = new Map(moves.map((move) => [move.id, move]));
  const query = search.trim().toLowerCase();
  const unselected = moves.filter(
    (move) => !selected.includes(move.id) && move.name.toLowerCase().includes(query),
  );
  const suggested = query ? [] : suggestNext(unselected, 4);
  const suggestedIds = new Set(suggested.map((move) => move.id));

  const add = (id: string) => setSelected((ids) => [...ids, id]);
  const remove = (id: string) => setSelected((ids) => ids.filter((other) => other !== id));

  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError(null);
    const changedLevels = Object.fromEntries(
      selected
        .filter((id) => byId.get(id) && levels[id] !== byId.get(id)!.level)
        .map((id) => [id, levels[id]!]),
    );
    try {
      await savePractice(
        db,
        { localDate, durationMinutes: minutes, notes, moveIds: selected, levels: changedLevels },
        existing?.practice.id ?? null,
      );
      void navigate(-1);
    } catch (caught) {
      if (caught instanceof PracticeValidationError) setError(caught.message);
      else {
        reportError(caught);
        setError('Could not save the practice. Please try again.');
      }
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!existing || !window.confirm('Delete this practice session?')) return;
    try {
      await deletePractice(db, existing.practice.id);
      void navigate(-1);
    } catch (caught) {
      reportError(caught);
    }
  }

  const addRow = (move: DanceMoveRecord) => (
    <ListRow
      key={move.id}
      label={move.name}
      subtitle={LEVEL_LABELS[move.level]}
      control={
        <AddIcon aria-hidden="true">
          <PlusIcon size={16} />
        </AddIcon>
      }
      onClick={() => add(move.id)}
    />
  );

  return (
    <Screen
      title={existing ? 'Edit practice' : 'Log practice'}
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
            label="Date"
            type="date"
            value={localDate}
            max={toLocalDate()}
            onChange={(event) => setLocalDate(event.target.value)}
          />
          <ListRow
            label="Time"
            control={
              <Stepper
                label="Minutes"
                value={minutes}
                onChange={setMinutes}
                min={5}
                max={MAX_PRACTICE_MINUTES}
                step={5}
                suffix="min"
              />
            }
          />
        </ListSection>

        <ListSection
          header={`Moves practised${selected.length > 0 ? ` (${selected.length})` : ''}`}
          footer={
            selected.length > 0
              ? 'Update a level if you got better today; it saves with the session.'
              : 'Add the moves you worked on below.'
          }
        >
          {selected.length === 0 && <EmptyRow>None yet</EmptyRow>}
          {selected.map((id) => {
            const move = byId.get(id);
            if (!move) return null;
            const level = levels[id] ?? move.level;
            return (
              <PractisedMove key={id}>
                <PractisedHeader>
                  <span>
                    <strong>{move.name}</strong>
                    <small>
                      {LEVEL_LABELS[level]}
                      {level !== move.level && ` (was ${LEVEL_LABELS[move.level]})`}
                    </small>
                  </span>
                  <RemoveButton
                    type="button"
                    aria-label={`Remove ${move.name}`}
                    onClick={() => remove(id)}
                  >
                    <XIcon size={16} />
                  </RemoveButton>
                </PractisedHeader>
                <LevelPicker
                  compact
                  label={`${move.name} level`}
                  value={level}
                  onChange={(next) => setLevels((all) => ({ ...all, [id]: next }))}
                />
              </PractisedMove>
            );
          })}
        </ListSection>

        <SearchField value={search} onChange={setSearch} placeholder="Find a move" />
        {suggested.length > 0 && (
          <ListSection header="Suggested">{suggested.map(addRow)}</ListSection>
        )}
        {DANCE_BRANCHES.map((branch) => {
          const rows = unselected.filter(
            (move) => move.branch === branch && !suggestedIds.has(move.id),
          );
          if (rows.length === 0) return null;
          return (
            <ListSection key={branch} header={BRANCH_LABELS[branch]}>
              {rows.map(addRow)}
            </ListSection>
          );
        })}

        <ListSection>
          <TextAreaField
            label="Notes"
            hint="Optional"
            placeholder="How it went, what to work on next time…"
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </ListSection>

        {existing && (
          <Button variant="danger" fullWidth onClick={() => void handleDelete()}>
            Delete session
          </Button>
        )}
      </form>
    </Screen>
  );
}

const EmptyRow = styled.p`
  ${({ theme }) => css`
    margin: 0;
    padding: ${theme.space[3]} ${theme.space[4]};
    color: ${theme.colors.textTertiary};
  `}
`;

const PractisedMove = styled.div`
  ${({ theme }) => css`
    position: relative;
    display: flex;
    flex-direction: column;
    gap: ${theme.space[2]};
    padding: ${theme.space[3]} ${theme.space[4]};

    &:not(:last-child)::after {
      content: '';
      position: absolute;
      right: 0;
      bottom: 0;
      left: ${theme.space[4]};
      height: 0.5px;
      background: ${theme.colors.separator};
    }
  `}
`;

const PractisedHeader = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.space[2]};

    > span {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    small {
      font-size: ${theme.font.footnote};
      color: ${theme.colors.textSecondary};
    }
  `}
`;

const RemoveButton = styled.button`
  ${({ theme }) => css`
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.fill};
    color: ${theme.colors.textSecondary};
  `}
`;

const AddIcon = styled.span`
  ${({ theme }) => css`
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.danceSoft};
    color: ${theme.colors.dance};
  `}
`;
