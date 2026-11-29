import type { RouteObject } from 'react-router';
import { lazyScreens } from '@/core/lib/lazyRoute';

// The settings screen loads as its own chunk, the first time /settings opens.
const screen = lazyScreens(() => import('./screens'));

/** The settings route, mounted at /settings by the app shell. */
export const settingsRoutes: RouteObject = {
  path: 'settings',
  lazy: screen('SettingsScreen'),
};
