import { useRef, useState, type ChangeEvent } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import styled, { css } from 'styled-components';
import { db, type DanceLevel, type DanceVideoKind } from '@/core/db';
import { parseLocalDate } from '@/core/lib/dates';
import { reportError } from '@/core/monitoring';
import { requestPersistentStorage } from '@/core/storage';
import { Button, ListRow, ListSection, LockIcon, NavButton, Screen, VideoIcon } from '@/ui';
import { LevelMeter } from '../components/LevelMeter';
import { LevelPicker } from '../components/LevelPicker';
import { SectionHeading, VideoGrid } from '../components/styles';
import { VideoThumb } from '../components/VideoThumb';
import { useMoveDetail, useMoves } from '../data/hooks';
import { archiveMove, setMoveLevel } from '../data/moves';
import { addVideo, comparisonPair, VideoError } from '../data/videos';
import { blockingPrerequisites, formatBytes, indexMoves } from '../domain';
import { BRANCH_LABELS, LEVEL_LABELS } from '../labels';
import { readVideoInfo } from '../media/videoInfo';

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** A move: its level, what it needs and unlocks, practice history and videos. */
export function MoveDetailScreen() {
  const { moveId } = useParams();
  const navigate = useNavigate();
  const detail = useMoveDetail(moveId);
  const moves = useMoves();
  const fileInput = useRef<HTMLInputElement>(null);
  // A ref, not state: the file can arrive before React re-renders with a new value.
  const pendingKind = useRef<DanceVideoKind>('attempt');
  const [videoStatus, setVideoStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (detail === undefined) return null;
  if (detail === null) return <Navigate to="/dance" replace />;

  const { move, prerequisites, unlocks, practiceCount, lastPractised, levelHistory, videos } =
    detail;
  const blocking = blockingPrerequisites(move, indexMoves(moves ?? []));
  const pair = comparisonPair(videos);
  const videoBytes = videos.reduce((sum, video) => sum + video.sizeBytes, 0);
  const archived = move.archivedAt !== null;

  function changeLevel(level: DanceLevel) {
    setMoveLevel(db, move.id, level).catch(reportError);
  }

  function pickVideo(kind: DanceVideoKind) {
    pendingKind.current = kind;
    setVideoStatus(null);
    fileInput.current?.click();
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setVideoStatus('Adding video…');
    try {
      void requestPersistentStorage();
      const info = await readVideoInfo(file);
      await addVideo(db, {
        moveId: move.id,
        kind: pendingKind.current,
        file,
        recordedAt: file.lastModified || Date.now(),
        durationSeconds: info.durationSeconds,
        thumbnail: info.thumbnail,
      });
      setVideoStatus(null);
    } catch (error) {
      if (error instanceof VideoError) setVideoStatus(error.message);
      else {
        reportError(error);
        setVideoStatus('Could not save the video. Your phone may be low on space.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    if (
      !window.confirm(
        `Remove "${move.name}" from your tree? Its practice history and videos are kept.`,
      )
    ) {
      return;
    }
    try {
      await archiveMove(db, move.id);
      void navigate(`/dance/branches/${move.branch}`, { replace: true });
    } catch (error) {
      reportError(error);
    }
  }

  return (
    <Screen
      title={move.name}
      largeTitle={false}
      backTo={`/dance/branches/${move.branch}`}
      backLabel={BRANCH_LABELS[move.branch]}
      actions={
        !archived && (
          <NavButton onClick={() => void navigate(`/dance/moves/${move.id}/edit`)}>Edit</NavButton>
        )
      }
    >
      <Header>
        <Branch>{BRANCH_LABELS[move.branch]}</Branch>
        <h2>{move.name}</h2>
        {move.description && <p>{move.description}</p>}
        {blocking.length > 0 && (
          <Locked>
            <LockIcon size={14} />
            Unlocks when {blocking.map((pre) => pre.name).join(' and ')}{' '}
            {blocking.length === 1 ? 'is' : 'are'} Clean
          </Locked>
        )}
        {archived && <Locked>Removed from your tree</Locked>}
      </Header>

      <ListSection header="Your level">
        <PickerRow>
          <LevelPicker label="Level" value={move.level} onChange={changeLevel} />
        </PickerRow>
      </ListSection>

      <ListSection header="Practice">
        <ListRow label="Sessions" detail={practiceCount} />
        <ListRow
          label="Last practised"
          detail={lastPractised ? dayFormat.format(parseLocalDate(lastPractised)) : 'Never'}
        />
        <ListRow label="Log practice" tone="accent" to={`/dance/practice/new?move=${move.id}`} />
      </ListSection>

      <SectionHeading>
        <h2>Videos</h2>
        {videos.length > 0 && <span>{formatBytes(videoBytes)} on this phone</span>}
      </SectionHeading>
      {videos.length > 0 && (
        <VideoGrid>
          {videos.map((video) => (
            <VideoThumb key={video.id} video={video} />
          ))}
        </VideoGrid>
      )}
      <ListSection
        footer={
          videoStatus ??
          'Videos stay on this phone and are not included in the data export. Back up clips you want to keep in Photos.'
        }
      >
        {pair && (
          <ListRow
            label="Compare side by side"
            tone="accent"
            to={`/dance/compare?a=${pair[0].id}&b=${pair[1].id}`}
          />
        )}
        <ListRow
          leading={<VideoIcon size={20} />}
          label="Add my attempt"
          onClick={() => pickVideo('attempt')}
          disabled={busy}
        />
        <ListRow
          leading={<VideoIcon size={20} />}
          label="Add a reference clip"
          onClick={() => pickVideo('reference')}
          disabled={busy}
        />
      </ListSection>
      <HiddenInput
        ref={fileInput}
        type="file"
        accept="video/*"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => void handleFile(event)}
      />

      {(prerequisites.length > 0 || unlocks.length > 0) && (
        <ListSection header="In the tree">
          {prerequisites.map((pre) => (
            <ListRow
              key={pre.id}
              label={pre.name}
              subtitle={`Needed first · ${LEVEL_LABELS[pre.level]}`}
              control={<LevelMeter level={pre.level} />}
              to={`/dance/moves/${pre.id}`}
            />
          ))}
          {unlocks.map((next) => (
            <ListRow
              key={next.id}
              label={next.name}
              subtitle={`Unlocks next · ${LEVEL_LABELS[next.level]}`}
              control={<LevelMeter level={next.level} />}
              to={`/dance/moves/${next.id}`}
            />
          ))}
        </ListSection>
      )}

      {levelHistory.length > 0 && (
        <ListSection header="Progress">
          {levelHistory.slice(0, 10).map((change) => (
            <ListRow
              key={change.id}
              label={`${LEVEL_LABELS[change.fromLevel]} → ${LEVEL_LABELS[change.toLevel]}`}
              detail={dayFormat.format(change.occurredAt)}
            />
          ))}
        </ListSection>
      )}

      {move.notes && (
        <ListSection header="Notes">
          <Notes>{move.notes}</Notes>
        </ListSection>
      )}

      {!archived && (
        <Button variant="danger" fullWidth onClick={() => void handleRemove()}>
          Remove from tree
        </Button>
      )}
    </Screen>
  );
}

const Header = styled.div`
  ${({ theme }) => css`
    margin: ${theme.space[3]} ${theme.space[1]} ${theme.space[6]};

    h2 {
      margin: ${theme.space[1]} 0 0;
      font-size: ${theme.font.title1};
      font-weight: 800;
      letter-spacing: -0.02em;
    }

    p {
      margin: ${theme.space[2]} 0 0;
      line-height: 1.45;
      color: ${theme.colors.textSecondary};
    }
  `}
`;

const Branch = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.font.footnote};
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${theme.colors.dance};
  `}
`;

const Locked = styled.p`
  ${({ theme }) => css`
    && {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: ${theme.space[3]};
      padding: ${theme.space[2]} ${theme.space[3]};
      border-radius: ${theme.radii.md};
      background: ${theme.colors.fill};
      font-size: ${theme.font.subheadline};
      color: ${theme.colors.textSecondary};
    }
  `}
`;

const PickerRow = styled.div`
  padding: ${({ theme }) => `${theme.space[3]} ${theme.space[4]}`};
`;

const Notes = styled.p`
  ${({ theme }) => css`
    margin: 0;
    padding: ${theme.space[3]} ${theme.space[4]};
    line-height: 1.45;
    white-space: pre-wrap;
  `}
`;

const HiddenInput = styled.input`
  display: none;
`;
