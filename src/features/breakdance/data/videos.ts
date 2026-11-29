import {
  newRecordBase,
  type DanceMoveRecord,
  type DanceVideoKind,
  type DanceVideoRecord,
  type MediaFileRecord,
  type PersonalOsDb,
} from '@/core/db';

/** Clips bigger than this are refused: storing them on an iPhone is unreliable. */
export const MAX_VIDEO_BYTES = 300 * 1024 * 1024;

export class VideoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'VideoError';
  }
}

export interface VideoInput {
  moveId: string;
  kind: DanceVideoKind;
  file: Blob;
  /** The file's own date where known (Unix ms). */
  recordedAt: number;
  durationSeconds: number | null;
  thumbnail: Blob | null;
}

function mediaFile(blob: Blob, now: number): MediaFileRecord {
  return {
    ...newRecordBase(now),
    blob,
    mimeType: blob.type || 'application/octet-stream',
    sizeBytes: blob.size,
  };
}

/** Stores a clip on this device and attaches it to a move. */
export async function addVideo(
  database: PersonalOsDb,
  input: VideoInput,
): Promise<DanceVideoRecord> {
  if (input.file.size === 0) throw new VideoError('That video file is empty.');
  if (input.file.size > MAX_VIDEO_BYTES) {
    throw new VideoError('That clip is over 300 MB. Trim it in Photos first, then add it again.');
  }
  if (input.file.type && !input.file.type.startsWith('video/')) {
    throw new VideoError('That file is not a video.');
  }
  const now = Date.now();
  const file = mediaFile(input.file, now);
  const thumbnail = input.thumbnail ? mediaFile(input.thumbnail, now) : null;
  const video: DanceVideoRecord = {
    ...newRecordBase(now),
    moveId: input.moveId,
    kind: input.kind,
    fileId: file.id,
    thumbnailFileId: thumbnail?.id ?? null,
    durationSeconds:
      input.durationSeconds !== null && Number.isFinite(input.durationSeconds)
        ? input.durationSeconds
        : null,
    sizeBytes: input.file.size,
    recordedAt: input.recordedAt,
    notes: null,
  };
  await database.transaction('rw', database.mediaFiles, database.danceVideos, async () => {
    await database.mediaFiles.add(file);
    if (thumbnail) await database.mediaFiles.add(thumbnail);
    await database.danceVideos.add(video);
  });
  return video;
}

export async function updateVideo(
  database: PersonalOsDb,
  videoId: string,
  changes: { kind?: DanceVideoKind; notes?: string | null },
): Promise<void> {
  await database.danceVideos.update(videoId, {
    ...(changes.kind ? { kind: changes.kind } : {}),
    ...(changes.notes !== undefined ? { notes: changes.notes?.trim() || null } : {}),
    updatedAt: Date.now(),
  });
}

/**
 * Deletes a clip. The records are soft-deleted like everything else, but the
 * video data itself is dropped straight away to free space on the phone.
 */
export async function deleteVideo(database: PersonalOsDb, videoId: string): Promise<void> {
  const now = Date.now();
  await database.transaction('rw', database.danceVideos, database.mediaFiles, async () => {
    const video = await database.danceVideos.get(videoId);
    if (!video) return;
    await database.danceVideos.update(videoId, { deletedAt: now, updatedAt: now });
    for (const fileId of [video.fileId, video.thumbnailFileId]) {
      if (!fileId) continue;
      await database.mediaFiles.update(fileId, {
        blob: new Blob([]),
        sizeBytes: 0,
        deletedAt: now,
        updatedAt: now,
      });
    }
  });
}

/** The stored data of a video or thumbnail, or null if it's gone. */
export async function loadMediaBlob(
  database: PersonalOsDb,
  fileId: string | null,
): Promise<Blob | null> {
  if (!fileId) return null;
  const file = await database.mediaFiles.get(fileId);
  return file && file.deletedAt === null ? file.blob : null;
}

export interface VideoDetail {
  video: DanceVideoRecord;
  move: DanceMoveRecord;
  /** The move's other clips, newest first, for comparing. */
  others: DanceVideoRecord[];
}

export async function loadVideo(
  database: PersonalOsDb,
  videoId: string,
): Promise<VideoDetail | null> {
  const video = await database.danceVideos.get(videoId);
  if (!video || video.deletedAt !== null) return null;
  const move = await database.danceMoves.get(video.moveId);
  if (!move || move.deletedAt !== null) return null;
  const others = (await database.danceVideos.where('moveId').equals(move.id).toArray())
    .filter((other) => other.deletedAt === null && other.id !== videoId)
    .sort((a, b) => b.recordedAt - a.recordedAt);
  return { video, move, others };
}

/** The best pair to compare: newest attempt against newest reference, else the two newest. */
export function comparisonPair(
  videos: readonly DanceVideoRecord[],
): [DanceVideoRecord, DanceVideoRecord] | null {
  const sorted = [...videos].sort((a, b) => b.recordedAt - a.recordedAt);
  const attempt = sorted.find((v) => v.kind === 'attempt');
  const reference = sorted.find((v) => v.kind === 'reference');
  if (attempt && reference) return [attempt, reference];
  const [first, second] = sorted;
  return first && second ? [first, second] : null;
}
