import { useNavigate } from 'react-router';
import styled, { css, keyframes, useTheme } from 'styled-components';
import { db } from '@/core/db';
import { formatWeight } from '@/core/lib/units';
import { reportError } from '@/core/monitoring';
import { useSettings } from '@/core/settings';
import {
  ChevronRightIcon,
  DumbbellIcon,
  FlameIcon,
  IconBadge,
  ListRow,
  ListSection,
  Screen,
  SearchIcon,
} from '@/ui';
import { useActiveWorkout, useExercises, useWorkoutHistory } from '../data/hooks';
import { startWorkout } from '../data/workouts';
import { formatClock, formatDuration } from '../domain';
import { useNow } from '../hooks/useNow';

const todayFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

export function GymHomeScreen() {
  const navigate = useNavigate();
  const theme = useTheme();
  const { weightUnit } = useSettings();
  const active = useActiveWorkout();
  const history = useWorkoutHistory();
  const exercises = useExercises();
  const now = useNow(1000);

  async function handleStart() {
    try {
      const workout = await startWorkout(db);
      void navigate(`/gym/workouts/${workout.id}/log`);
    } catch (error) {
      reportError(error);
    }
  }

  return (
    <Screen title="Gym" eyebrow={todayFormat.format(now)}>
      {active ? (
        <LiveCard type="button" onClick={() => void navigate(`/gym/workouts/${active.id}/log`)}>
          <LiveHeader>
            <LiveDot />
            Workout in progress
          </LiveHeader>
          <LiveName>{active.name}</LiveName>
          <LiveFooter>
            <LiveClock>{formatClock((now - active.startedAt) / 1000)}</LiveClock>
            <ResumePill>
              Resume <ChevronRightIcon size={14} />
            </ResumePill>
          </LiveFooter>
        </LiveCard>
      ) : (
        active !== undefined && (
          <HeroCard type="button" onClick={() => void handleStart()}>
            <HeroIcon>
              <FlameIcon size={26} />
            </HeroIcon>
            <HeroText>
              <HeroTitle>Start workout</HeroTitle>
              <HeroSubtitle>Log sets as you go — previous numbers included.</HeroSubtitle>
            </HeroText>
            <ChevronRightIcon size={20} />
          </HeroCard>
        )
      )}

      <ListSection header="Library">
        <ListRow
          leading={
            <IconBadge $color={theme.colors.accent} $background={theme.colors.accentSoft}>
              <SearchIcon size={18} />
            </IconBadge>
          }
          label="Exercises"
          subtitle={exercises ? `${exercises.length} exercises` : undefined}
          to="/gym/exercises"
        />
      </ListSection>

      <ListSection
        header="History"
        headerDetail={history && history.length > 0 ? `${history.length} workouts` : undefined}
        footer={history?.length === 0 ? 'Finished workouts will appear here.' : undefined}
      >
        {history?.length === 0 && <ListRow label="No workouts yet" />}
        {history?.map(({ workout, setCount, volumeKg, exerciseNames }) => (
          <ListRow
            key={workout.id}
            to={`/gym/workouts/${workout.id}`}
            leading={
              <IconBadge $color={theme.colors.gym} $background={theme.colors.gymSoft}>
                <DumbbellIcon size={18} />
              </IconBadge>
            }
            label={workout.name}
            subtitle={[
              formatDuration((workout.endedAt ?? workout.startedAt) - workout.startedAt),
              `${setCount} ${setCount === 1 ? 'set' : 'sets'}`,
              volumeKg > 0 ? formatWeight(volumeKg, weightUnit) : null,
              exerciseNames.length > 0
                ? exerciseNames.slice(0, 2).join(', ') + (exerciseNames.length > 2 ? '…' : '')
                : null,
            ]
              .filter(Boolean)
              .join(' · ')}
            detail={dateFormat.format(workout.startedAt)}
          />
        ))}
      </ListSection>
    </Screen>
  );
}

const cardBase = css`
  ${({ theme }) => css`
    display: flex;
    width: 100%;
    margin-bottom: ${theme.space[8]};
    padding: ${theme.space[5]};
    border: 0;
    border-radius: ${theme.radii.xl};
    color: #fff;
    text-align: left;
    transition: transform ${theme.motion.fast} ${theme.motion.ease};

    &:active {
      transform: scale(0.98);
    }
  `}
`;

const HeroCard = styled.button`
  ${cardBase}
  ${({ theme }) => css`
    align-items: center;
    gap: ${theme.space[4]};
    background: ${theme.gradients.gym};
    box-shadow: ${theme.shadows.glowGym};
  `}
`;

const HeroIcon = styled.span`
  ${({ theme }) => css`
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 52px;
    height: 52px;
    border-radius: ${theme.radii.lg};
    background: rgba(255, 255, 255, 0.2);
  `}
`;

const HeroText = styled.span`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
`;

const HeroTitle = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.font.display};
    font-size: ${theme.font.title2};
    font-weight: 800;
    letter-spacing: -0.01em;
  `}
`;

const HeroSubtitle = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.font.subheadline};
    opacity: 0.88;
  `}
`;

const pulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(255, 122, 69, 0.7); }
  70% { box-shadow: 0 0 0 10px rgba(255, 122, 69, 0); }
  100% { box-shadow: 0 0 0 0 rgba(255, 122, 69, 0); }
`;

const LiveCard = styled.button`
  ${cardBase}
  ${({ theme }) => css`
    flex-direction: column;
    gap: ${theme.space[2]};
    border: 1px solid rgba(255, 122, 69, 0.4);
    background:
      radial-gradient(120% 140% at 100% 0%, rgba(255, 77, 109, 0.22), transparent 55%),
      ${theme.colors.surface};
    color: ${theme.colors.text};
    box-shadow: ${theme.shadows.card};
  `}
`;

const LiveHeader = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.space[2]};
    font-size: ${theme.font.caption};
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${theme.colors.gym};
  `}
`;

const LiveDot = styled.span`
  ${({ theme }) => css`
    width: 8px;
    height: 8px;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.gym};
    animation: ${pulse} 1.8s infinite;
  `}
`;

const LiveName = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.font.display};
    font-size: ${theme.font.title2};
    font-weight: 800;
  `}
`;

const LiveFooter = styled.span`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
`;

const LiveClock = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.font.display};
    font-size: ${theme.font.title1};
    font-weight: 800;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  `}
`;

const ResumePill = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 8px 14px;
    border-radius: ${theme.radii.full};
    background: ${theme.gradients.gym};
    color: #fff;
    font-size: ${theme.font.subheadline};
    font-weight: 700;
  `}
`;
