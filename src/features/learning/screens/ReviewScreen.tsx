import { useState } from 'react';
import { useNavigate } from 'react-router';
import styled, { css } from 'styled-components';
import { toLocalDate } from '@/core/lib/dates';
import { Button, CheckIcon, EmptyState, Screen } from '@/ui';
import { QuizRunner, type QuizItem } from '../components/QuizRunner';
import { useDueReviews, usePack } from '../data/hooks';
import type { ContentPack } from '../domain';
import { REVIEW_SESSION_SIZE } from '../labels';

/** Spaced review: questions from earlier lessons that are due today. */
export function ReviewScreen() {
  const pack = usePack();
  const due = useDueReviews(toLocalDate());

  if (pack === undefined || due === undefined) return null;

  return (
    <Screen title="Review" largeTitle={false} backTo="/learn" backLabel="Learn">
      <ReviewSession
        initialItems={toItems(
          pack,
          due.map((review) => review.questionId),
        )}
      />
    </Screen>
  );
}

function toItems(pack: ContentPack | null, questionIds: string[]): QuizItem[] {
  if (!pack) return [];
  const byId = new Map(
    pack.topics.flatMap((topic) =>
      topic.questions.map((question) => [question.id, { question, topicId: topic.id }] as const),
    ),
  );
  return questionIds
    .map((id) => byId.get(id))
    .filter((item): item is QuizItem => item !== undefined)
    .slice(0, REVIEW_SESSION_SIZE);
}

function ReviewSession({ initialItems }: { initialItems: QuizItem[] }) {
  const navigate = useNavigate();
  // Frozen when the session starts: answering a question makes it no longer
  // due, and the session shouldn't shrink under the user.
  const [items] = useState(initialItems);
  const [result, setResult] = useState<{ correct: number; total: number } | null>(null);

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<CheckIcon size={32} />}
        title="Nothing to review"
        message="Questions from your lessons come back here on later days."
        action={<Button onClick={() => void navigate('/learn')}>Back to Learn</Button>}
      />
    );
  }

  if (result) {
    return (
      <Done>
        <strong>
          {result.correct}/{result.total}
        </strong>
        <p>Review done. Right answers come back less often; the ones you missed return tomorrow.</p>
        <Button fullWidth onClick={() => void navigate('/learn')}>
          Back to Learn
        </Button>
      </Done>
    );
  }

  return (
    <QuizRunner
      items={items}
      mode="review"
      onFinish={(correct, total) => {
        setResult({ correct, total });
        window.scrollTo({ top: 0 });
      }}
    />
  );
}

const Done = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: ${theme.space[3]};
    margin-top: ${theme.space[8]};
    text-align: center;

    strong {
      font-size: 3.4rem;
      font-weight: 800;
      color: ${theme.colors.learn};
    }

    p {
      max-width: 34ch;
      margin: 0 0 ${theme.space[5]};
      color: ${theme.colors.textSecondary};
      line-height: 1.5;
    }
  `}
`;
