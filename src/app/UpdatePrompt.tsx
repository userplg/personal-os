import { useRegisterSW } from 'virtual:pwa-register/react';
import styled, { css } from 'styled-components';
import { reportError } from '@/core/monitoring';
import { bottomInset, Button } from '@/ui';

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Tells the user when a new version is ready. The update only applies when they
 * tap "Update", so it never interrupts something in progress.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      // Installed apps can stay open for days; check for updates periodically.
      setInterval(() => void registration.update(), UPDATE_CHECK_INTERVAL_MS);
    },
    onRegisterError: reportError,
  });

  if (!needRefresh) return null;

  return (
    <Banner role="status">
      <span>A new version is available.</span>
      <Button variant="plain" onClick={() => setNeedRefresh(false)}>
        Later
      </Button>
      <Button onClick={() => void updateServiceWorker(true)}>Update</Button>
    </Banner>
  );
}

const Banner = styled.div`
  ${({ theme }) => css`
    position: fixed;
    right: calc(${theme.space[3]} + ${theme.layout.safeRight});
    bottom: calc(${bottomInset} + ${theme.space[2]});
    left: calc(var(--sidebar-width) + ${theme.space[3]} + ${theme.layout.safeLeft});
    z-index: 30;
    display: flex;
    align-items: center;
    gap: ${theme.space[2]};
    max-width: 480px;
    margin: 0 auto;
    padding: ${theme.space[2]} ${theme.space[2]} ${theme.space[2]} ${theme.space[4]};
    border: 0.5px solid ${theme.colors.border};
    border-radius: ${theme.radii.lg};
    background: ${theme.colors.glass};
    box-shadow: ${theme.shadows.floating};
    -webkit-backdrop-filter: ${theme.blur};
    backdrop-filter: ${theme.blur};

    span {
      flex: 1;
      font-size: ${theme.font.subheadline};
    }
  `}
`;
