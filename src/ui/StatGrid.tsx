import type { ReactNode } from 'react';
import styled, { css } from 'styled-components';

export interface Stat {
  label: string;
  value: ReactNode;
  /** Small context under the value, e.g. "100 kg × 5". */
  note?: ReactNode;
  /** Highlights the tile (e.g. records beaten). */
  highlight?: boolean;
}

/** A grid of headline numbers. */
export function StatGrid({ stats }: { stats: readonly Stat[] }) {
  return (
    <Grid>
      {stats.map((stat) => (
        <Tile key={stat.label} $highlight={stat.highlight}>
          <dt>{stat.label}</dt>
          <Value>{stat.value}</Value>
          {stat.note && <Note>{stat.note}</Note>}
        </Tile>
      ))}
    </Grid>
  );
}

const Grid = styled.dl`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: ${theme.space[3]};
    margin: 0 0 ${theme.space[8]};
  `}
`;

const Tile = styled.div<{ $highlight?: boolean }>`
  ${({ theme, $highlight }) => css`
    padding: ${theme.space[4]};
    border: 0.5px solid ${$highlight ? 'rgba(255, 181, 71, 0.35)' : theme.colors.border};
    border-radius: ${theme.radii.lg};
    background: ${
      $highlight
        ? `linear-gradient(160deg, ${theme.colors.warningSoft}, ${theme.colors.surface} 70%)`
        : theme.colors.surface
    };
    box-shadow: ${theme.shadows.card};

    dt {
      font-size: ${theme.font.footnote};
      font-weight: 600;
      color: ${$highlight ? theme.colors.warning : theme.colors.textSecondary};
    }
  `}
`;

const Value = styled.dd`
  ${({ theme }) => css`
    font-family: ${theme.font.display};
    margin: ${theme.space[1]} 0 0;
    font-size: ${theme.font.title1};
    font-weight: 800;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  `}
`;

const Note = styled.dd`
  ${({ theme }) => css`
    margin: 2px 0 0;
    font-size: ${theme.font.caption};
    color: ${theme.colors.textSecondary};
    font-variant-numeric: tabular-nums;
  `}
`;
