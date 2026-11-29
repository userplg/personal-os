import type { RouteObject } from 'react-router';
import { lazyScreens } from '@/core/lib/lazyRoute';

// All breakdance screens load as one chunk, the first time a /dance route opens.
const screen = lazyScreens(() => import('./screens'));

/** The breakdance module's routes, mounted at /dance by the app shell. */
export const breakdanceRoutes: RouteObject = {
  path: 'dance',
  lazy: screen('DanceLayout'),
  children: [
    { index: true, lazy: screen('DanceHomeScreen') },
    { path: 'branches/:branch', lazy: screen('BranchScreen') },
    { path: 'moves/new', lazy: screen('MoveFormScreen') },
    { path: 'moves/:moveId', lazy: screen('MoveDetailScreen') },
    { path: 'moves/:moveId/edit', lazy: screen('MoveFormScreen') },
    { path: 'practice', lazy: screen('PracticeHistoryScreen') },
    { path: 'practice/new', lazy: screen('PracticeFormScreen') },
    { path: 'practice/:practiceId', lazy: screen('PracticeFormScreen') },
    { path: 'videos/:videoId', lazy: screen('VideoScreen') },
    { path: 'compare', lazy: screen('CompareScreen') },
  ],
};
