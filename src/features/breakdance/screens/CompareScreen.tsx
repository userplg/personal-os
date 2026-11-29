import { useEffect, useRef, useState, type RefObject } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import styled, { css } from 'styled-components';
import type { DanceVideoRecord } from '@/core/db';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ListRow,
  ListSection,
  PauseIcon,
  PlayIcon,
  Screen,
  SegmentedControl,
} from '@/ui';
import { useMediaBlob, useVideo } from '../data/hooks';
import { formatClipLength } from '../domain';
import { useBlobSource } from '../hooks/useBlobSource';
import { SPEEDS, VIDEO_KIND_LABELS, type Speed } from '../labels';

const FRAME = 1 / 30;
/** How far apart (seconds) the clips may drift while playing before B is nudged back. */
const DRIFT = 0.12;

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

/**
 * Two clips of a move, one above the other, played together. Each clip has a
 * start point, so the same moment of the move lines up in both.
 */
export function CompareScreen() {
  const [params] = useSearchParams();
  const a = useVideo(params.get('a') ?? undefined);
  const b = useVideo(params.get('b') ?? undefined);

  if (a === undefined || b === undefined) return null;
  if (a === null || b === null) return <Navigate to="/dance" replace />;
  return <Comparison a={a.video} b={b.video} moveId={a.move.id} moveName={a.move.name} />;
}

interface ComparisonProps {
  a: DanceVideoRecord;
  b: DanceVideoRecord;
  moveId: string;
  moveName: string;
}

function Comparison({ a, b, moveId, moveName }: ComparisonProps) {
  const refA = useRef<HTMLVideoElement>(null);
  const refB = useRef<HTMLVideoElement>(null);
  const [startA, setStartA] = useState(0);
  const [startB, setStartB] = useState(0);
  const [durationA, setDurationA] = useState(a.durationSeconds ?? 0);
  const [durationB, setDurationB] = useState(b.durationSeconds ?? 0);
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('0.5');

  const span = Math.max(0, Math.min(durationA - startA, durationB - startB));

  function seek(to: number) {
    const clamped = Math.min(Math.max(0, to), span);
    if (refA.current) refA.current.currentTime = startA + clamped;
    if (refB.current) refB.current.currentTime = startB + clamped;
    setPosition(clamped);
  }

  function pause() {
    refA.current?.pause();
    refB.current?.pause();
    setPlaying(false);
  }

  function play() {
    const videoA = refA.current;
    const videoB = refB.current;
    if (!videoA || !videoB) return;
    const from = position >= span - FRAME ? 0 : position;
    seek(from);
    for (const video of [videoA, videoB]) {
      video.playbackRate = Number(speed);
      video.play().catch(() => setPlaying(false));
    }
    setPlaying(true);
  }

  // While playing, follow clip A, keep B in step, and stop at the end of the shorter clip.
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const videoA = refA.current;
      const videoB = refB.current;
      if (!videoA || !videoB) return;
      const now = videoA.currentTime - startA;
      if (now >= span) {
        videoA.pause();
        videoB.pause();
        setPosition(span);
        setPlaying(false);
        return;
      }
      if (Math.abs(videoB.currentTime - startB - now) > DRIFT) videoB.currentTime = startB + now;
      setPosition(Math.max(0, now));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, span, startA, startB]);

  function changeSpeed(value: Speed) {
    setSpeed(value);
    for (const video of [refA.current, refB.current]) {
      if (video) video.playbackRate = Number(value);
    }
  }

  function setStart(which: 'a' | 'b') {
    pause();
    const video = (which === 'a' ? refA : refB).current;
    if (!video) return;
    if (which === 'a') setStartA(video.currentTime);
    else setStartB(video.currentTime);
    setPosition(0);
  }

  function nudge(which: 'a' | 'b', by: number) {
    pause();
    const video = (which === 'a' ? refA : refB).current;
    const duration = which === 'a' ? durationA : durationB;
    if (!video) return;
    video.currentTime = Math.min(Math.max(0, video.currentTime + by), duration);
  }

  return (
    <Screen
      title="Compare"
      largeTitle={false}
      backTo={`/dance/moves/${moveId}`}
      backLabel={moveName}
    >
      <Panel
        video={a}
        videoRef={refA}
        start={startA}
        onDuration={setDurationA}
        onSetStart={() => setStart('a')}
        onNudge={(by) => nudge('a', by)}
      />
      <Panel
        video={b}
        videoRef={refB}
        start={startB}
        onDuration={setDurationB}
        onSetStart={() => setStart('b')}
        onNudge={(by) => nudge('b', by)}
      />

      <Controls>
        <StepButton
          type="button"
          aria-label="Back one frame"
          onClick={() => {
            pause();
            seek(position - FRAME);
          }}
        >
          <ChevronLeftIcon size={20} />
        </StepButton>
        <PlayButton
          type="button"
          aria-label={playing ? 'Pause both' : 'Play both'}
          onClick={playing ? pause : play}
        >
          {playing ? <PauseIcon size={24} /> : <PlayIcon size={24} />}
        </PlayButton>
        <StepButton
          type="button"
          aria-label="Forward one frame"
          onClick={() => {
            pause();
            seek(position + FRAME);
          }}
        >
          <ChevronRightIcon size={20} />
        </StepButton>
      </Controls>
      <Scrubber>
        <input
          type="range"
          aria-label="Position in both clips"
          min={0}
          max={span || 0}
          step={0.01}
          value={Math.min(position, span)}
          onChange={(event) => {
            pause();
            seek(Number(event.target.value));
          }}
        />
        <span>
          {formatClipLength(position)} / {formatClipLength(span)}
        </span>
      </Scrubber>

      <ListSection footer="To line up the same moment: pause, nudge each clip to it, tap Start here on both, then play.">
        <ListRow
          label="Speed"
          control={
            <SegmentedControl
              ariaLabel="Speed"
              options={SPEEDS}
              value={speed}
              onChange={changeSpeed}
            />
          }
        />
      </ListSection>
    </Screen>
  );
}

