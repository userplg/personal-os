import { Navigate, useNavigate, useParams } from 'react-router';
import styled, { css } from 'styled-components';
import { DANCE_BRANCHES, type DanceBranch } from '@/core/db';
import { ListSection, NavButton, PlusIcon, Screen } from '@/ui';
import { ProgressTrack } from '../components/styles';
import { TreeNodeRow } from '../components/TreeNodeRow';
import { useMoves } from '../data/hooks';
import { blockingPrerequisites, indexMoves, layoutBranch, progressOf } from '../domain';
import { BRANCH_BLURBS, BRANCH_LABELS } from '../labels';

const isBranch = (value: string | undefined): value is DanceBranch =>
  DANCE_BRANCHES.includes(value as DanceBranch);

/** One branch of the skill tree, as a vertical tree of moves. */
export function BranchScreen() {
  const { branch } = useParams();
  const navigate = useNavigate();
  const moves = useMoves();

  if (!isBranch(branch)) return <Navigate to="/dance" replace />;

  const nodes = moves ? layoutBranch(branch, moves) : [];
  const index = indexMoves(moves ?? []);
  const progress = progressOf(nodes.map((node) => node.move));

  return (
    <Screen
      title={BRANCH_LABELS[branch]}
      largeTitle={false}
      backTo="/dance"
      backLabel="Breakdance"
      actions={
        <NavButton
          ariaLabel="Add a move"
          onClick={() => void navigate(`/dance/moves/new?branch=${branch}`)}
        >
          <PlusIcon size={22} />
        </NavButton>
      }
    >
      <Summary>
        <p>{BRANCH_BLURBS[branch]}</p>
        <strong>
          {progress.clean} of {progress.moves} clean
        </strong>
        <ProgressTrack $ratio={progress.ratio} aria-hidden="true" />
      </Summary>

      {moves && (
        <ListSection footer="A move unlocks once the moves before it are Clean (level 3). You can still open and practise locked moves.">
          {nodes.length === 0 ? (
            <EmptyRow>No moves in this branch. Tap + to add one.</EmptyRow>
          ) : (
            nodes.map((node) => (
              <TreeNodeRow
                key={node.move.id}
                node={node}
                waitingFor={blockingPrerequisites(node.move, index).map((pre) => pre.name)}
              />
            ))
          )}
        </ListSection>
      )}
    </Screen>
  );
}

const Summary = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.space[2]};
    margin: ${theme.space[3]} ${theme.space[1]} ${theme.space[5]};

    p {
      margin: 0;
      color: ${theme.colors.textSecondary};
    }

    strong {
      font-size: ${theme.font.title3};
      font-weight: 800;
    }
  `}
`;

const EmptyRow = styled.p`
  ${({ theme }) => css`
    margin: 0;
    padding: ${theme.space[4]};
    color: ${theme.colors.textSecondary};
  `}
`;
