import { useRef, type KeyboardEvent } from 'react';
import styled, { css } from 'styled-components';
import { DANCE_LEVELS, type DanceLevel } from '@/core/db';
import { LEVEL_HINTS, LEVEL_LABELS } from '../labels';

interface LevelPickerProps {
  value: DanceLevel;
  onChange: (level: DanceLevel) => void;
  /** Hides the label and hint under the buttons (for lists). */
  compact?: boolean;
  label: string;
}

/** Six buttons, 0 to 5, for rating a move. Exposed as a radio group. */
export function LevelPicker({ value, onChange, compact = false, label }: LevelPickerProps) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = Math.min(5, Math.max(0, value + step)) as DanceLevel;
    onChange(next);
    buttons.current[next]?.focus();
  }

  return (
    <Wrapper>
      <Row role="radiogroup" aria-label={label} onKeyDown={handleKeyDown} $compact={compact}>
        {DANCE_LEVELS.map((level) => (
          <LevelButton
            key={level}
            ref={(element) => {
              buttons.current[level] = element;
            }}
            type="button"
            role="radio"
            aria-checked={level === value}
            aria-label={`${level}: ${LEVEL_LABELS[level]}`}
            tabIndex={level === value ? 0 : -1}
            $selected={level === value}
            $reached={level <= value && level > 0}
            $compact={compact}
            onClick={() => onChange(level)}
          >
            {level}
          </LevelButton>
        ))}
      </Row>
      {!compact && (
        <Caption aria-live="polite">
          <strong>{LEVEL_LABELS[value]}</strong>
          <span>{LEVEL_HINTS[value]}</span>
        </Caption>
      )}
    </Wrapper>
  );
}

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[2]};
`;

const Row = styled.div<{ $compact: boolean }>`
  ${({ theme, $compact }) => css`
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: ${$compact ? '4px' : theme.space[2]};
  `}
`;

const LevelButton = styled.button<{ $selected: boolean; $reached: boolean; $compact: boolean }>`
  ${({ theme, $selected, $reached, $compact }) => css`
    height: ${$compact ? '32px' : '44px'};
    border: 0;
    border-radius: ${theme.radii.sm};
    background: ${
      $selected ? theme.gradients.dance : $reached ? theme.colors.danceSoft : theme.colors.fill
    };
    color: ${$selected ? '#fff' : $reached ? theme.colors.dance : theme.colors.textSecondary};
    font-size: ${$compact ? theme.font.footnote : theme.font.callout};
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    box-shadow: ${$selected ? theme.shadows.glowDance : 'none'};
    transition: transform ${theme.motion.fast} ${theme.motion.ease};

    &:active {
      transform: scale(0.94);
    }
  `}
`;

const Caption = styled.p`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    gap: ${theme.space[2]};
    align-items: baseline;
    margin: 0;
    font-size: ${theme.font.subheadline};

    span {
      color: ${theme.colors.textSecondary};
    }
  `}
`;
