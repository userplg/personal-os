import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import styled, { css } from 'styled-components';
import { ChevronLeftIcon } from './icons';
import { bottomInset } from './theme';

interface ScreenProps {
  title: string;
  children: ReactNode;
  /** Large iOS-style title (top-level screens). Detail screens use a compact title. */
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
 * An iOS-style screen. With a large title, a compact title fades into the
 * frosted navigation bar once the large title scrolls away.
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
  const titleRef = useRef<HTMLHeadingElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const [scrolledPastTitle, setScrolledPastTitle] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observers: IntersectionObserver[] = [];
    const watch = (element: Element | null, onChange: (hidden: boolean) => void) => {
      if (!element) return;
      const observer = new IntersectionObserver(
        ([entry]) => onChange(entry ? !entry.isIntersecting : false),
        { threshold: 0 },
      );
      observer.observe(element);
      observers.push(observer);
    };
    // The bar turns frosted as soon as anything scrolls under it…
    watch(topRef.current, setScrolled);
    // …and the compact title appears once the large title has gone.
    watch(titleRef.current, setScrolledPastTitle);
    return () => observers.forEach((observer) => observer.disconnect());
  }, [largeTitle]);

  const compact = !largeTitle || scrolledPastTitle;

  function goBack() {
    const historyIndex = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (historyIndex > 0) void navigate(-1);
    else if (backTo) void navigate(backTo, { replace: true });
  }

  return (
    <div>
      <TopSentinel ref={topRef} aria-hidden="true" />
      <NavBar $solid={scrolled || scrolledPastTitle || !largeTitle}>
        <Leading>
          {leading ??
            (backTo && (
              <BackButton type="button" onClick={goBack}>
                <ChevronLeftIcon size={22} />
                <span>{backLabel}</span>
              </BackButton>
            ))}
        </Leading>
        <CompactTitle $visible={compact} aria-hidden={largeTitle && !compact}>
          {largeTitle ? title : <InlineTitle>{title}</InlineTitle>}
        </CompactTitle>
        <Actions>{actions}</Actions>
      </NavBar>
      <Content $wide={wide}>
        {largeTitle && (
          <>
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            <LargeTitle ref={titleRef}>{title}</LargeTitle>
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

const NavBar = styled.header<{ $solid: boolean }>`
  ${({ theme, $solid }) => css`
    position: sticky;
    top: 0;
    z-index: 10;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    gap: ${theme.space[2]};
    min-height: calc(52px + ${theme.layout.safeTop});
    padding: ${theme.layout.safeTop} calc(${theme.space[3]} + ${theme.layout.safeRight}) 0
      calc(${theme.space[3]} + ${theme.layout.safeLeft});
    border-bottom: 0.5px solid transparent;
    transition:
      background-color ${theme.motion.fast} ${theme.motion.ease},
      border-color ${theme.motion.fast} ${theme.motion.ease};

    ${
      $solid &&
      css`
        background: ${theme.colors.glass};
        border-bottom-color: ${theme.colors.separator};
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

const CompactTitle = styled.span<{ $visible: boolean }>`
  ${({ theme, $visible }) => css`
    font-family: ${theme.font.display};
    overflow: hidden;
    max-width: 56vw;
    font-size: ${theme.font.body};
    font-weight: 600;
    white-space: nowrap;
    text-overflow: ellipsis;
    opacity: ${$visible ? 1 : 0};
    transform: translateY(${$visible ? 0 : '4px'});
    transition:
      opacity ${theme.motion.fast} ${theme.motion.ease},
      transform ${theme.motion.fast} ${theme.motion.ease};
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
    padding: 0 calc(${theme.space[4]} + ${theme.layout.safeRight})
      calc(${bottomInset} + ${theme.space[6]}) calc(${theme.space[4]} + ${theme.layout.safeLeft});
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

/** Zero-height marker at the top of the page; once it scrolls away, the bar turns frosted. */
const TopSentinel = styled.div`
  height: 1px;
  margin-bottom: -1px;
`;
