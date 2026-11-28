import styled, { css } from 'styled-components';
import { parseLocalDate, type LocalDate } from '@/core/lib/dates';

const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
const dayNumber = new Intl.DateTimeFormat('en-GB', { day: 'numeric' });
const longDate = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

interface DayChipsProps {
  days: readonly LocalDate[];
  selected: ReadonlySet<LocalDate>;
  onToggle: (day: LocalDate) => void;
}

/** Seven toggle chips (Mon 23 … Sun 29) for planning a meal on several days at once. */
export function DayChips({ days, selected, onToggle }: DayChipsProps) {
  return (
    <Row role="group" aria-label="Days to plan">
      {days.map((day) => {
        const date = parseLocalDate(day);
        const isSelected = selected.has(day);
        return (
          <Chip
            key={day}
            type="button"
            aria-pressed={isSelected}
            aria-label={longDate.format(date)}
            $selected={isSelected}
            onClick={() => onToggle(day)}
          >
            <span>{weekday.format(date)}</span>
            <strong>{dayNumber.format(date)}</strong>
          </Chip>
        );
      })}
    </Row>
  );
}

const Row = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: ${theme.space[1]};
    padding: ${theme.space[3]};
  `}
`;

const Chip = styled.button<{ $selected: boolean }>`
  ${({ theme, $selected }) => css`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: ${theme.space[2]} 0;
    border: 0;
    border-radius: ${theme.radii.md};
    background: ${$selected ? theme.gradients.food : theme.colors.fill};
    color: ${$selected ? '#06281a' : theme.colors.textSecondary};
    transition: background-color ${theme.motion.fast} ${theme.motion.ease};

    span {
      font-size: ${theme.font.caption};
      font-weight: 600;
    }

    strong {
      font-size: ${theme.font.callout};
      font-weight: 800;
      color: ${$selected ? '#06281a' : theme.colors.text};
    }

    &:active {
      transform: scale(0.94);
    }
  `}
`;
