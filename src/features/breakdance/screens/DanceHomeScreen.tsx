import { Link } from 'react-router';
import styled, { css } from 'styled-components';
import { DANCE_BRANCHES } from '@/core/db';
import { startOfWeek, toLocalDate } from '@/core/lib/dates';
import { useSettings } from '@/core/settings';
import { ListRow, ListSection, PlusIcon, Screen, StatGrid } from '@/ui';
import { LevelMeter } from '../components/LevelMeter';
import { ProgressTrack, SectionHeading } from '../components/styles';
import { useMoves, usePractices } from '../data/hooks';
import { formatMinutes, progressByBranch, progressOf, suggestNext, summariseWeek } from '../domain';
import { BRANCH_LABELS, LEVEL_LABELS } from '../labels';
import { PracticeRow } from '../components/PracticeRow';

/** The breakdance hub: overall progress, what to practise next, the tree's branches. */
export function DanceHomeScreen() {
  const { weekStart } = useSettings();
  const moves = useMoves();
  const practices = usePractices();

  if (!moves || !practices)
    return (
      <Screen title="Breakdance" eyebrow="Skill tree">
        {null}
      </Screen>
    );

  const overall = progressOf(moves);
  const byBranch = progressByBranch(moves);
  const next = suggestNext(moves);
  const week = summariseWeek(
    practices.map((p) => p.practice),
    startOfWeek(toLocalDate(), weekStart),
  );

  return (
    <Screen title="Breakdance" eyebrow="Skill tree">
      <Hero>
        <HeroTop>
          <div>
            <HeroNumber>
              {overall.clean}
              <small> / {overall.moves}</small>
            </HeroNumber>
            <HeroLabel>moves clean</HeroLabel>
          </div>
          <LogButton to="/dance/practice/new">
            <PlusIcon size={18} />
            Log practice
          </LogButton>
        </HeroTop>
        <HeroTrack $ratio={overall.ratio} aria-hidden="true" />
        <HeroFoot>
          {Math.round(overall.ratio * 100)}% of the tree · {overall.mastered} battle-ready
        </HeroFoot>
      </Hero>

      <StatGrid
        stats={[
          { label: 'Sessions this week', value: week.sessions },
          { label: 'Practised this week', value: formatMinutes(week.minutes) },
        ]}
      />

      {next.length > 0 && (
        <ListSection header="Practise next" footer="Unlocked moves you haven't got clean yet.">
          {next.map((move) => (
            <ListRow
              key={move.id}
              label={move.name}
              subtitle={`${BRANCH_LABELS[move.branch]} · ${LEVEL_LABELS[move.level]}`}
              control={<LevelMeter level={move.level} />}
              to={`/dance/moves/${move.id}`}
            />
          ))}
        </ListSection>
      )}

      <ListSection header="Skill tree">
        {DANCE_BRANCHES.map((branch) => {
          const progress = byBranch.get(branch)!;
          return (
            <ListRow
              key={branch}
              label={BRANCH_LABELS[branch]}
              subtitle={
                <BranchSubtitle>
                  <span>
                    {progress.clean} of {progress.moves} clean
                  </span>
                  <ProgressTrack $ratio={progress.ratio} aria-hidden="true" />
                </BranchSubtitle>
              }
              to={`/dance/branches/${branch}`}
            />
          );
        })}
      </ListSection>

      <SectionHeading>
        <h2>Recent practice</h2>
        {practices.length > 0 && <Link to="/dance/practice">See all</Link>}
      </SectionHeading>
      <ListSection>
        {practices.length === 0 ? (
          <ListRow label="No practice logged yet" subtitle="Tap Log practice after a session." />
        ) : (
          practices
            .slice(0, 3)
            .map((entry) => <PracticeRow key={entry.practice.id} entry={entry} />)
        )}
      </ListSection>
    </Screen>
  );
}

const Hero = styled.section`
  ${({ theme }) => css`
    margin-bottom: ${theme.space[5]};
    padding: ${theme.space[5]};
    border-radius: ${theme.radii.xl};
    background: ${theme.gradients.dance};
    box-shadow: ${theme.shadows.glowDance};
    color: #fff;
  `}
`;

const HeroTop = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space[3]};
`;

const HeroNumber = styled.p`
  ${({ theme }) => css`
    font-family: ${theme.font.display};
    margin: 0;
    font-size: 2.6rem;
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1;
    font-variant-numeric: tabular-nums;

    small {
      font-size: ${theme.font.title3};
      font-weight: 700;
      opacity: 0.75;
    }
  `}
`;

const HeroLabel = styled.p`
  ${({ theme }) => css`
    margin: ${theme.space[1]} 0 0;
    font-size: ${theme.font.subheadline};
    font-weight: 600;
    opacity: 0.85;
  `}
`;

const LogButton = styled(Link)`
  ${({ theme }) => css`
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: ${theme.space[1]};
    min-height: 40px;
    padding: 0 ${theme.space[4]};
    border-radius: ${theme.radii.full};
    background: rgba(255, 255, 255, 0.22);
    color: #fff;
    font-size: ${theme.font.subheadline};
    font-weight: 700;
    text-decoration: none;

    &:active {
      background: rgba(255, 255, 255, 0.32);
    }
  `}
`;

const HeroTrack = styled(ProgressTrack)`
  ${({ theme }) => css`
    height: 8px;
    margin-top: ${theme.space[4]};
    background: rgba(255, 255, 255, 0.25);

    &::after {
      background: #fff;
    }
  `}
`;

const HeroFoot = styled.p`
  ${({ theme }) => css`
    margin: ${theme.space[2]} 0 0;
    font-size: ${theme.font.footnote};
    font-weight: 600;
    opacity: 0.85;
  `}
`;

const BranchSubtitle = styled.span`
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-width: 220px;
`;
