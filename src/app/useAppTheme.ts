import { useEffect } from 'react';
import { useIsDark } from '@/core/lib/appearance';
import { darkTheme, lightTheme, type AppTheme } from '@/ui';

/**
 * The theme to render, from the device's Appearance choice (core/lib/appearance).
 * Also keeps the browser's theme-color (status bar / title bar) in step.
 */
export function useAppTheme(): AppTheme {
  const theme = useIsDark() ? darkTheme : lightTheme;

  useEffect(() => {
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      meta.content = theme.colors.bg;
      meta.removeAttribute('media');
    }
  }, [theme]);

  return theme;
}
