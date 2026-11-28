import { useRef, type KeyboardEvent } from 'react';
import styled, { css } from 'styled-components';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  /** Accessible name when `label` is a symbol, e.g. "£" -> "Pounds sterling". */
  ariaLabel?: string;
}

interface SegmentedControlProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

/** iOS-style segmented control, exposed to assistive tech as a radio group. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: SegmentedControlProps<T>) {
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const current = options.findIndex((option) => option.value === value);
    const next = (current + step + options.length) % options.length;
    const nextOption = options[next];
    if (!nextOption) return;
    onChange(nextOption.value);
    buttonsRef.current[next]?.focus();
  }

  return (
    <Control role="radiogroup" aria-label={ariaLabel} onKeyDown={handleKeyDown}>
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <Segment
            key={option.value}
            ref={(element) => {
              buttonsRef.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.ariaLabel}
            tabIndex={selected ? 0 : -1}
            $selected={selected}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Segment>
        );
      })}
    </Control>
  );
}

const Control = styled.div`
  ${({ theme }) => css`
    display: inline-flex;
    flex-shrink: 0;
    padding: 3px;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.fill};
  `}
`;

const Segment = styled.button<{ $selected: boolean }>`
  ${({ theme, $selected }) => css`
    min-width: 50px;
    padding: 6px 14px;
    border: 0;
    border-radius: ${theme.radii.full};
    background: ${$selected ? theme.colors.surfaceHighlight : 'transparent'};
    color: ${$selected ? theme.colors.text : theme.colors.textSecondary};
    font-size: ${theme.font.footnote};
    font-weight: ${$selected ? 700 : 500};
    white-space: nowrap;
    box-shadow: ${$selected ? '0 2px 8px rgba(0, 0, 0, 0.35)' : 'none'};
    transition:
      background-color ${theme.motion.fast} ${theme.motion.ease},
      color ${theme.motion.fast} ${theme.motion.ease};
  `}
`;
