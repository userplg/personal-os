import styled, { css } from 'styled-components';

/** A scrollable block of code. */
export const CodeBlock = styled.pre`
  ${({ theme }) => css`
    overflow-x: auto;
    margin: 0;
    padding: ${theme.space[3]} ${theme.space[4]};
    border: 0.5px solid ${theme.colors.border};
    border-radius: ${theme.radii.md};
    background: ${theme.colors.codeBg};
    color: ${theme.colors.codeText};
    font-family: ${theme.font.mono};
    font-size: 0.78rem;
    line-height: 1.55;
    tab-size: 4;
    -webkit-overflow-scrolling: touch;

    code {
      font-family: inherit;
    }
  `}
`;

/** Inline `code` inside text. */
export const InlineCode = styled.code`
  ${({ theme }) => css`
    padding: 1px 5px;
    border-radius: 5px;
    background: ${theme.colors.fill};
    font-family: ${theme.font.mono};
    font-size: 0.86em;
    overflow-wrap: anywhere;
  `}
`;

/** A wide call-to-action button in the learning colours. */
export const LearnButton = styled.button`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: ${theme.space[2]};
    width: 100%;
    min-height: 54px;
    padding: 0 ${theme.space[5]};
    border: 0;
    border-radius: ${theme.radii.lg};
    background: ${theme.gradients.learn};
    box-shadow: ${theme.shadows.glowLearn};
    color: #fff;
    font-size: ${theme.font.callout};
    font-weight: 700;

    &:active:not(:disabled) {
      transform: scale(0.98);
    }

    &:disabled {
      opacity: 0.4;
    }
  `}
`;
