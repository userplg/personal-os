import { useState } from 'react';
import styled, { css } from 'styled-components';
import { db, type LearningMode } from '@/core/db';
import { reportError } from '@/core/monitoring';
import { recordAnswer } from '../data/progress';
import type { Question } from '../domain';
import { QuestionCard } from './QuestionCard';
import { LearnButton } from './styles';

export interface QuizItem {
  question: Question;
  topicId: string;
}

interface QuizRunnerProps {
  items: QuizItem[];
  mode: LearningMode;
  /** Called once, when the last question has been answered and Finish tapped. */
  onFinish: (correct: number, total: number) => void;
}

/**
 * Steps through questions one at a time. Each answer is saved as soon as it's
 * chosen (so leaving half-way keeps it) and feeds spaced review.
 */
export function QuizRunner({ items, mode, onFinish }: QuizRunnerProps) {
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const item = items[index];
  if (!item) return null;
  const last = index === items.length - 1;

  function choose(choice: number) {
    if (chosen !== null || !item) return;
    setChosen(choice);
    const right = choice === item.question.answer;
    if (right) setCorrect((count) => count + 1);
    recordAnswer(db, { question: item.question, topicId: item.topicId, choice, mode }).catch(
      reportError,
    );
  }

  function next() {
    if (last) {
      onFinish(correct, items.length);
      return;
    }
    setIndex((i) => i + 1);
    setChosen(null);
    window.scrollTo({ top: 0 });
  }

  return (
    <div>
      <Progress aria-label={`Question ${index + 1} of ${items.length}`}>
        {items.map((entry, i) => (
          <Dot key={entry.question.id} $state={i < index ? 'done' : i === index ? 'now' : 'todo'} />
        ))}
      </Progress>
      <QuestionCard question={item.question} chosen={chosen} onChoose={choose} />
      {chosen !== null && (
        <NextArea>
          <LearnButton type="button" onClick={next}>
            {last ? 'Finish' : 'Next question'}
          </LearnButton>
        </NextArea>
      )}
    </div>
  );
}

const Progress = styled.div`
  ${({ theme }) => css`
    display: flex;
    gap: ${theme.space[1]};
    margin: ${theme.space[2]} 0 ${theme.space[5]};
  `}
`;

const Dot = styled.span<{ $state: 'done' | 'now' | 'todo' }>`
  ${({ theme, $state }) => css`
    flex: 1;
    height: 5px;
    border-radius: ${theme.radii.full};
    background: ${
      $state === 'todo'
        ? theme.colors.fillStrong
        : $state === 'now'
          ? theme.colors.learn
          : theme.colors.learnSoft
    };
  `}
`;

const NextArea = styled.div`
  margin-top: ${({ theme }) => theme.space[6]};
`;
