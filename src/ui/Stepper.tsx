import styled, { css } from 'styled-components';
import { MinusIcon, PlusIcon } from './icons';

interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Accessible name, e.g. "Servings". */
  label: string;
  /** Text after the number, e.g. "servings". */
  suffix?: string;
}

/** A − value + control for small whole numbers (servings, portions). */
export function Stepper({
  value,
  onChange,
  min = 1,
  max = 99,
  step = 1,
  label,
  suffix,
}: StepperProps) {
  return (
    <Wrapper role="group" aria-label={label}>
      <StepButton
        type="button"
        aria-label={`Decrease ${label.toLowerCase()}`}
        disabled={value - step < min}
        onClick={() => onChange(Math.max(min, value - step))}
      >
        <MinusIcon size={16} />
      </StepButton>
      <Value aria-live="polite">
        {value}
        {suffix && <Suffix> {suffix}</Suffix>}
      </Value>
      <StepButton
        type="button"
        aria-label={`Increase ${label.toLowerCase()}`}
        disabled={value + step > max}
        onClick={() => onChange(Math.min(max, value + step))}
      >
        <PlusIcon size={16} />
      </StepButton>
    </Wrapper>
  );
}

const Wrapper = styled.div`
  ${({ theme }) => css`
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: ${theme.space[1]};
    padding: 3px;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.fill};
  `}
`;

const StepButton = styled.button`
  ${({ theme }) => css`
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 0;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.surfaceHighlight};
    color: ${theme.colors.text};

    &:disabled {
      opacity: 0.35;
    }

    &:active:not(:disabled) {
      transform: scale(0.92);
    }
  `}
`;

const Value = styled.span`
  ${({ theme }) => css`
    min-width: 28px;
    font-size: ${theme.font.subheadline};
    font-weight: 700;
    text-align: center;
    font-variant-numeric: tabular-nums;
  `}
`;

const Suffix = styled.span`
  font-weight: 500;
  color: ${({ theme }) => theme.colors.textSecondary};
`;
