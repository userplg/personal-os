import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import styled, { css } from 'styled-components';
import { db, DANCE_BRANCHES, type DanceBranch, type DanceMoveRecord } from '@/core/db';
import { reportError } from '@/core/monitoring';
import {
  ListRow,
  ListSection,
  NavButton,
  Screen,
  SelectRow,
  TextAreaField,
  TextFieldRow,
  XIcon,
} from '@/ui';
import { useMoveDetail, useMoves } from '../data/hooks';
import { createMove, MoveValidationError, updateMove, type MoveInput } from '../data/moves';
import { BRANCH_LABELS } from '../labels';

/** Add a move (`/dance/moves/new?branch=…`) or edit one (`/dance/moves/:moveId/edit`). */
export function MoveFormScreen() {
  const { moveId } = useParams();
  const existing = useMoveDetail(moveId);
  const moves = useMoves();

  if ((moveId && existing === undefined) || moves === undefined) return null;
  if (moveId && existing === null) return <Navigate to="/dance" replace />;
  return (
    <MoveForm existing={existing?.move ?? null} moves={moves} key={existing?.move.id ?? 'new'} />
  );
}

function MoveForm({
  existing,
  moves,
}: {
  existing: DanceMoveRecord | null;
  moves: DanceMoveRecord[];
}) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const branchParam = params.get('branch') as DanceBranch | null;

  const [name, setName] = useState(existing?.name ?? '');
  const [branch, setBranch] = useState<DanceBranch>(
    existing?.branch ??
      (branchParam && DANCE_BRANCHES.includes(branchParam) ? branchParam : 'toprock'),
  );
  const [description, setDescription] = useState(existing?.description ?? '');
  const [prerequisiteIds, setPrerequisiteIds] = useState<string[]>(
    existing?.prerequisiteIds.filter((id) => moves.some((move) => move.id === id)) ?? [],
  );
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const canSave = name.trim().length > 0 && !saving;

  const byId = new Map(moves.map((move) => [move.id, move]));
  const available = moves.filter(
    (move) => move.id !== existing?.id && !prerequisiteIds.includes(move.id),
  );

  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError(null);
    const input: MoveInput = { name, branch, description, prerequisiteIds, notes };
    try {
      if (existing) {
        await updateMove(db, existing.id, input);
        void navigate(-1);
      } else {
        const created = await createMove(db, input);
        void navigate(`/dance/moves/${created.id}`, { replace: true });
      }
    } catch (caught) {
      if (caught instanceof MoveValidationError) setError(caught.message);
      else {
        reportError(caught);
        setError('Could not save the move. Please try again.');
      }
      setSaving(false);
    }
  }

  return (
    <Screen
      title={existing ? 'Edit move' : 'New move'}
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
            placeholder="e.g. Pretzel"
            value={name}
            autoFocus={!existing}
            autoCapitalize="sentences"
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
          />
          <SelectRow
            label="Branch"
            value={branch}
            onChange={(event) => setBranch(event.target.value as DanceBranch)}
          >
            {DANCE_BRANCHES.map((value) => (
              <option key={value} value={value}>
                {BRANCH_LABELS[value]}
              </option>
            ))}
          </SelectRow>
        </ListSection>

        <ListSection
          header="Comes after"
          footer="This move unlocks once these are Clean (level 3). They can be in any branch."
        >
          {prerequisiteIds.map((id) => {
            const move = byId.get(id);
            if (!move) return null;
            return (
              <ListRow
                key={id}
                label={move.name}
                subtitle={BRANCH_LABELS[move.branch]}
                control={
                  <RemoveButton
                    type="button"
                    aria-label={`Remove ${move.name}`}
                    onClick={() => setPrerequisiteIds((ids) => ids.filter((other) => other !== id))}
                  >
                    <XIcon size={16} />
                  </RemoveButton>
                }
              />
            );
          })}
          <SelectRow
            label={prerequisiteIds.length === 0 ? 'Add a move' : 'Add another'}
            value=""
            onChange={(event) => {
              const id = event.target.value;
              if (id) setPrerequisiteIds((ids) => [...ids, id]);
            }}
          >
            <option value="">{prerequisiteIds.length === 0 ? 'None' : 'Choose…'}</option>
            {DANCE_BRANCHES.map((group) => {
              const options = available.filter((move) => move.branch === group);
              if (options.length === 0) return null;
              return (
                <optgroup key={group} label={BRANCH_LABELS[group]}>
                  {options.map((move) => (
                    <option key={move.id} value={move.id}>
                      {move.name}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </SelectRow>
        </ListSection>

        <ListSection>
          <TextAreaField
            label="Description"
            hint="Optional"
            placeholder="What the move is, in a sentence"
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <TextAreaField
            label="Notes"
            hint="Optional"
            placeholder="Tips, drills, what to fix…"
            rows={4}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </ListSection>
      </form>
    </Screen>
  );
}

const RemoveButton = styled.button`
  ${({ theme }) => css`
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.fill};
    color: ${theme.colors.textSecondary};
  `}
`;
