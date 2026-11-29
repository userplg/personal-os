/**
 * Design tokens for the dark theme. Every component reads these through the
 * styled-components theme, so the whole look can be tuned from this one file.
 */
export const theme = {
  colors: {
    bg: '#09090d',
    surface: '#14141b',
    surfaceRaised: '#1c1c25',
    surfaceHighlight: '#262631',
    glass: 'rgba(24, 24, 32, 0.72)',
    border: 'rgba(255, 255, 255, 0.07)',
    separator: 'rgba(255, 255, 255, 0.08)',

    text: '#f5f5f7',
    textSecondary: 'rgba(235, 235, 245, 0.62)',
    textTertiary: 'rgba(235, 235, 245, 0.34)',

    fill: 'rgba(255, 255, 255, 0.07)',
    fillStrong: 'rgba(255, 255, 255, 0.13)',

    accent: '#8b8bff',
    accentSoft: 'rgba(139, 139, 255, 0.16)',
    gym: '#ff7a45',
    gymSoft: 'rgba(255, 122, 69, 0.16)',
    food: '#6fe0a0',
    foodSoft: 'rgba(111, 224, 160, 0.15)',
    dance: '#ff6ad5',
    danceSoft: 'rgba(255, 106, 213, 0.15)',
    learn: '#4cc9f0',
    learnSoft: 'rgba(76, 201, 240, 0.15)',
    success: '#3ddc97',
    successSoft: 'rgba(61, 220, 151, 0.14)',
    warning: '#ffb547',
    warningSoft: 'rgba(255, 181, 71, 0.14)',
    danger: '#ff5c6c',
    dangerSoft: 'rgba(255, 92, 108, 0.14)',
  },
  gradients: {
    accent: 'linear-gradient(135deg, #8b8bff 0%, #b56cff 100%)',
    gym: 'linear-gradient(135deg, #ff8f3d 0%, #ff4d6d 100%)',
    food: 'linear-gradient(135deg, #a8e063 0%, #12c2a0 100%)',
    dance: 'linear-gradient(135deg, #ff6ad5 0%, #8b5cff 100%)',
    learn: 'linear-gradient(135deg, #4cc9f0 0%, #4361ee 100%)',
    glow: 'radial-gradient(120% 60% at 50% -10%, rgba(139, 139, 255, 0.18) 0%, rgba(9, 9, 13, 0) 60%)',
  },
  font: {
    family: `-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable', 'Segoe UI', system-ui, Roboto, 'Helvetica Neue', Arial, sans-serif`,
    mono: `ui-monospace, 'SF Mono', Menlo, 'Cascadia Mono', Consolas, monospace`,
    // rem follows iOS Dynamic Type via -apple-system-body (1rem ≈ 17pt).
    largeTitle: '2rem',
    title1: '1.65rem',
    title2: '1.294rem',
    title3: '1.176rem',
    body: '1rem',
    callout: '0.941rem',
    subheadline: '0.882rem',
    footnote: '0.765rem',
    caption: '0.706rem',
    tab: '0.647rem',
  },
  space: {
    1: '4px',
    2: '8px',
    3: '12px',
    4: '16px',
    5: '20px',
    6: '24px',
    8: '32px',
    10: '40px',
  },
  radii: {
    sm: '10px',
    md: '14px',
    lg: '20px',
    xl: '28px',
    full: '999px',
  },
  shadows: {
    card: '0 1px 0 rgba(255, 255, 255, 0.04) inset, 0 8px 24px rgba(0, 0, 0, 0.28)',
    floating: '0 1px 0 rgba(255, 255, 255, 0.06) inset, 0 16px 48px rgba(0, 0, 0, 0.55)',
    glowAccent: '0 8px 28px rgba(139, 139, 255, 0.35)',
    glowGym: '0 10px 32px rgba(255, 90, 90, 0.35)',
    glowFood: '0 10px 32px rgba(18, 194, 160, 0.32)',
    glowDance: '0 10px 32px rgba(214, 92, 255, 0.34)',
    glowLearn: '0 10px 32px rgba(67, 97, 238, 0.36)',
  },
  blur: 'saturate(180%) blur(24px)',
  layout: {
    tabBarHeight: '64px',
    tabBarGap: '12px',
    rowMinHeight: '48px',
    contentMaxWidth: '720px',
    safeTop: 'env(safe-area-inset-top, 0px)',
    safeBottom: 'env(safe-area-inset-bottom, 0px)',
    safeLeft: 'env(safe-area-inset-left, 0px)',
    safeRight: 'env(safe-area-inset-right, 0px)',
  },
  motion: {
    ease: 'cubic-bezier(0.2, 0, 0, 1)',
    fast: '150ms',
    medium: '250ms',
  },
} as const;

export type AppTheme = typeof theme;

/** Space reserved at the bottom of screens for the floating tab bar. */
export const bottomInset = `calc(${theme.layout.tabBarHeight} + ${theme.layout.tabBarGap} * 2 + ${theme.layout.safeBottom})`;
