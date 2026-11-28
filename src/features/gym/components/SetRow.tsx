import { useState } from 'react';
import styled, { css, keyframes } from 'styled-components';
import type { TrackingType, WorkoutSetRecord } from '@/core/db';
import { fromKg, toKg, type WeightUnit } from '@/core/lib/units';
import { CheckIcon } from '@/ui';
import { formatInputNumber, parseDecimal, parseWholeNumber } from '../domain';

interface NumberCellProps {
  value: number | null;
  placeholder: string;
  label: string;
  decimal: boolean;
  completed: boolean;
  onCommit: (value: number | null) => void;
}

/**
 * A number input that saves as you type. While focused it keeps your exact
 * text (e.g. "62."), so live database updates never fight with typing.
 */
function NumberCell({ value, placeholder, label, decimal, completed, onCommit }: NumberCellProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const parse = decimal ? parseDecimal : parseWholeNumber;

  return (
    <CellInput
      type="text"
      inputMode={decimal ? 'decimal' : 'numeric'}
      enterKeyHint="done"
      aria-label={label}
      placeholder={placeholder}
      $completed={completed}
      value={draft ?? formatInputNumber(value)}
      onFocus={(event) => {
        setDraft(formatInputNumber(value));
        event.currentTarget.select();
      }}
      onChange={(event) => {
        const text = event.target.value;
        setDraft(text);
        const parsed = parse(text);
        if (text.trim() === '' || parsed !== null) onCommit(parsed);
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
      }}
    />
  );
}

export interface SetValues {
  weightKg: number | null;
  reps: number | null;
  durationS: number | null;
}

interface SetRowProps {
  set: WorkoutSetRecord;
  /** "1", "2"… for working sets, "W" for warm-ups. */
  label: string;
  trackingType: TrackingType;
  unit: WeightUnit;
  previous: SetValues | undefined;
  previousText: string;
  onChange: (patch: Partial<SetValues>) => void;
  onToggleComplete: () => void;
  onToggleWarmup: () => void;
  onDelete: () => void;
  needsValues: boolean;
}

export function SetRow({
  set,
  label,
  trackingType,
  unit,
  previous,
  previousText,
  onChange,
  onToggleComplete,
  onToggleWarmup,
  onDelete,
  needsValues,
}: SetRowProps) {
  const [showActions, setShowActions] = useState(false);
  const completed = set.completedAt !== null;
  const placeholder = (value: number | null | undefined) =>
    value === null || value === undefined ? '–' : formatInputNumber(value);

  return (
    <>
      <Row $completed={completed} $shake={needsValues}>
        <SetLabel
          type="button"
          $warmup={set.setType === 'warmup'}
          $completed={completed}
          aria-label={`Set ${label} options`}
          aria-expanded={showActions}
          onClick={() => setShowActions((open) => !open)}
        >
          {label}
        </SetLabel>
        <Previous>{previousText}</Previous>
        {trackingType === 'weight_reps' && (
          <NumberCell
            label={`Weight in ${unit}`}
            decimal
            completed={completed}
            value={set.weightKg === null ? null : fromKg(set.weightKg, unit)}
            placeholder={placeholder(
              previous?.weightKg === null || previous?.weightKg === undefined
                ? null
                : fromKg(previous.weightKg, unit),
            )}
            onCommit={(value) => onChange({ weightKg: value === null ? null : toKg(value, unit) })}
          />
        )}
        {trackingType !== 'time' ? (
          <NumberCell
            label="Reps"
            decimal={false}
            completed={completed}
            value={set.reps}
            placeholder={placeholder(previous?.reps)}
            onCommit={(reps) => onChange({ reps })}
          />
        ) : (
          <NumberCell
            label="Seconds"
            decimal={false}
            completed={completed}
            value={set.durationS}
            placeholder={placeholder(previous?.durationS)}
            onCommit={(durationS) => onChange({ durationS })}
          />
        )}
        <CheckButton
          type="button"
          role="checkbox"
          aria-checked={completed}
          aria-label={completed ? `Set ${label} done` : `Mark set ${label} done`}
          $checked={completed}
          onClick={onToggleComplete}
        >
          <CheckIcon size={16} />
        </CheckButton>
      </Row>
      {showActions && (
        <ActionStrip>
          <ActionButton
            type="button"
            onClick={() => {
              onToggleWarmup();
              setShowActions(false);
            }}
          >
            {set.setType === 'warmup' ? 'Make working set' : 'Make warm-up'}
          </ActionButton>
          <ActionButton
            type="button"
            $danger
            onClick={() => {
              setShowActions(false);
              onDelete();
            }}
          >
            Delete set
          </ActionButton>
        </ActionStrip>
      )}
    </>
  );
}

