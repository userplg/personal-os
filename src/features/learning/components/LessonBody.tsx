import { Fragment, useMemo } from 'react';
import styled, { css } from 'styled-components';
import { parseLesson, type Inline } from '../domain';
import { CodeBlock, InlineCode } from './styles';

function InlineText({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={index}>
          {part.kind === 'code' ? (
            <InlineCode>{part.text}</InlineCode>
          ) : part.kind === 'bold' ? (
            <strong>{part.text}</strong>
          ) : (
            part.text
          )}
        </Fragment>
      ))}
    </>
  );
}

/** Renders a lesson written in the small Markdown subset (see domain/markdown.ts). */
export function LessonBody({ source }: { source: string }) {
  const blocks = useMemo(() => parseLesson(source), [source]);
  return (
    <Article>
      {blocks.map((block, index) => {
        if (block.kind === 'code') {
          return (
            <CodeBlock key={index} aria-label={`${block.language} code`}>
              <code>{block.code}</code>
            </CodeBlock>
          );
        }
        if (block.kind === 'list') {
          return (
            <ul key={index}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  <InlineText parts={item} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index}>
            <InlineText parts={block.content} />
          </p>
        );
      })}
    </Article>
  );
}

const Article = styled.article`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.space[4]};
    font-size: ${theme.font.callout};
    line-height: 1.6;

    p,
    ul {
      margin: 0;
    }

    ul {
      display: flex;
      flex-direction: column;
      gap: ${theme.space[2]};
      padding-left: 1.2em;
    }

    li::marker {
      color: ${theme.colors.learn};
    }

    strong {
      font-weight: 700;
      color: ${theme.colors.text};
    }
  `}
`;
