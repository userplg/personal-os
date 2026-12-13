import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import styled, { css } from 'styled-components';

export interface TabItem {
  to: string;
  label: string;
  icon: ReactNode;
  /** Active only on an exact match (for the "/" tab). */
  end?: boolean;
}

/** A frosted tab bar docked to the bottom edge, like a native iOS tab bar. */
export function TabBar({ items }: { items: readonly TabItem[] }) {
  return (
    <Bar aria-label="Main">
      {items.map((item) => (
        <Tab key={item.to} to={item.to} end={item.end}>
          {item.icon}
          <span>{item.label}</span>
        </Tab>
      ))}
    </Bar>
  );
}

const Bar = styled.nav`
  ${({ theme }) => css`
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 20;
    display: flex;
    height: calc(${theme.layout.tabBarHeight} + ${theme.layout.safeBottom});
    padding: 0 ${theme.layout.safeRight} ${theme.layout.safeBottom} ${theme.layout.safeLeft};
    border-top: 0.5px solid ${theme.colors.separator};
    background: ${theme.colors.glass};
    -webkit-backdrop-filter: ${theme.blur};
    backdrop-filter: ${theme.blur};

    @media (min-width: ${theme.layout.wideBreakpoint}) {
      display: none;
    }
  `}
`;

const Tab = styled(NavLink)`
  ${({ theme }) => css`
    font-family: ${theme.font.display};
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    color: ${theme.colors.textSecondary};
    font-size: ${theme.font.tab};
    font-weight: 600;
    text-decoration: none;
    transition:
      background-color ${theme.motion.medium} ${theme.motion.ease},
      color ${theme.motion.medium} ${theme.motion.ease};

    &[aria-current='page'] {
      color: ${theme.colors.accent};
    }

    &:active {
      transform: scale(0.96);
    }
  `}
`;
