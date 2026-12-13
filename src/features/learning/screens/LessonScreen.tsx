import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import styled, { css } from 'styled-components';
import { db } from '@/core/db';
import { toLocalDate } from '@/core/lib/dates';
import { reportError } from '@/core/monitoring';
import { syncLearningDone } from '@/core/reminders';
import { Button, Screen } from '@/ui';
import { LessonBody } from '../components/LessonBody';
import { QuizRunner } from '../components/QuizRunner';
import { LearnButton } from '../components/styles';
import { useDueReviews, usePack } from '../data/hooks';
import { completeLesson } from '../data/progress';
import { percent, type Topic } from '../domain';

/** A lesson: read it, take its quiz, see the result. */
export function LessonScreen() {
  const { topicId } = useParams();
  const pack = usePack();

  if (pack === undefined) return null;
  const topic = pack?.topics.find((t) => t.id === topicId);
  if (!pack || !topic) return <Navigate to="/learn" replace />;
  const number = pack.topics.indexOf(topic) + 1;
  return <Lesson topic={topic} number={number} total={pack.topics.length} key={topic.id} />;
}

type Phase = { kind: 'read' } | { kind: 'quiz' } | { kind: 'done'; correct: number; total: number };

function Lesson({ topic, number, total }: { topic: Topic; number: number; total: number }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>({ kind: 'read' });
  const due = useDueReviews(toLocalDate());

  function startQuiz() {
    setPhase({ kind: 'quiz' });
    window.scrollTo({ top: 0 });
  }

  function finish(correct: number, count: number) {
    completeLesson(db, { topicId: topic.id, correct, total: count })
      .then(() => syncLearningDone()) // stops today's reminders
      .catch(reportError);
    setPhase({ kind: 'done', correct, total: count });
    window.scrollTo({ top: 0 });
  }

  return (
    <Screen
      title={phase.kind === 'read' ? topic.title : 'Quiz'}
      largeTitle={false}
      backTo="/learn"
      backLabel="Learn"
    >
      {phase.kind === 'read' && (
        <>
          <Header>
            <span>
              Lesson {number} of {total}
            </span>
            <h2>{topic.title}</h2>
            <p>{topic.summary}</p>
          </Header>
          <LessonBody source={topic.body} />
          <Footer>
            <LearnButton type="button" onClick={startQuiz}>
              Start quiz · {topic.questions.length} questions
            </LearnButton>
          </Footer>
        </>
      )}

      {phase.kind === 'quiz' && (
        <QuizRunner
          items={topic.questions.map((question) => ({ question, topicId: topic.id }))}
          mode="lesson"
          onFinish={finish}
        />
      )}

      {phase.kind === 'done' && (
        <Result>
          <Score>
            {phase.correct}
            <small>/{phase.total}</small>
          </Score>
          <h2>
            {phase.correct === phase.total
              ? 'All right. Nice work.'
              : percent(phase.correct, phase.total) >= 50
                ? 'Lesson done'
                : 'Lesson done: worth another read'}
          </h2>
          <p>
            These questions will come back for review over the next days, sooner for the ones you
            missed.
          </p>
          <Actions>
            {due && due.length > 0 && (
              <LearnButton type="button" onClick={() => void navigate('/learn/review')}>
                Review {due.length} due {due.length === 1 ? 'question' : 'questions'}
              </LearnButton>
            )}
            <Button variant="tinted" fullWidth onClick={() => setPhase({ kind: 'read' })}>
              Read the lesson again
            </Button>
            <Button variant="plain" fullWidth onClick={() => void navigate('/learn')}>
              Back to Learn
            </Button>
          </Actions>
        </Result>
      )}
    </Screen>
  );
}

const Header = styled.div`
  ${({ theme }) => css`
    margin: ${theme.space[3]} 0 ${theme.space[5]};

    span {
      font-size: ${theme.font.footnote};
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: ${theme.colors.learn};
    }

    h2 {
      margin: ${theme.space[1]} 0 0;
      font-size: ${theme.font.title1};
      font-weight: 800;
      letter-spacing: -0.02em;
      line-height: 1.2;
    }

    p {
      margin: ${theme.space[2]} 0 0;
      color: ${theme.colors.textSecondary};
    }
  `}
`;

const Footer = styled.div`
  margin: ${({ theme }) => `${theme.space[8]} 0 ${theme.space[4]}`};
`;

const Result = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: ${theme.space[8]};
    text-align: center;

    h2 {
      margin: ${theme.space[3]} 0 0;
      font-size: ${theme.font.title2};
      font-weight: 800;
    }

    p {
      max-width: 34ch;
      margin: ${theme.space[2]} 0 0;
      color: ${theme.colors.textSecondary};
      line-height: 1.5;
    }
  `}
`;

const Score = styled.p`
  ${({ theme }) => css`
    font-family: ${theme.font.display};
    && {
      margin: 0;
      font-size: 3.4rem;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: ${theme.colors.learn};
      line-height: 1;
    }

    small {
      font-size: ${theme.font.title2};
      color: ${theme.colors.textSecondary};
    }
  `}
`;

const Actions = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.space[3]};
    width: 100%;
    margin-top: ${theme.space[8]};
  `}
`;
