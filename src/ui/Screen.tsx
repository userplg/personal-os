import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import styled, { css } from 'styled-components';
import { ChevronLeftIcon } from './icons';
import { bottomInset } from './theme';

interface ScreenProps {
  title: string;
  children: ReactNode;
  /** Large title (top-level screens) that scrolls away with the content. Detail screens use a compact title in a fixed bar. */
  largeTitle?: boolean;
  /** Small line above the large title, e.g. today's date. */
  eyebrow?: ReactNode;
  /** Shows a back button; navigates back, or to this path if there is no history. */
  backTo?: string;
  backLabel?: string;
  /** Buttons on the right of the navigation bar. */
  actions?: ReactNode;
  /** Leading content instead of a back button (e.g. "Cancel"). */
  leading?: ReactNode;
  /** Wider content on large screens (Home card grid). */
  wide?: boolean;
}

/**
 * A screen. Top-level screens have a large title whose bar scrolls away with
 * the content, so nothing stays pinned at the top. Detail screens keep a
 * compact frosted bar with the back button and title.
 */
export function Screen({
  title,
  children,
  largeTitle = true,
  eyebrow,
  backTo,
  backLabel = 'Back',
  actions,
  leading,
  wide = false,
}: ScreenProps) {
  const navigate = useNavigate();

  function goBack() {
    const historyIndex = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (historyIndex > 0) void navigate(-1);
    else if (backTo) void navigate(backTo, { replace: true });
  }

  const leadingContent =
    leading ??
    (backTo && (
      <BackButton type="button" onClick={goBack}>
        <ChevronLeftIcon size={22} />
        <span>{backLabel}</span>
      </BackButton>
    ));

  return (
    <div>
      <NavBar $pinned={!largeTitle}>
        <Leading>{leadingContent}</Leading>
        {largeTitle ? (
          <span />
        ) : (
          <CompactTitle>
            <InlineTitle>{title}</InlineTitle>
          </CompactTitle>
        )}
        <Actions>{actions}</Actions>
      </NavBar>
      <Content $wide={wide}>
        {largeTitle && (
          <>
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            <LargeTitle>{title}</LargeTitle>
          </>
        )}
        {children}
      </Content>
    </div>
  );
}

interface NavButtonProps {
  children: ReactNode;
  onClick: () => void;
  bold?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}

/** A text or icon button for the navigation bar. `bold` renders a filled pill. */
export function NavButton({ children, onClick, bold, disabled, ariaLabel }: NavButtonProps) {
  return (
    <NavButtonBase
      type="button"
      $bold={bold}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
    >
      {children}
    </NavButtonBase>
  );
}

/**
 * Pinned (detail screens): a frosted bar that stays at the top.
 * Not pinned (top-level screens): it scrolls away with the large title.
 */
const NavBar = styled.header<{ $pinned: boolean }>`
  ${({ theme, $pinned }) => css`
    position: ${$pinned ? 'sticky' : 'relative'};
    top: 0;
    z-index: 10;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    gap: ${theme.space[2]};
    min-height: calc(${$pinned ? '52px' : '44px'} + ${theme.layout.safeTop});
    padding: ${theme.layout.safeTop} calc(${theme.space[3]} + ${theme.layout.safeRight}) 0
      calc(${theme.space[3]} + ${theme.layout.safeLeft});

    ${
      $pinned &&
      css`
        border-bottom: 0.5px solid ${theme.colors.separator};
        background: ${theme.colors.glass};
        -webkit-backdrop-filter: ${theme.blur};
        backdrop-filter: ${theme.blur};
      `
    }
  `}
`;

const Leading = styled.div`
  display: flex;
  justify-content: flex-start;
  min-width: 0;
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.space[1]};
  min-width: 0;
`;

const CompactTitle = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.font.display};
    overflow: hidden;
    max-width: 56vw;
    font-size: ${theme.font.body};
    font-weight: 600;
    white-space: nowrap;
    text-overflow: ellipsis;
  `}
`;

const InlineTitle = styled.h1`
  margin: 0;
  overflow: hidden;
  font-size: inherit;
  font-weight: inherit;
  text-overflow: ellipsis;
`;

const navButtonBase = css`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 ${theme.space[2]};
    border: 0;
    background: transparent;
    color: ${theme.colors.accent};
    font-size: ${theme.font.body};
    white-space: nowrap;

    &:active:not(:disabled) {
      opacity: 0.55;
    }

    &:disabled {
      opacity: 0.35;
    }
  `}
`;

const BackButton = styled.button`
  ${navButtonBase}
  padding-left: 0;
`;

const NavButtonBase = styled.button<{ $bold?: boolean }>`
  ${navButtonBase}
  ${({ theme, $bold }) =>
    $bold &&
    css`
      min-height: 34px;
      padding: 0 ${theme.space[4]};
      border-radius: ${theme.radii.full};
      background: ${theme.gradients.accent};
      color: #fff;
      font-size: ${theme.font.subheadline};
      font-weight: 700;
      box-shadow: ${theme.shadows.glowAccent};
    `}
`;

const Content = styled.main<{ $wide: boolean }>`
  ${({ theme, $wide }) => css`
    max-width: ${$wide ? theme.layout.wideMaxWidth : theme.layout.contentMaxWidth};
    margin: 0 auto;
    padding: 0 calc(${theme.space[5]} + ${theme.layout.safeRight})
      calc(${bottomInset} + ${theme.space[6]}) calc(${theme.space[5]} + ${theme.layout.safeLeft});
  `}
`;

const Eyebrow = styled.p`
  ${({ theme }) => css`
    font-family: ${theme.font.display};
    margin: ${theme.space[1]} 0 0;
    font-size: ${theme.font.footnote};
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${theme.colors.textSecondary};
  `}
`;

const LargeTitle = styled.h1`
  ${({ theme }) => css`
    margin: 0 0 ${theme.space[5]};
    font-size: ${theme.font.largeTitle};
    font-weight: 800;
    letter-spacing: -0.02em;
    line-height: 1.15;
  `}
`;
