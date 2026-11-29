import styled, { css } from 'styled-components';

/** An uppercase section heading with an optional detail on the right. */
export const SectionHeading = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: ${theme.space[2]};
    margin: 0 ${theme.space[1]} ${theme.space[2]};

    h2 {
      margin: 0;
      font-size: ${theme.font.footnote};
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: ${theme.colors.textSecondary};
    }

    span,
    a {
      font-size: ${theme.font.footnote};
      color: ${theme.colors.textTertiary};
      text-decoration: none;
    }

    a {
      color: ${theme.colors.dance};
      font-weight: 600;
    }
  `}
`;

/** A grid of VideoThumbs. */
export const VideoGrid = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
    gap: ${theme.space[3]};
    margin-bottom: ${theme.space[3]};
  `}
`;

/** A thin rounded progress bar; `$ratio` is 0–1. */
export const ProgressTrack = styled.span<{ $ratio: number }>`
  ${({ theme, $ratio }) => css`
    position: relative;
    display: block;
    overflow: hidden;
    height: 6px;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.fill};

    &::after {
      content: '';
      position: absolute;
      inset: 0 auto 0 0;
      width: ${Math.round(Math.min(1, Math.max(0, $ratio)) * 100)}%;
      border-radius: inherit;
      background: ${theme.gradients.dance};
    }
  `}
`;
