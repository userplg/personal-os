import type { LocalDate } from '@/core/lib/dates';
import type { BaseRecord } from './types';

/*
 * Gym record types. They live in core/db because the Dexie schema and its
 * version history are global to the database; the gym feature owns all logic
 * that reads and writes them (src/features/gym/data).
 */

export const TRACKING_TYPES = ['weight_reps', 'reps', 'time'] as const;
export type TrackingType = (typeof TRACKING_TYPES)[number];

export const MUSCLE_GROUPS = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'core',
  'full_body',
] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export const EQUIPMENT = [
  'barbell',
  'dumbbell',
  'machine',
  'cable',
  'bodyweight',
  'kettlebell',
  'other',
] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export interface ExerciseRecord extends BaseRecord {
  name: string;
  trackingType: TrackingType;
  primaryMuscle: MuscleGroup;
  equipment: Equipment;
  /** 0 = from the built-in library (stable "seed-" id), 1 = created by the user. */
  isCustom: 0 | 1;
  notes: string | null;
  archivedAt: number | null;
}

export interface WorkoutRecord extends BaseRecord {
  name: string;
  templateId: string | null;
  startedAt: number;
  /** null while the workout is in progress. */
  endedAt: number | null;
  localDate: LocalDate;
  notes: string | null;
}

export interface WorkoutExerciseRecord extends BaseRecord {
  workoutId: string;
  exerciseId: string;
  position: number;
  notes: string | null;
}

export const SET_TYPES = ['warmup', 'working'] as const;
export type SetType = (typeof SET_TYPES)[number];

export interface WorkoutSetRecord extends BaseRecord {
  workoutExerciseId: string;
  /** Denormalised for fast history queries and cascading deletes. */
  workoutId: string;
  /** Denormalised for fast per-exercise history and personal records. */
  exerciseId: string;
  position: number;
  setType: SetType;
  weightKg: number | null;
  reps: number | null;
  durationS: number | null;
  /** null = not done (yet). */
  completedAt: number | null;
}
