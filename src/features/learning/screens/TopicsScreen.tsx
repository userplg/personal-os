import styled, { css } from 'styled-components';
import { toLocalDate } from '@/core/lib/dates';
import { CheckIcon, ListRow, ListSection, Screen } from '@/ui';
import { useCompletions, usePack } from '../data/hooks';
import { pickTodaysTopic } from '../domain';

/** Every lesson in order: done, today's, or still to come. Any can be opened. */
export function TopicsScreen() {
  const pack = usePack();
  const completions = useCompletions();

  if (!pack || !completions) {
    return (
      <Screen title="All lessons" largeTitle={false} backTo="/learn" backLabel="Learn">
        {null}
      </Screen>
    );
  }

  const finished = new Set(completions.map((c) => c.topicId));
  const todays = pickTodaysTopic(pack.topics, completions, toLocalDate());

  return (
    <Screen title="All lessons" largeTitle={false} backTo="/learn" backLabel="Learn">
      <ListSection
        header={pack.title}
        headerDetail={`${finished.size} of ${pack.topics.length} done`}
        footer="Lessons come in this order, one a day, but you can open any of them early."
      >
        {pack.topics.map((topic, index) => (
          <ListRow
            key={topic.id}
            leading={
              <Number $done={finished.has(topic.id)} $today={topic.id === todays?.id}>
                {finished.has(topic.id) ? <CheckIcon size={14} /> : index + 1}
              </Number>
            }
            label={topic.title}
            subtitle={topic.id === todays?.id ? `Today · ${topic.summary}` : topic.summary}
            to={`/learn/topics/${topic.id}`}
          />
        ))}
      </ListSection>
    </Screen>
  );
}

const Number = styled.span<{ $done: boolean; $today: boolean }>`
  ${({ theme, $done, $today }) => css`
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 30px;
    height: 30px;
    border: 1.5px solid ${$today ? theme.colors.learn : 'transparent'};
    border-radius: 50%;
    background: ${$done ? theme.colors.learnSoft : theme.colors.fill};
    color: ${$done || $today ? theme.colors.learn : theme.colors.textSecondary};
    font-size: ${theme.font.footnote};
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  `}
`;
