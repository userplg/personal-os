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

/** A floating, frosted pill tab bar, hovering just above the home indicator. */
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
    right: calc(${theme.layout.tabBarGap} + ${theme.layout.safeRight});
    bottom: ${theme.layout.tabBarBottom};
    left: calc(${theme.layout.tabBarGap} + ${theme.layout.safeLeft});
    z-index: 20;
    display: flex;
    gap: ${theme.space[1]};
    max-width: 420px;
    height: ${theme.layout.tabBarHeight};
    margin: 0 auto;
    padding: 6px;
    border: 0.5px solid ${theme.colors.border};
    border-radius: ${theme.radii.full};
    background: ${theme.colors.glass};
    box-shadow: ${theme.shadows.floating};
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
    border-radius: ${theme.radii.full};
    color: ${theme.colors.textSecondary};
    font-size: ${theme.font.tab};
    font-weight: 600;
    text-decoration: none;
    transition:
      background-color ${theme.motion.medium} ${theme.motion.ease},
      color ${theme.motion.medium} ${theme.motion.ease};

    &[aria-current='page'] {
      background: ${theme.colors.accentSoft};
      color: ${theme.colors.accent};
    }

    &:active {
      transform: scale(0.96);
    }
  `}
`;
