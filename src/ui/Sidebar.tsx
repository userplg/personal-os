import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import styled, { css } from 'styled-components';
import type { TabItem } from './TabBar';

interface SidebarProps {
  items: readonly TabItem[];
  /** The app name and mark at the top. */
  brand: ReactNode;
  /** Pinned to the bottom, e.g. a small illustration. */
  footer?: ReactNode;
}

/**
 * The navigation on wide screens (PC, tablet landscape). It replaces the
 * floating tab bar from `theme.layout.wideBreakpoint` up; below that it is hidden.
 */
export function Sidebar({ items, brand, footer }: SidebarProps) {
  return (
    <Panel aria-label="Main">
      <Brand>{brand}</Brand>
      <Items>
        {items.map((item) => (
          <Item key={item.to} to={item.to} end={item.end}>
            {item.icon}
            <span>{item.label}</span>
          </Item>
        ))}
      </Items>
      {footer && <Footer>{footer}</Footer>}
    </Panel>
  );
}

const Panel = styled.nav`
  ${({ theme }) => css`
    display: none;

    @media (min-width: ${theme.layout.wideBreakpoint}) {
      position: fixed;
      inset: 0 auto 0 0;
      z-index: 20;
      display: flex;
      flex-direction: column;
      width: ${theme.layout.sidebarWidth};
      padding: calc(${theme.space[5]} + ${theme.layout.safeTop}) ${theme.space[3]} ${theme.space[4]}
        calc(${theme.space[3]} + ${theme.layout.safeLeft});
      border-right: 0.5px solid ${theme.colors.border};
      background: ${theme.colors.sidebar};
    }
  `}
`;

const Brand = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.space[2]};
    padding: 0 ${theme.space[3]} ${theme.space[5]};
    font-family: ${theme.font.display};
    font-size: ${theme.font.callout};
    font-weight: 700;
  `}
`;

const Items = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const Item = styled(NavLink)`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.space[3]};
    min-height: 40px;
    padding: 0 ${theme.space[3]};
    border-radius: ${theme.radii.sm};
    color: ${theme.colors.textSecondary};
    font-family: ${theme.font.display};
    font-size: ${theme.font.subheadline};
    font-weight: 600;
    text-decoration: none;
    transition:
      background ${theme.motion.fast} ${theme.motion.ease},
      color ${theme.motion.fast} ${theme.motion.ease};

    &:hover {
      background: ${theme.colors.fill};
      color: ${theme.colors.text};
    }

    &.active {
      background: ${theme.colors.surface};
      box-shadow: ${theme.shadows.card};
      color: ${theme.colors.accent};
    }
  `}
`;

const Footer = styled.div`
  margin-top: auto;
`;
