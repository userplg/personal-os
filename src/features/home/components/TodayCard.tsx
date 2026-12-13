import type { ReactNode } from 'react';
import { Link } from 'react-router';
import styled, { css, keyframes } from 'styled-components';
import type { TodaySummary } from '@/core/lib/today';
import { ChevronRightIcon } from '@/ui';

interface TodayCardProps {
  module: string;
  icon: ReactNode;
  color: string;
  soft: string;
  /** undefined while the module's data loads. */
  summary: TodaySummary | undefined;
}

/** One module's "today" on the Home screen; the whole card opens the module. */
export function TodayCard({ module, icon, color, soft, summary }: TodayCardProps) {
  if (!summary) return <Placeholder aria-hidden="true" />;
  return (
    <Card to={summary.to} $color={color} $live={!!summary.live}>
      <Top>
        <Badge $color={color} $soft={soft}>
          {icon}
        </Badge>
        <Module>
          {summary.live && <LiveDot $color={color} />}
          {module}
        </Module>
        <Action $color={color} $soft={soft}>
          {summary.action}
          <ChevronRightIcon size={13} />
        </Action>
      </Top>
      <Headline>{summary.headline}</Headline>
      {summary.detail && <Detail>{summary.detail}</Detail>}
      {summary.lines && summary.lines.length > 0 && (
        <Lines>
          {summary.lines.map((line) => (
            <div key={line.label}>
              <dt>{line.label}</dt>
              <dd>{line.value}</dd>
            </div>
          ))}
        </Lines>
      )}
    </Card>
  );
}

const Card = styled(Link)<{ $color: string; $live: boolean }>`
  ${({ theme, $color, $live }) => css`
    display: block;
    padding: ${theme.space[5]};
    border: 0.5px solid ${$live ? $color : theme.colors.border};
    border-radius: ${theme.radii.lg};
    background: ${theme.colors.surface};
    box-shadow: ${theme.shadows.card};
    color: ${theme.colors.text};
    text-decoration: none;
    transition: transform ${theme.motion.fast} ${theme.motion.ease};

    &:active {
      transform: scale(0.98);
    }
  `}
`;

const Placeholder = styled.div`
  ${({ theme }) => css`
    height: 124px;
    border-radius: ${theme.radii.lg};
    background: ${theme.colors.surface};
    opacity: 0.5;
  `}
`;

const Top = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[3]};
`;

const Badge = styled.span<{ $color: string; $soft: string }>`
  ${({ theme, $color, $soft }) => css`
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: ${theme.radii.sm};
    background: ${$soft};
    color: ${$color};
  `}
`;

const Module = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.font.display};
    display: flex;
    flex: 1;
    align-items: center;
    gap: ${theme.space[2]};
    font-size: ${theme.font.footnote};
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${theme.colors.textSecondary};
  `}
`;

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
`;

const LiveDot = styled.span<{ $color: string }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ $color }) => $color};
  animation: ${pulse} 1.6s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Action = styled.span<{ $color: string; $soft: string }>`
  ${({ theme, $color, $soft }) => css`
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: ${theme.space[1]} ${theme.space[2]} ${theme.space[1]} ${theme.space[3]};
    border-radius: ${theme.radii.full};
    background: ${$soft};
    color: ${$color};
    font-size: ${theme.font.footnote};
    font-weight: 700;
  `}
`;

const Headline = styled.p`
  ${({ theme }) => css`
    font-family: ${theme.font.display};
    margin: ${theme.space[3]} 0 0;
    font-size: ${theme.font.title3};
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.25;
  `}
`;

const Detail = styled.p`
  ${({ theme }) => css`
    margin: ${theme.space[1]} 0 0;
    font-size: ${theme.font.subheadline};
    color: ${theme.colors.textSecondary};
    line-height: 1.4;
  `}
`;

const Lines = styled.dl`
  ${({ theme }) => css`
    display: grid;
    gap: ${theme.space[1]};
    margin: ${theme.space[3]} 0 0;
    padding-top: ${theme.space[3]};
    border-top: 0.5px solid ${theme.colors.separator};
    font-size: ${theme.font.subheadline};

    div {
      display: flex;
      gap: ${theme.space[3]};
    }

    dt {
      flex-shrink: 0;
      width: 72px;
      color: ${theme.colors.textSecondary};
    }

    dd {
      overflow: hidden;
      margin: 0;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `}
`;
