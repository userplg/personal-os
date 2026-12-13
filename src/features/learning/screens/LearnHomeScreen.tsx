import { Link } from 'react-router';
import styled, { css, useTheme } from 'styled-components';
import { toLocalDate } from '@/core/lib/dates';
import {
  BookIcon,
  CheckIcon,
  ChevronRightIcon,
  ClockIcon,
  EmptyState,
  FlameIcon,
  IconBadge,
  ListRow,
  ListSection,
  Screen,
  StatGrid,
} from '@/ui';
import { useAnswerStats, useCompletions, useDueReviews, usePack } from '../data/hooks';
import { computeStreak, percent, pickTodaysTopic } from '../domain';

/** The learning hub: streak, today's lesson, reviews due, progress. */
export function LearnHomeScreen() {
  const theme = useTheme();
  const today = toLocalDate();
  const pack = usePack();
  const completions = useCompletions();
  const due = useDueReviews(today);
  const stats = useAnswerStats(today);

  if (pack === null) {
    return (
      <Screen title="Learn" eyebrow="Daily Java">
        <EmptyState
          title="Lessons couldn't load"
          message="Connect to the internet once so the lessons can download, then try again."
        />
      </Screen>
    );
  }
  if (!pack || !completions || !due || !stats) {
    return (
      <Screen title="Learn" eyebrow="Daily Java">
        {null}
      </Screen>
    );
  }

  const streak = computeStreak(
    completions.map((c) => c.localDate),
    today,
  );
  const topic = pickTodaysTopic(pack.topics, completions, today);
  const todays = completions.filter((c) => c.localDate === today && c.topicId === topic?.id).at(-1);
  const finished = new Set(completions.map((c) => c.topicId));
  const lessonNumber = topic ? pack.topics.indexOf(topic) + 1 : 0;

  return (
    <Screen title="Learn" eyebrow="Daily Java">
      <Hero>
        <FlameWrap aria-hidden="true">
          <FlameIcon size={30} />
        </FlameWrap>
        <div>
          <HeroNumber>
            {streak.current} <small>{streak.current === 1 ? 'day' : 'days'}</small>
          </HeroNumber>
          <HeroText>
            {streak.doneToday
              ? `Today's done · best ${streak.best}`
              : streak.current > 0
                ? "Do today's lesson to keep your streak"
                : 'Do a lesson today to start a streak'}
          </HeroText>
        </div>
      </Hero>

      {topic && (
        <TodayCard to={`/learn/topics/${topic.id}`}>
          <TodayLabel>
            {todays ? (
              <>
                <CheckIcon size={14} /> Done today · {todays.correct}/{todays.total}
              </>
            ) : (
              `Today's lesson · ${lessonNumber} of ${pack.topics.length}`
            )}
          </TodayLabel>
          <TodayTitle>{topic.title}</TodayTitle>
          <TodaySummary>{topic.summary}</TodaySummary>
          <TodayAction>
            {todays ? 'Read again' : 'Start · about 5 min'}
            <ChevronRightIcon size={16} />
          </TodayAction>
        </TodayCard>
      )}

      <ListSection>
        <ListRow
          leading={
            <IconBadge $color={theme.colors.learn} $background={theme.colors.learnSoft}>
              <ClockIcon size={18} />
            </IconBadge>
          }
          label="Review"
          subtitle={
            due.length === 0
              ? 'Nothing due. Questions come back here on later days.'
              : `${due.length} ${due.length === 1 ? 'question' : 'questions'} due`
          }
          to={due.length > 0 ? '/learn/review' : undefined}
        />
        <ListRow
          leading={
            <IconBadge $color={theme.colors.learn} $background={theme.colors.learnSoft}>
              <BookIcon size={18} />
            </IconBadge>
          }
          label="All lessons"
          subtitle={`${finished.size} of ${pack.topics.length} done`}
          to="/learn/topics"
        />
      </ListSection>

      <StatGrid
        stats={[
          { label: 'Lessons done', value: `${finished.size}/${pack.topics.length}` },
          {
            label: 'Accuracy, 30 days',
            value: stats.answered === 0 ? '–' : `${percent(stats.correct, stats.answered)}%`,
            note: stats.answered > 0 ? `${stats.answered} answers` : undefined,
          },
        ]}
      />
    </Screen>
  );
}

const Hero = styled.section`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.space[4]};
    margin-bottom: ${theme.space[4]};
    padding: ${theme.space[5]};
    border-radius: ${theme.radii.xl};
    background: ${theme.gradients.learn};
    box-shadow: ${theme.shadows.glowLearn};
    color: #fff;
  `}
`;

const FlameWrap = styled.span`
  ${({ theme }) => css`
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 56px;
    height: 56px;
    border-radius: ${theme.radii.lg};
    background: rgba(255, 255, 255, 0.22);
  `}
`;

const HeroNumber = styled.p`
  ${({ theme }) => css`
    font-family: ${theme.font.display};
    margin: 0;
    font-size: 2.2rem;
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1;

    small {
      font-size: ${theme.font.title3};
      font-weight: 700;
      opacity: 0.85;
    }
  `}
`;

const HeroText = styled.p`
  ${({ theme }) => css`
    margin: ${theme.space[1]} 0 0;
    font-size: ${theme.font.subheadline};
    font-weight: 600;
    opacity: 0.9;
  `}
`;

const TodayCard = styled(Link)`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.space[1]};
    margin-bottom: ${theme.space[6]};
    padding: ${theme.space[5]};
    border: 0.5px solid ${theme.colors.border};
    border-radius: ${theme.radii.xl};
    background: ${theme.colors.surface};
    box-shadow: ${theme.shadows.card};
    color: inherit;
    text-decoration: none;

    &:active {
      transform: scale(0.99);
    }
  `}
`;

const TodayLabel = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: ${theme.font.footnote};
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: ${theme.colors.learn};
  `}
`;

const TodayTitle = styled.h2`
  ${({ theme }) => css`
    margin: ${theme.space[1]} 0 0;
    font-size: ${theme.font.title2};
    font-weight: 800;
    letter-spacing: -0.01em;
  `}
`;

const TodaySummary = styled.p`
  ${({ theme }) => css`
    margin: 0;
    color: ${theme.colors.textSecondary};
  `}
`;

const TodayAction = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: 2px;
    margin-top: ${theme.space[3]};
    font-weight: 700;
    color: ${theme.colors.learn};
  `}
`;
