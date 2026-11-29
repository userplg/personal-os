import type { RouteObject } from 'react-router';
import { BranchScreen } from './screens/BranchScreen';
import { CompareScreen } from './screens/CompareScreen';
import { DanceHomeScreen } from './screens/DanceHomeScreen';
import { DanceLayout } from './screens/DanceLayout';
import { MoveDetailScreen } from './screens/MoveDetailScreen';
import { MoveFormScreen } from './screens/MoveFormScreen';
import { PracticeFormScreen } from './screens/PracticeFormScreen';
import { PracticeHistoryScreen } from './screens/PracticeHistoryScreen';
import { VideoScreen } from './screens/VideoScreen';

/** The breakdance module's routes, mounted at /dance by the app shell. */
export const breakdanceRoutes: RouteObject = {
  path: 'dance',
  element: <DanceLayout />,
  children: [
    { index: true, element: <DanceHomeScreen /> },
    { path: 'branches/:branch', element: <BranchScreen /> },
    { path: 'moves/new', element: <MoveFormScreen /> },
    { path: 'moves/:moveId', element: <MoveDetailScreen /> },
    { path: 'moves/:moveId/edit', element: <MoveFormScreen /> },
    { path: 'practice', element: <PracticeHistoryScreen /> },
    { path: 'practice/new', element: <PracticeFormScreen /> },
    { path: 'practice/:practiceId', element: <PracticeFormScreen /> },
    { path: 'videos/:videoId', element: <VideoScreen /> },
    { path: 'compare', element: <CompareScreen /> },
  ],
};
