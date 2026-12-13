/**
 * Design tokens. There are two palettes, light ("cozy": cream, sage, soft
 * white cards) and dark, sharing one shape: every component reads the tokens
 * through the styled-components theme, so it works in both without knowing
 * which is active. The Appearance setting picks one (see app/useAppTheme.ts).
 */

export type ThemeMode = 'light' | 'dark';

/** Everything that doesn't change between light and dark. */
const shared = {
  font: {
    family: `-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable', 'Segoe UI', system-ui, Roboto, 'Helvetica Neue', Arial, sans-serif`,
    mono: `ui-monospace, 'SF Mono', Menlo, 'Cascadia Mono', Consolas, monospace`,
    /** Titles, card headers, numbers and tab labels: a typewriter feel. Body text stays in `family`. */
    display: `ui-monospace, 'SF Mono', Menlo, 'Cascadia Mono', Consolas, monospace`,
    // rem follows iOS Dynamic Type via -apple-system-body (1rem ≈ 17pt).
    largeTitle: '1.82rem',
    title1: '1.55rem',
    title2: '1.24rem',
    title3: '1.12rem',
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
    lg: '18px',
    xl: '24px',
    full: '999px',
  },
  blur: 'saturate(180%) blur(24px)',
  layout: {
    tabBarHeight: '62px',
    /** Space between the floating tab bar and the screen's sides. */
    tabBarGap: '12px',
    /**
     * Distance from the bottom edge to the floating tab bar. On iPhones with a
     * home indicator (safeBottom ≈ 34px) the bar dips into that zone and hovers
     * just above the indicator line; elsewhere it keeps a 12px gap.
     */
    tabBarBottom: 'max(12px, calc(env(safe-area-inset-bottom, 0px) - 12px))',
    rowMinHeight: '48px',
    contentMaxWidth: '720px',
    /** Home's card grid on wide screens. */
    wideMaxWidth: '1080px',
    /** Width at which the sidebar replaces the tab bar. */
    wideBreakpoint: '900px',
    sidebarWidth: '232px',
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
};

export const darkTheme = {
  ...shared,
  mode: 'dark' as ThemeMode,
  colors: {
    bg: '#09090d',
    surface: '#14141b',
    surfaceRaised: '#1c1c25',
    surfaceHighlight: '#262631',
    glass: 'rgba(24, 24, 32, 0.72)',
    border: 'rgba(255, 255, 255, 0.07)',
    separator: 'rgba(255, 255, 255, 0.08)',
    sidebar: '#101016',
    codeBg: '#0f0f16',
    codeText: '#e6e6ee',

    text: '#f5f5f7',
    textSecondary: 'rgba(235, 235, 245, 0.62)',
    textTertiary: 'rgba(235, 235, 245, 0.34)',
    /** Text on a coloured gradient (hero cards, primary buttons). */
    onGradient: '#ffffff',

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
  shadows: {
    card: '0 1px 0 rgba(255, 255, 255, 0.04) inset, 0 8px 24px rgba(0, 0, 0, 0.28)',
    floating: '0 1px 0 rgba(255, 255, 255, 0.06) inset, 0 16px 48px rgba(0, 0, 0, 0.55)',
    glowAccent: '0 8px 28px rgba(139, 139, 255, 0.35)',
    glowGym: '0 10px 32px rgba(255, 90, 90, 0.35)',
    glowFood: '0 10px 32px rgba(18, 194, 160, 0.32)',
    glowDance: '0 10px 32px rgba(214, 92, 255, 0.34)',
    glowLearn: '0 10px 32px rgba(67, 97, 238, 0.36)',
  },
  /** Pixel-art palette (ui/art): a night scene in the dark theme. */
  art: {
    sky: 'linear-gradient(180deg, #151a2e 0%, #232a45 70%, #2c3350 100%)',
    star: '#e8e6ff',
    hillFar: '#262c48',
    hillNear: '#1d2a33',
    ground: '#172227',
    pine: '#2f5a4d',
    pineLight: '#3f7564',
    pineDark: '#1f4038',
    trunk: '#4a3a33',
    fur: '#e9e6ef',
    furShade: '#b9b4c8',
    ear: '#d98da0',
    eye: '#1a1a22',
    scarf: '#ff7a6b',
    flower: '#f4c86a',
  },
};

export type AppTheme = typeof darkTheme;

export const lightTheme: AppTheme = {
  ...shared,
  mode: 'light',
  colors: {
    bg: '#f3eee2',
    surface: '#fbf9f3',
    surfaceRaised: '#ffffff',
    surfaceHighlight: '#ece6d8',
    glass: 'rgba(251, 249, 243, 0.82)',
    border: 'rgba(62, 84, 74, 0.13)',
    separator: 'rgba(62, 84, 74, 0.1)',
    sidebar: '#dbe8df',
    codeBg: '#2f3a35',
    codeText: '#eef2ee',

    text: '#2f3b35',
    textSecondary: 'rgba(47, 59, 53, 0.66)',
    textTertiary: 'rgba(47, 59, 53, 0.4)',
    onGradient: '#ffffff',

    fill: 'rgba(62, 98, 82, 0.08)',
    fillStrong: 'rgba(62, 98, 82, 0.15)',

    accent: '#3f8069',
    accentSoft: 'rgba(95, 156, 132, 0.18)',
    gym: '#c8643d',
    gymSoft: 'rgba(214, 120, 80, 0.15)',
    food: '#3e8f5c',
    foodSoft: 'rgba(90, 170, 115, 0.16)',
    dance: '#b2508a',
    danceSoft: 'rgba(196, 100, 160, 0.14)',
    learn: '#33789e',
    learnSoft: 'rgba(80, 150, 190, 0.15)',
    success: '#2f8d5f',
    successSoft: 'rgba(60, 160, 110, 0.15)',
    warning: '#b77818',
    warningSoft: 'rgba(220, 160, 60, 0.17)',
    danger: '#c94a43',
    dangerSoft: 'rgba(220, 90, 80, 0.13)',
  },
  gradients: {
    accent: 'linear-gradient(135deg, #79b39e 0%, #4f8e78 100%)',
    gym: 'linear-gradient(135deg, #eea077 0%, #df735c 100%)',
    food: 'linear-gradient(135deg, #a9d48f 0%, #5fb48a 100%)',
    dance: 'linear-gradient(135deg, #e79ac4 0%, #a97bd0 100%)',
    learn: 'linear-gradient(135deg, #7fc4de 0%, #4e8fc4 100%)',
    glow: 'radial-gradient(120% 60% at 50% -10%, rgba(141, 186, 164, 0.32) 0%, rgba(243, 238, 226, 0) 60%)',
  },
  shadows: {
    card: '0 1px 2px rgba(62, 84, 74, 0.06), 0 6px 18px rgba(62, 84, 74, 0.07)',
    floating: '0 2px 6px rgba(62, 84, 74, 0.08), 0 14px 36px rgba(62, 84, 74, 0.16)',
    glowAccent: '0 8px 22px rgba(79, 142, 120, 0.3)',
    glowGym: '0 10px 26px rgba(223, 115, 92, 0.28)',
    glowFood: '0 10px 26px rgba(95, 180, 138, 0.28)',
    glowDance: '0 10px 26px rgba(169, 123, 208, 0.28)',
    glowLearn: '0 10px 26px rgba(78, 143, 196, 0.28)',
  },
  /** Pixel-art palette (ui/art): a daytime scene in the light theme. */
  art: {
    sky: 'linear-gradient(180deg, #cfe6e2 0%, #e3efe6 65%, #eef2e4 100%)',
    star: 'transparent',
    hillFar: '#b9d3c6',
    hillNear: '#a6c8b3',
    ground: '#94bb9f',
    pine: '#5e9a7d',
    pineLight: '#7db497',
    pineDark: '#3f7a62',
    trunk: '#8a6a52',
    fur: '#fbfaf6',
    furShade: '#d9d4c8',
    ear: '#eba9b4',
    eye: '#2f3b35',
    scarf: '#e8735f',
    flower: '#e8735f',
  },
};

/** The dark theme, kept under its old name for tests and other plain imports. */
export const theme = darkTheme;

/**
 * Space reserved at the bottom of screens for the floating tab bar. A CSS
 * variable (set in GlobalStyle) because the tab bar disappears on wide screens.
 */
export const bottomInset = 'var(--bottom-inset)';
