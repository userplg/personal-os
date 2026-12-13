import { RouterProvider } from 'react-router';
import { ThemeProvider } from 'styled-components';
import { GlobalStyle } from '@/ui';
import { router } from './router';
import { UpdatePrompt } from './UpdatePrompt';
import { useAppTheme } from './useAppTheme';

export function App() {
  const theme = useAppTheme();
  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <RouterProvider router={router} />
      <UpdatePrompt />
    </ThemeProvider>
  );
}
