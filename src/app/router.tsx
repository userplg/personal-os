import { createBrowserRouter, Navigate } from 'react-router';
import { gymRoutes } from '@/features/gym';
import { SettingsScreen } from '@/features/settings';
import { RouteError } from './RouteError';
import { TabLayout } from './TabLayout';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <TabLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Navigate to="/gym" replace /> },
      gymRoutes,
      { path: 'settings', element: <SettingsScreen /> },
      { path: '*', element: <Navigate to="/gym" replace /> },
    ],
  },
]);
