import { RouterProvider } from 'react-router';
import { ThemeProvider } from 'styled-components';
import { GlobalStyle } from '@/ui';
import { router } from './router';
import { UpdatePrompt } from './UpdatePrompt';
import { useAppTheme } from './useAppTheme';
import { useReminderSync } from './useReminderSync';

export function App() {
  const theme = useAppTheme();
  useReminderSync();
  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <RouterProvider router={router} />
      <UpdatePrompt />
    </ThemeProvider>
  );
}
