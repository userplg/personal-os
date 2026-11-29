import { createBrowserRouter, Navigate } from 'react-router';
import { breakdanceRoutes } from '@/features/breakdance';
import { foodRoutes } from '@/features/food';
import { gymRoutes } from '@/features/gym';
import { learningRoutes } from '@/features/learning';
import { settingsRoutes } from '@/features/settings';
import { RouteError } from './RouteError';
import { RouteLoading } from './RouteLoading';
import { TabLayout } from './TabLayout';

/*
 * The app shell (tab bar, theme, core services) is in the main bundle. Each
 * feature's screens are a separate chunk, loaded by its routes' `lazy`
 * functions the first time one of them opens.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <TabLayout />,
    errorElement: <RouteError />,
    // Shown while the first screen's chunk loads on app start.
    HydrateFallback: RouteLoading,
    children: [
      { index: true, element: <Navigate to="/gym" replace /> },
      gymRoutes,
      foodRoutes,
      breakdanceRoutes,
      learningRoutes,
      settingsRoutes,
      { path: '*', element: <Navigate to="/gym" replace /> },
    ],
  },
]);
