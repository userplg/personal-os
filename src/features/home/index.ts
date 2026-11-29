import type { RouteObject } from 'react-router';
import { lazyScreens } from '@/core/lib/lazyRoute';

// The Home screen loads as its own chunk. It pulls in each module's small
// "today" summary hook, not their screens.
const screen = lazyScreens(() => import('./screens'));

/** The Home route: the app's index, mounted at / by the app shell. */
export const homeRoutes: RouteObject = {
  index: true,
  lazy: screen('HomeScreen'),
};
