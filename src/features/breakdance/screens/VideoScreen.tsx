import { useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import styled, { css } from 'styled-components';
import { db, type DanceVideoKind, type DanceVideoRecord } from '@/core/db';
import { reportError } from '@/core/monitoring';
import { Button, ListRow, ListSection, Screen, SegmentedControl, TextAreaField } from '@/ui';
import { useMediaBlob, useVideo } from '../data/hooks';
import { deleteVideo, updateVideo, type VideoDetail } from '../data/videos';
import { formatBytes, formatClipLength } from '../domain';
import { useBlobSource } from '../hooks/useBlobSource';
import { SPEEDS, VIDEO_KIND_LABELS, type Speed } from '../labels';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** Plays one clip, with slow motion, and lets you label, compare or delete it. */
export function VideoScreen() {
  const { videoId } = useParams();
  const detail = useVideo(videoId);

  if (detail === undefined) return null;
  if (detail === null) return <Navigate to="/dance" replace />;
  return <VideoView detail={detail} key={detail.video.id} />;
}

function VideoView({ detail }: { detail: VideoDetail }) {
  const { video, move, others } = detail;
  const navigate = useNavigate();
  const blob = useMediaBlob(video.fileId);
  const playerRef = useRef<HTMLVideoElement>(null);
  useBlobSource(playerRef, blob);
  const [speed, setSpeed] = useState<Speed>('1');
  const [notes, setNotes] = useState(video.notes ?? '');

  function changeSpeed(value: Speed) {
    setSpeed(value);
    if (playerRef.current) playerRef.current.playbackRate = Number(value);
  }

  function changeKind(kind: DanceVideoKind) {
    updateVideo(db, video.id, { kind }).catch(reportError);
  }

  async function handleDelete() {
    if (!window.confirm('Delete this video from your phone? This cannot be undone.')) return;
    try {
      await deleteVideo(db, video.id);
      void navigate(`/dance/moves/${move.id}`, { replace: true });
    } catch (error) {
      reportError(error);
    }
  }

  return (
    <Screen
      title={`${move.name}: ${VIDEO_KIND_LABELS[video.kind]}`}
      largeTitle={false}
      backTo={`/dance/moves/${move.id}`}
      backLabel={move.name}
    >
      <Player
        ref={playerRef}
        controls
        playsInline
        preload="metadata"
        onLoadedMetadata={(event) => {
          event.currentTarget.playbackRate = Number(speed);
        }}
      />
      {blob === null && <Missing>This video's file is no longer on this phone.</Missing>}

      <ListSection>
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
        <ListRow
          label="Type"
          control={
            <SegmentedControl
              ariaLabel="Video type"
              options={[
                { value: 'attempt', label: 'Mine' },
                { value: 'reference', label: 'Reference' },
              ]}
              value={video.kind}
              onChange={changeKind}
            />
          }
        />
        <ListRow label="Recorded" detail={dateFormat.format(video.recordedAt)} />
        {video.durationSeconds !== null && (
          <ListRow label="Length" detail={formatClipLength(video.durationSeconds)} />
        )}
        <ListRow label="Size" detail={formatBytes(video.sizeBytes)} />
      </ListSection>

      <ListSection>
        <TextAreaField
          label="Notes"
          hint="Saved when you leave the box"
          placeholder="What to fix: hips higher, wider legs…"
          rows={3}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          onBlur={() => {
            if (notes !== (video.notes ?? '')) {
              updateVideo(db, video.id, { notes }).catch(reportError);
            }
          }}
        />
      </ListSection>

      {others.length > 0 && (
        <ListSection header="Compare with">
          {others.map((other: DanceVideoRecord) => (
            <ListRow
              key={other.id}
              label={VIDEO_KIND_LABELS[other.kind]}
              subtitle={dateFormat.format(other.recordedAt)}
              detail={formatClipLength(other.durationSeconds)}
              to={`/dance/compare?a=${video.id}&b=${other.id}`}
            />
          ))}
        </ListSection>
      )}

      <Button variant="danger" fullWidth onClick={() => void handleDelete()}>
        Delete video
      </Button>
    </Screen>
  );
}

const Player = styled.video`
  ${({ theme }) => css`
    display: block;
    width: 100%;
    max-height: 62vh;
    margin: ${theme.space[3]} 0 ${theme.space[5]};
    border-radius: ${theme.radii.lg};
    background: #000;
  `}
`;

const Missing = styled.p`
  ${({ theme }) => css`
    margin: -${theme.space[3]} ${theme.space[1]} ${theme.space[5]};
    color: ${theme.colors.textSecondary};
  `}
`;
