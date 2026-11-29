import { Link } from 'react-router';
import styled, { css } from 'styled-components';
import type { DanceMoveRecord } from '@/core/db';
import { ChevronRightIcon, LockIcon } from '@/ui';
import type { TreeNode } from '../domain';
import { LEVEL_LABELS } from '../labels';
import { LevelMeter } from './LevelMeter';

const MAX_INDENT = 3;

interface TreeNodeRowProps {
  node: TreeNode<DanceMoveRecord>;
  /** Names of prerequisites still below "Clean", shown on locked moves. */
  waitingFor: string[];
}

/** One move in a branch's tree: a node on the rail, indented by depth. */
export function TreeNodeRow({ node, waitingFor }: TreeNodeRowProps) {
  const { move, unlocked, outsidePrerequisites } = node;
  const depth = Math.min(node.depth, MAX_INDENT);
  const status = unlocked ? LEVEL_LABELS[move.level] : `Needs ${waitingFor.join(', ')} at Clean`;

  return (
    <Row to={`/dance/moves/${move.id}`} $depth={depth} $locked={!unlocked}>
      <Rail aria-hidden="true">
        <Node $level={move.level} $locked={!unlocked} />
      </Rail>
      <Body>
        <Name>
          {!unlocked && <LockIcon size={13} aria-label="Locked" />}
          {move.name}
        </Name>
        <Status>{status}</Status>
        {outsidePrerequisites.length > 0 && unlocked && (
          <After>After {outsidePrerequisites.map((pre) => pre.name).join(', ')}</After>
        )}
      </Body>
      <LevelMeter level={move.level} />
      <Chevron>
        <ChevronRightIcon size={14} />
      </Chevron>
    </Row>
  );
}

const Row = styled(Link)<{ $depth: number; $locked: boolean }>`
  ${({ theme, $depth, $locked }) => css`
    position: relative;
    display: flex;
    align-items: center;
    gap: ${theme.space[3]};
    min-height: 60px;
    padding: ${theme.space[2]} ${theme.space[4]} ${theme.space[2]}
      calc(${theme.space[3]} + ${$depth * 18}px);
    color: inherit;
    text-decoration: none;
    opacity: ${$locked ? 0.55 : 1};
    transition: background-color ${theme.motion.fast} ${theme.motion.ease};

    &:active {
      background: ${theme.colors.fill};
    }

    &:not(:last-child)::after {
      content: '';
      position: absolute;
      right: 0;
      bottom: 0;
      left: calc(${theme.space[3]} + ${$depth * 18}px + 28px);
      height: 0.5px;
      background: ${theme.colors.separator};
    }
  `}
`;

/** The vertical line joining nodes, with this move's node on it. */
const Rail = styled.span`
  ${({ theme }) => css`
    position: relative;
    display: grid;
    flex-shrink: 0;
    place-items: center;
    align-self: stretch;
    width: 16px;
    margin: -${theme.space[2]} 0;

    &::before {
      content: '';
      position: absolute;
      top: 0;
      bottom: 0;
      left: 50%;
      width: 2px;
      transform: translateX(-50%);
      background: ${theme.colors.fillStrong};
    }
  `}
`;

const Node = styled.span<{ $level: number; $locked: boolean }>`
  ${({ theme, $level, $locked }) => css`
    position: relative;
    width: 14px;
    height: 14px;
    border: 2px solid
      ${$locked ? theme.colors.textTertiary : $level >= 3 ? 'transparent' : theme.colors.dance};
    border-radius: 50%;
    background: ${
      $locked
        ? theme.colors.surface
        : $level === 5
          ? theme.colors.warning
          : $level >= 3
            ? theme.gradients.dance
            : $level > 0
              ? theme.colors.danceSoft
              : theme.colors.surface
    };
  `}
`;

const Body = styled.span`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
`;

const Name = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  overflow-wrap: anywhere;
`;

const Status = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.font.footnote};
    color: ${theme.colors.textSecondary};
  `}
`;

const After = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.font.caption};
    color: ${theme.colors.textTertiary};
  `}
`;

const Chevron = styled.span`
  display: flex;
  flex-shrink: 0;
  color: ${({ theme }) => theme.colors.textTertiary};
`;
