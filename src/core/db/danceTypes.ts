import type { LocalDate } from '@/core/lib/dates';
import type { BaseRecord } from './types';

/*
 * Breakdance record types. Like the gym and food types, they live in core/db
 * because the Dexie schema is global; the breakdance feature owns all logic that
 * reads and writes them (src/features/breakdance/data).
 */

/** Branches of the skill tree, in the order the app shows them. */
export const DANCE_BRANCHES = ['toprock', 'godowns', 'footwork', 'freezes', 'power'] as const;
export type DanceBranch = (typeof DANCE_BRANCHES)[number];

/** Self-rated progress on a move: 0 Not started … 5 Battle-ready. */
export const DANCE_LEVELS = [0, 1, 2, 3, 4, 5] as const;
export type DanceLevel = (typeof DANCE_LEVELS)[number];

/** The level a prerequisite needs before the moves after it count as unlocked. */
export const UNLOCK_LEVEL: DanceLevel = 3;

/** A move in the skill tree ("Six-step"). Starter moves have a fixed id; yours get a UUID. */
export interface DanceMoveRecord extends BaseRecord {
  name: string;
  branch: DanceBranch;
  description: string | null;
  /** Moves that should reach UNLOCK_LEVEL first. May be in other branches. */
  prerequisiteIds: string[];
  /** Order within the branch (lower first). */
  position: number;
  level: DanceLevel;
  /** 0 = from the starter tree, 1 = added by you. */
  isCustom: 0 | 1;
  notes: string | null;
  archivedAt: number | null;
}

/** One change of a move's level, so progress can be shown over time. */
export interface DanceLevelChangeRecord extends BaseRecord {
  moveId: string;
  fromLevel: DanceLevel;
  toLevel: DanceLevel;
  occurredAt: number;
}

/** A practice session. */
export interface DancePracticeRecord extends BaseRecord {
  localDate: LocalDate;
  durationMinutes: number;
  notes: string | null;
}

/** A move worked on in a practice session. */
export interface DancePracticeMoveRecord extends BaseRecord {
  practiceId: string;
  moveId: string;
  /** Copied from the practice so a move's history can be read by date without a join. */
  localDate: LocalDate;
}

export const DANCE_VIDEO_KINDS = ['attempt', 'reference'] as const;
export type DanceVideoKind = (typeof DANCE_VIDEO_KINDS)[number];

/** A clip attached to a move: your own attempt, or a reference to learn from. */
export interface DanceVideoRecord extends BaseRecord {
  moveId: string;
  kind: DanceVideoKind;
  /** The video file in `mediaFiles`. */
  fileId: string;
  /** A small JPEG preview in `mediaFiles`, or null if one couldn't be made. */
  thumbnailFileId: string | null;
  durationSeconds: number | null;
  sizeBytes: number;
  /** When the clip was recorded (the file's date), Unix ms. */
  recordedAt: number;
  notes: string | null;
}

/**
 * A file stored on this device (videos, thumbnails). Kept apart from the
 * metadata so lists never load the large data, and left out of the JSON export.
 */
export interface MediaFileRecord extends BaseRecord {
  blob: Blob;
  mimeType: string;
  sizeBytes: number;
}