const shake = keyframes`
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
`;

const pop = keyframes`
  0% { transform: scale(0.8); }
  60% { transform: scale(1.12); }
  100% { transform: scale(1); }
`;

const Row = styled.div<{ $completed: boolean; $shake: boolean }>`
  ${({ theme, $completed, $shake }) => css`
    display: grid;
    grid-template-columns: var(--set-columns);
    align-items: center;
    gap: ${theme.space[2]};
    min-height: 48px;
    margin: 0 ${theme.space[2]};
    padding: 4px ${theme.space[2]};
    border-radius: ${theme.radii.md};
    background: ${$completed ? theme.colors.successSoft : 'transparent'};
    transition: background-color ${theme.motion.medium} ${theme.motion.ease};

    ${
      $shake &&
      css`
        animation: ${shake} 300ms ${theme.motion.ease};
      `
    }
  `}
`;

const SetLabel = styled.button<{ $warmup: boolean; $completed: boolean }>`
  ${({ theme, $warmup, $completed }) => css`
    width: 30px;
    height: 30px;
    border: 0;
    border-radius: ${theme.radii.full};
    background: ${$warmup ? theme.colors.warningSoft : $completed ? 'transparent' : theme.colors.fill};
    color: ${$warmup ? theme.colors.warning : $completed ? theme.colors.success : theme.colors.text};
    font-size: ${theme.font.footnote};
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  `}
`;

const Previous = styled.span`
  ${({ theme }) => css`
    overflow: hidden;
    font-size: ${theme.font.footnote};
    color: ${theme.colors.textTertiary};
    white-space: nowrap;
    text-overflow: ellipsis;
    font-variant-numeric: tabular-nums;
  `}
`;

const CellInput = styled.input<{ $completed: boolean }>`
  ${({ theme, $completed }) => css`
    width: 100%;
    height: 36px;
    padding: 0 4px;
    border: 0;
    border-radius: ${theme.radii.sm};
    background: ${$completed ? 'transparent' : theme.colors.fill};
    font-size: max(16px, ${theme.font.body});
    font-weight: 700;
    text-align: center;
    font-variant-numeric: tabular-nums;
    outline: none;
    transition: background-color ${theme.motion.fast} ${theme.motion.ease};

    &:focus {
      background: ${theme.colors.surfaceHighlight};
      box-shadow: inset 0 0 0 2px ${theme.colors.accent};
    }

    &::placeholder {
      color: ${theme.colors.textTertiary};
      font-weight: 600;
    }
  `}
`;

const CheckButton = styled.button<{ $checked: boolean }>`
  ${({ theme, $checked }) => css`
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    justify-self: end;
    border: 0;
    border-radius: ${theme.radii.full};
    background: ${$checked ? theme.colors.success : theme.colors.fill};
    color: ${$checked ? '#06281a' : theme.colors.textTertiary};
    box-shadow: ${$checked ? '0 4px 16px rgba(61, 220, 151, 0.4)' : 'none'};
    transition: background-color ${theme.motion.fast} ${theme.motion.ease};

    ${
      $checked &&
      css`
        animation: ${pop} 300ms ${theme.motion.ease};
      `
    }

    &:active {
      transform: scale(0.9);
    }
  `}
`;

const ActionStrip = styled.div`
  ${({ theme }) => css`
    display: flex;
    gap: ${theme.space[2]};
    padding: ${theme.space[1]} ${theme.space[3]} ${theme.space[2]};
  `}
`;

const ActionButton = styled.button<{ $danger?: boolean }>`
  ${({ theme, $danger }) => css`
    flex: 1;
    min-height: 38px;
    border: 0;
    border-radius: ${theme.radii.sm};
    background: ${$danger ? theme.colors.dangerSoft : theme.colors.fill};
    color: ${$danger ? theme.colors.danger : theme.colors.text};
    font-size: ${theme.font.subheadline};
    font-weight: 600;
  `}
`;
