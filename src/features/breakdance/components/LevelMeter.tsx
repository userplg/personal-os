import styled, { css } from 'styled-components';
import type { DanceLevel } from '@/core/db';
import { LEVEL_LABELS } from '../labels';

/** Five small bars filled up to the level, e.g. ▮▮▮▯▯ for "Clean". */
export function LevelMeter({ level }: { level: DanceLevel }) {
  return (
    <Bars role="img" aria-label={`Level ${level} of 5: ${LEVEL_LABELS[level]}`}>
      {[1, 2, 3, 4, 5].map((step) => (
        <Bar key={step} $filled={step <= level} $mastered={level === 5} />
      ))}
    </Bars>
  );
}

const Bars = styled.span`
  display: inline-flex;
  flex-shrink: 0;
  gap: 3px;
`;

const Bar = styled.span<{ $filled: boolean; $mastered: boolean }>`
  ${({ theme, $filled, $mastered }) => css`
    width: 6px;
    height: 14px;
    border-radius: 2px;
    background: ${
      $filled ? ($mastered ? theme.colors.warning : theme.colors.dance) : theme.colors.fillStrong
    };
  `}
`;
