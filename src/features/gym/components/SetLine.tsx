import styled, { css } from 'styled-components';
import type { WorkoutSetRecord } from '@/core/db';

/** "① 100 kg × 5": a set number bubble followed by the set's values. */
export function SetLine({
  set,
  label,
  text,
}: {
  set: Pick<WorkoutSetRecord, 'setType'>;
  label: string;
  text: string;
}) {
  return (
    <Wrapper>
      <SetNumber $warmup={set.setType === 'warmup'}>{label}</SetNumber>
      {text}
    </Wrapper>
  );
}

const Wrapper = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[3]};
  font-variant-numeric: tabular-nums;
`;

const SetNumber = styled.span<{ $warmup: boolean }>`
  ${({ theme, $warmup }) => css`
    display: inline-grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: ${theme.radii.full};
    background: ${$warmup ? theme.colors.warningSoft : theme.colors.fill};
    color: ${$warmup ? theme.colors.warning : theme.colors.textSecondary};
    font-size: ${theme.font.caption};
    font-weight: 700;
  `}
`;
