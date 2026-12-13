import { createGlobalStyle, css } from 'styled-components';

export const GlobalStyle = createGlobalStyle`
  ${({ theme }) => css`
    *,
    *::before,
    *::after {
      box-sizing: border-box;
    }

    :root {
      color-scheme: ${theme.mode};
      /* The floating tab bar on phones; the sidebar on wide screens. */
      --bottom-inset: calc(
        ${theme.layout.tabBarHeight} + ${theme.layout.tabBarGap} * 2 + ${theme.layout.safeBottom}
      );
      --sidebar-width: 0px;
    }

    @media (min-width: ${theme.layout.wideBreakpoint}) {
      :root {
        --bottom-inset: ${theme.layout.safeBottom};
        --sidebar-width: ${theme.layout.sidebarWidth};
      }
    }

    html {
      font-size: 17px;
      font-family: ${theme.font.family};
      -webkit-text-size-adjust: 100%;
      text-size-adjust: 100%;
      background: ${theme.colors.bg};
    }

    /* On Apple devices, follow the user's Dynamic Type text size. */
    @supports (font: -apple-system-body) {
      html {
        font: -apple-system-body;
      }
    }

    body {
      margin: 0;
      min-height: 100dvh;
      background: ${theme.colors.bg};
      color: ${theme.colors.text};
      font-size: ${theme.font.body};
      line-height: 1.3;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      -webkit-tap-highlight-color: transparent;
      -webkit-touch-callout: none;
    }

    /* Soft glow behind the top of every screen. */
    body::before {
      content: '';
      position: fixed;
      inset: 0 0 auto;
      height: 60vh;
      z-index: -1;
      background: ${theme.gradients.glow};
      pointer-events: none;
    }

    h1,
    h2,
    h3 {
      font-family: ${theme.font.display};
    }

    button,
    input,
    select,
    textarea {
      font: inherit;
      color: inherit;
    }

    /* Inputs must be at least 16px, or iOS zooms in on focus. */
    input,
    select,
    textarea {
      font-size: max(16px, 1rem);
    }

    button {
      cursor: pointer;
      -webkit-user-select: none;
      user-select: none;
    }

    a {
      color: ${theme.colors.accent};
    }

    :focus-visible {
      outline: 2px solid ${theme.colors.accent};
      outline-offset: 2px;
    }

    ::selection {
      background: ${theme.colors.accentSoft};
    }

    @media (prefers-reduced-motion: reduce) {
      *,
      *::before,
      *::after {
        animation-duration: 0.01ms !important;
        transition-duration: 0.01ms !important;
      }
    }
  `}
`;
