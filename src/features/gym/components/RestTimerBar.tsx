import { useEffect } from 'react';
import styled, { css } from 'styled-components';
import { bottomInset } from '@/ui';
import { formatClock } from '../domain';
import { useNow } from '../hooks/useNow';
import { useRestTimer } from '../hooks/useRestTimer';

const DONE_DISPLAY_MS = 4000;
const RING_RADIUS = 18;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/** Floating countdown shown above the tab bar after a set is ticked off. */
export function RestTimerBar() {
  const { timer, adjust, stop } = useRestTimer();
  const now = useNow(250);

  const remainingS = timer ? Math.ceil((timer.endsAt - now) / 1000) : 0;
  const finished = timer !== null && remainingS <= 0;

  // Hide a few seconds after the rest is over.
  useEffect(() => {
    if (!timer) return;
    const hideAt = timer.endsAt + DONE_DISPLAY_MS;
    const id = setTimeout(stop, Math.max(0, hideAt - Date.now()));
    return () => clearTimeout(id);
  }, [timer, stop]);

  if (!timer) return null;

  const progress = finished ? 1 : Math.min(1, Math.max(0, 1 - remainingS / timer.durationS));

  return (
    <Bar role="timer" aria-live="off">
      <Ring viewBox="0 0 44 44" aria-hidden="true" $finished={finished}>
        <circle cx="22" cy="22" r={RING_RADIUS} className="track" />
        <circle
          cx="22"
          cy="22"
          r={RING_RADIUS}
          className="progress"
          strokeDasharray={RING_LENGTH}
          strokeDashoffset={RING_LENGTH * (1 - progress)}
        />
      </Ring>
      <Texts>
        <Label>{finished ? 'Rest over' : 'Resting'}</Label>
        <Time $finished={finished}>{finished ? 'Go!' : formatClock(remainingS)}</Time>
      </Texts>
      <Buttons>
        {!finished && (
          <>
            <TimerButton type="button" onClick={() => adjust(-15)} aria-label="15 seconds less">
              −15
            </TimerButton>
            <TimerButton type="button" onClick={() => adjust(15)} aria-label="15 seconds more">
              +15
            </TimerButton>
          </>
        )}
        <TimerButton type="button" $primary onClick={stop}>
          {finished ? 'Done' : 'Skip'}
        </TimerButton>
      </Buttons>
    </Bar>
  );
}

const Bar = styled.div`
  ${({ theme }) => css`
    position: fixed;
    right: calc(${theme.space[3]} + ${theme.layout.safeRight});
    bottom: calc(${bottomInset} - ${theme.space[1]});
    left: calc(var(--sidebar-width) + ${theme.space[3]} + ${theme.layout.safeLeft});
    z-index: 25;
    display: flex;
    align-items: center;
    gap: ${theme.space[3]};
    max-width: 420px;
    margin: 0 auto;
    padding: ${theme.space[2]} ${theme.space[2]} ${theme.space[2]} ${theme.space[3]};
    border: 0.5px solid ${theme.colors.border};
    border-radius: ${theme.radii.full};
    background: ${theme.colors.glass};
    box-shadow: ${theme.shadows.floating};
    -webkit-backdrop-filter: ${theme.blur};
    backdrop-filter: ${theme.blur};
  `}
`;

const Ring = styled.svg<{ $finished: boolean }>`
  ${({ theme, $finished }) => css`
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    transform: rotate(-90deg);

    circle {
      fill: none;
      stroke-width: 4;
    }

    .track {
      stroke: ${theme.colors.fill};
    }

    .progress {
      stroke: ${$finished ? theme.colors.success : theme.colors.gym};
      stroke-linecap: round;
      transition: stroke-dashoffset 250ms linear;
    }
  `}
`;

const Texts = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
`;

const Label = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.font.caption};
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: ${theme.colors.textSecondary};
  `}
`;

const Time = styled.span<{ $finished: boolean }>`
  ${({ theme, $finished }) => css`
    font-size: ${theme.font.title2};
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    color: ${$finished ? theme.colors.success : theme.colors.text};
  `}
`;

const Buttons = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.space[1]};
`;

const TimerButton = styled.button<{ $primary?: boolean }>`
  ${({ theme, $primary }) => css`
    min-width: 46px;
    min-height: 40px;
    padding: 0 ${theme.space[3]};
    border: 0;
    border-radius: ${theme.radii.full};
    background: ${$primary ? theme.gradients.gym : theme.colors.fill};
    color: ${$primary ? '#fff' : theme.colors.text};
    font-size: ${theme.font.subheadline};
    font-weight: 700;
    font-variant-numeric: tabular-nums;

    &:active {
      opacity: 0.7;
    }
  `}
`;