interface PanelProps {
  video: DanceVideoRecord;
  videoRef: RefObject<HTMLVideoElement | null>;
  start: number;
  onDuration: (seconds: number) => void;
  onSetStart: () => void;
  onNudge: (seconds: number) => void;
}

function Panel({ video, videoRef, start, onDuration, onSetStart, onNudge }: PanelProps) {
  const blob = useMediaBlob(video.fileId);
  useBlobSource(videoRef, blob);

  return (
    <PanelBox>
      <PanelVideo
        ref={videoRef}
        playsInline
        muted
        preload="auto"
        onLoadedMetadata={(event) => {
          const duration = event.currentTarget.duration;
          if (Number.isFinite(duration)) onDuration(duration);
        }}
      />
      <PanelBar>
        <span>
          <strong>{VIDEO_KIND_LABELS[video.kind]}</strong> · {dateFormat.format(video.recordedAt)}
          {start > 0 && ` · starts ${formatClipLength(start)}`}
        </span>
        <PanelButtons>
          <SmallButton type="button" aria-label="Nudge back" onClick={() => onNudge(-0.1)}>
            −
          </SmallButton>
          <SmallButton type="button" aria-label="Nudge forward" onClick={() => onNudge(0.1)}>
            +
          </SmallButton>
          <SmallButton type="button" onClick={onSetStart}>
            Start here
          </SmallButton>
        </PanelButtons>
      </PanelBar>
    </PanelBox>
  );
}

const PanelBox = styled.div`
  ${({ theme }) => css`
    overflow: hidden;
    margin: ${theme.space[2]} 0 ${theme.space[3]};
    border: 0.5px solid ${theme.colors.border};
    border-radius: ${theme.radii.lg};
    background: ${theme.colors.surface};
  `}
`;

const PanelVideo = styled.video`
  display: block;
  width: 100%;
  height: 30vh;
  background: #000;
  object-fit: contain;
`;

const PanelBar = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.space[2]};
    padding: ${theme.space[2]} ${theme.space[3]};
    font-size: ${theme.font.footnote};
    color: ${theme.colors.textSecondary};

    strong {
      color: ${theme.colors.text};
    }
  `}
`;

const PanelButtons = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.space[1]};
`;

const SmallButton = styled.button`
  ${({ theme }) => css`
    min-width: 34px;
    height: 30px;
    padding: 0 ${theme.space[2]};
    border: 0;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.fill};
    color: ${theme.colors.text};
    font-size: ${theme.font.footnote};
    font-weight: 600;

    &:active {
      background: ${theme.colors.fillStrong};
    }
  `}
`;

const Controls = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: center;
    gap: ${theme.space[6]};
    margin: ${theme.space[2]} 0 ${theme.space[3]};
  `}
`;

const PlayButton = styled.button`
  ${({ theme }) => css`
    display: grid;
    place-items: center;
    width: 60px;
    height: 60px;
    border: 0;
    border-radius: 50%;
    background: ${theme.gradients.dance};
    color: #fff;
    box-shadow: ${theme.shadows.glowDance};

    &:active {
      transform: scale(0.95);
    }
  `}
`;

const StepButton = styled.button`
  ${({ theme }) => css`
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 50%;
    background: ${theme.colors.fill};
    color: ${theme.colors.text};
  `}
`;

const Scrubber = styled.div`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.space[3]};
    margin-bottom: ${theme.space[5]};

    input {
      flex: 1;
      accent-color: ${theme.colors.dance};
    }

    span {
      font-size: ${theme.font.footnote};
      color: ${theme.colors.textSecondary};
      font-variant-numeric: tabular-nums;
    }
  `}
`;
