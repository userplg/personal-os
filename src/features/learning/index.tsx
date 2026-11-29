import type { RouteObject } from 'react-router';
import { lazyScreens } from '@/core/lib/lazyRoute';

// All learning screens load as one chunk, the first time a /learn route opens.
// The lessons themselves are a further chunk (content/loadPack.ts).
const screen = lazyScreens(() => import('./screens'));

/** The Daily Learning module's routes, mounted at /learn by the app shell. */
export const learningRoutes: RouteObject = {
  path: 'learn',
  children: [
    { index: true, lazy: screen('LearnHomeScreen') },
    { path: 'topics', lazy: screen('TopicsScreen') },
    { path: 'topics/:topicId', lazy: screen('LessonScreen') },
    { path: 'review', lazy: screen('ReviewScreen') },
  ],
};
