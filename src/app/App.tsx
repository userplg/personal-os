import { RouterProvider } from 'react-router';
import { ThemeProvider } from 'styled-components';
import { GlobalStyle, theme } from '@/ui';
import { router } from './router';
import { UpdatePrompt } from './UpdatePrompt';

export function App() {
  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <RouterProvider router={router} />
      <UpdatePrompt />
    </ThemeProvider>
  );
}
