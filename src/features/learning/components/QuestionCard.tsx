import { useMemo } from 'react';
import styled, { css } from 'styled-components';
import { CheckIcon, XIcon } from '@/ui';
import { optionOrder, type Question } from '../domain';
import { QUESTION_TYPE_LABELS } from '../labels';
import { CodeBlock } from './styles';

interface QuestionCardProps {
  question: Question;
  /** The chosen option's original index, or null before answering. */
  chosen: number | null;
  onChoose: (choice: number) => void;
}

/** One question: prompt, optional code, shuffled options, then feedback. */
export function QuestionCard({ question, chosen, onChoose }: QuestionCardProps) {
  const order = useMemo(
    () => optionOrder(question.id, question.options.length),
    [question.id, question.options.length],
  );
  const answered = chosen !== null;
  const right = chosen === question.answer;
  const codeLike = question.type === 'predict_output';

  return (
    <Card>
      <TypeLabel>{QUESTION_TYPE_LABELS[question.type]}</TypeLabel>
      <Prompt>{question.prompt}</Prompt>
      {question.code && (
        <CodeBlock>
          <code>{question.code}</code>
        </CodeBlock>
      )}

      <Options role="radiogroup" aria-label="Answers">
        {order.map((index) => {
          const isAnswer = index === question.answer;
          const isChosen = index === chosen;
          const state = !answered ? 'idle' : isAnswer ? 'right' : isChosen ? 'wrong' : 'other';
          return (
            <Option
              key={index}
              type="button"
              role="radio"
              aria-checked={isChosen}
              disabled={answered}
              $state={state}
              $mono={codeLike}
              onClick={() => onChoose(index)}
            >
              <span>{question.options[index]}</span>
              {state === 'right' && <CheckIcon size={18} aria-label="Right answer" />}
              {state === 'wrong' && <XIcon size={18} aria-label="Your answer" />}
            </Option>
          );
        })}
      </Options>

      {answered && (
        <Feedback $right={right} aria-live="polite">
          <strong>{right ? 'Right' : 'Not quite'}</strong>
          <p>{question.explanation}</p>
        </Feedback>
      )}
    </Card>
  );
}

const Card = styled.section`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.space[4]};
  `}
`;

const TypeLabel = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.font.footnote};
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${theme.colors.learn};
  `}
`;

const Prompt = styled.h2`
  ${({ theme }) => css`
    margin: 0;
    font-size: ${theme.font.title3};
    font-weight: 700;
    line-height: 1.35;
  `}
`;

const Options = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[2]};
`;

type OptionState = 'idle' | 'right' | 'wrong' | 'other';

const Option = styled.button<{ $state: OptionState; $mono: boolean }>`
  ${({ theme, $state, $mono }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.space[3]};
    width: 100%;
    min-height: 52px;
    padding: ${theme.space[3]} ${theme.space[4]};
    border: 1px solid
      ${
        $state === 'right'
          ? theme.colors.success
          : $state === 'wrong'
            ? theme.colors.danger
            : theme.colors.border
      };
    border-radius: ${theme.radii.md};
    background: ${
      $state === 'right'
        ? theme.colors.successSoft
        : $state === 'wrong'
          ? theme.colors.dangerSoft
          : theme.colors.surface
    };
    color: ${
      $state === 'right'
        ? theme.colors.success
        : $state === 'wrong'
          ? theme.colors.danger
          : theme.colors.text
    };
    opacity: ${$state === 'other' ? 0.55 : 1};
    font-family: ${$mono ? theme.font.mono : 'inherit'};
    font-size: ${$mono ? '0.82rem' : theme.font.callout};
    line-height: 1.4;
    text-align: left;
    white-space: pre-wrap;
    transition: transform ${theme.motion.fast} ${theme.motion.ease};

    span {
      flex: 1;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    svg {
      flex-shrink: 0;
    }

    &:active:not(:disabled) {
      transform: scale(0.98);
      background: ${theme.colors.surfaceRaised};
    }

    &:disabled {
      cursor: default;
    }
  `}
`;

const Feedback = styled.div<{ $right: boolean }>`
  ${({ theme, $right }) => css`
    padding: ${theme.space[3]} ${theme.space[4]};
    border-radius: ${theme.radii.md};
    background: ${$right ? theme.colors.successSoft : theme.colors.warningSoft};

    strong {
      color: ${$right ? theme.colors.success : theme.colors.warning};
    }

    p {
      margin: ${theme.space[1]} 0 0;
      font-size: ${theme.font.subheadline};
      line-height: 1.5;
    }
  `}
`;
