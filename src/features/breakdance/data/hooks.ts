import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/core/db';
import { listMoves, loadMoveDetail } from './moves';
import { listPractices, loadPractice } from './practice';
import { loadMediaBlob, loadVideo } from './videos';

/*
 * Live queries: components re-render automatically whenever the data changes.
 * `undefined` means "still loading"; `null` means "not found".
 */

export function useMoves() {
  return useLiveQuery(() => listMoves(db), []);
}

export function useMoveDetail(moveId: string | undefined) {
  return useLiveQuery(async () => (moveId ? loadMoveDetail(db, moveId) : null), [moveId]);
}

export function usePractices(limit?: number) {
  return useLiveQuery(() => listPractices(db, limit), [limit]);
}

export function usePractice(practiceId: string | undefined) {
  return useLiveQuery(async () => (practiceId ? loadPractice(db, practiceId) : null), [practiceId]);
}

export function useVideo(videoId: string | undefined) {
  return useLiveQuery(async () => (videoId ? loadVideo(db, videoId) : null), [videoId]);
}

/** A stored video or thumbnail. Only loads when asked, so lists stay light. */
export function useMediaBlob(fileId: string | null | undefined) {
  return useLiveQuery(async () => loadMediaBlob(db, fileId ?? null), [fileId]);
}
