import styled, { css } from 'styled-components';
import type { LocalDate } from '@/core/lib/dates';
import { ChevronLeftIcon, ChevronRightIcon } from '@/ui';
import { weekRangeLabel } from '../domain';

interface WeekSwitcherProps {
  weekStart: LocalDate;
  relativeLabel: string | null;
  onChange: (offsetWeeks: number) => void;
}

/** ‹ 23 – 29 Nov › with "This week" / "Next week" underneath. */
export function WeekSwitcher({ weekStart, relativeLabel, onChange }: WeekSwitcherProps) {
  return (
    <Wrapper>
      <ArrowButton type="button" aria-label="Previous week" onClick={() => onChange(-1)}>
        <ChevronLeftIcon size={20} />
      </ArrowButton>
      <Labels aria-live="polite">
        <Range>{weekRangeLabel(weekStart)}</Range>
        <Relative>{relativeLabel ?? 'Week'}</Relative>
      </Labels>
      <ArrowButton type="button" aria-label="Next week" onClick={() => onChange(1)}>
        <ChevronRightIcon size={20} />
      </ArrowButton>
    </Wrapper>
  );
}

const Wrapper = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.space[2]};
    margin-bottom: ${theme.space[4]};
    padding: ${theme.space[2]};
    border: 0.5px solid ${theme.colors.border};
    border-radius: ${theme.radii.full};
    background: ${theme.colors.surface};
  `}
`;

const ArrowButton = styled.button`
  ${({ theme }) => css`
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border: 0;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.fill};
    color: ${theme.colors.text};

    &:active {
      transform: scale(0.94);
    }
  `}
`;

const Labels = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const Range = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.font.callout};
    font-weight: 700;
  `}
`;

const Relative = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.font.caption};
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: ${theme.colors.food};
  `}
`;
