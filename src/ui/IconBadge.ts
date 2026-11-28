import styled, { css } from 'styled-components';

/** A small rounded square holding an icon, used as a row's leading badge. */
export const IconBadge = styled.span<{ $color?: string; $background?: string }>`
  ${({ theme, $color, $background }) => css`
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: ${theme.radii.sm};
    background: ${$background ?? theme.colors.accentSoft};
    color: ${$color ?? theme.colors.accent};
  `}
`;
