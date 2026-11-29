import type { DanceBranch, DanceLevel, DanceVideoKind } from '@/core/db';

export const BRANCH_LABELS: Record<DanceBranch, string> = {
  toprock: 'Toprock',
  godowns: 'Go-downs',
  footwork: 'Footwork',
  freezes: 'Freezes',
  power: 'Power moves',
};

export const BRANCH_BLURBS: Record<DanceBranch, string> = {
  toprock: 'Standing steps to the beat',
  godowns: 'Getting from standing to the floor',
  footwork: 'Moves on the floor, on your hands and feet',
  freezes: 'Holding a shape to hit the music',
  power: 'Spins and continuous rotations',
};

export const LEVEL_LABELS: Record<DanceLevel, string> = {
  0: 'Not started',
  1: 'Learning',
  2: 'Getting there',
  3: 'Clean',
  4: 'Confident',
  5: 'Battle-ready',
};

export const LEVEL_HINTS: Record<DanceLevel, string> = {
  0: 'Not tried yet',
  1: 'Working on the basics',
  2: 'Can do it slowly or with help',
  3: 'Clean on its own',
  4: 'Confident in a round',
  5: 'Ready for a battle, any time',
};

export const VIDEO_KIND_LABELS: Record<DanceVideoKind, string> = {
  attempt: 'My attempt',
  reference: 'Reference',
};

/** Playback speeds offered for slow-motion review. */
export const SPEEDS = [
  { value: '0.25', label: '¼×', ariaLabel: 'Quarter speed' },
  { value: '0.5', label: '½×', ariaLabel: 'Half speed' },
  { value: '1', label: '1×', ariaLabel: 'Normal speed' },
] as const;
export type Speed = (typeof SPEEDS)[number]['value'];
