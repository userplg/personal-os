import type { Equipment, MuscleGroup, TrackingType } from '@/core/db';

export interface SeedExercise {
  /** Stable id, identical on every device, so seeded exercises never duplicate when syncing. */
  id: string;
  name: string;
  primaryMuscle: MuscleGroup;
  equipment: Equipment;
  trackingType: TrackingType;
}

function seed(
  name: string,
  primaryMuscle: MuscleGroup,
  equipment: Equipment,
  trackingType: TrackingType = 'weight_reps',
): SeedExercise {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return { id: `seed-${slug}`, name, primaryMuscle, equipment, trackingType };
}

/**
 * Built-in exercise library, focused on barbell, machine and dumbbell training.
 * Ids are derived from names: never rename an entry, add a new one instead.
 */
export const SEED_EXERCISES: readonly SeedExercise[] = [
  // Chest
  seed('Barbell Bench Press', 'chest', 'barbell'),
  seed('Incline Barbell Bench Press', 'chest', 'barbell'),
  seed('Decline Barbell Bench Press', 'chest', 'barbell'),
  seed('Dumbbell Bench Press', 'chest', 'dumbbell'),
  seed('Incline Dumbbell Press', 'chest', 'dumbbell'),
  seed('Dumbbell Fly', 'chest', 'dumbbell'),
  seed('Machine Chest Press', 'chest', 'machine'),
  seed('Pec Deck', 'chest', 'machine'),
  seed('Cable Crossover', 'chest', 'cable'),
  seed('Push-up', 'chest', 'bodyweight', 'reps'),

  // Back
  seed('Deadlift', 'back', 'barbell'),
  seed('Barbell Row', 'back', 'barbell'),
  seed('Pendlay Row', 'back', 'barbell'),
  seed('T-Bar Row', 'back', 'barbell'),
  seed('Rack Pull', 'back', 'barbell'),
  seed('Dumbbell Row', 'back', 'dumbbell'),
  seed('Lat Pulldown', 'back', 'cable'),
  seed('Seated Cable Row', 'back', 'cable'),
  seed('Straight-Arm Pulldown', 'back', 'cable'),
  seed('Machine Row', 'back', 'machine'),
  seed('Pull-up', 'back', 'bodyweight', 'reps'),
  seed('Chin-up', 'back', 'bodyweight', 'reps'),

  // Shoulders
  seed('Overhead Press', 'shoulders', 'barbell'),
  seed('Seated Dumbbell Shoulder Press', 'shoulders', 'dumbbell'),
  seed('Arnold Press', 'shoulders', 'dumbbell'),
  seed('Machine Shoulder Press', 'shoulders', 'machine'),
  seed('Lateral Raise', 'shoulders', 'dumbbell'),
  seed('Cable Lateral Raise', 'shoulders', 'cable'),
  seed('Reverse Pec Deck', 'shoulders', 'machine'),
  seed('Face Pull', 'shoulders', 'cable'),
  seed('Upright Row', 'shoulders', 'barbell'),
  seed('Barbell Shrug', 'shoulders', 'barbell'),

  // Arms
  seed('Barbell Curl', 'biceps', 'barbell'),
  seed('EZ-Bar Curl', 'biceps', 'barbell'),
  seed('Dumbbell Curl', 'biceps', 'dumbbell'),
  seed('Hammer Curl', 'biceps', 'dumbbell'),
  seed('Preacher Curl', 'biceps', 'machine'),
  seed('Cable Curl', 'biceps', 'cable'),
  seed('Close-Grip Bench Press', 'triceps', 'barbell'),
  seed('Skull Crusher', 'triceps', 'barbell'),
  seed('Triceps Pushdown', 'triceps', 'cable'),
  seed('Overhead Cable Triceps Extension', 'triceps', 'cable'),
  seed('Dip', 'triceps', 'bodyweight', 'reps'),

  // Legs
  seed('Back Squat', 'quads', 'barbell'),
  seed('Front Squat', 'quads', 'barbell'),
  seed('Smith Machine Squat', 'quads', 'machine'),
  seed('Leg Press', 'quads', 'machine'),
  seed('Hack Squat', 'quads', 'machine'),
  seed('Leg Extension', 'quads', 'machine'),
  seed('Goblet Squat', 'quads', 'dumbbell'),
  seed('Bulgarian Split Squat', 'quads', 'dumbbell'),
  seed('Walking Lunge', 'quads', 'dumbbell'),
  seed('Romanian Deadlift', 'hamstrings', 'barbell'),
  seed('Good Morning', 'hamstrings', 'barbell'),
  seed('Lying Leg Curl', 'hamstrings', 'machine'),
  seed('Seated Leg Curl', 'hamstrings', 'machine'),
  seed('Hip Thrust', 'glutes', 'barbell'),
  seed('Hip Abduction Machine', 'glutes', 'machine'),
  seed('Hip Adduction Machine', 'glutes', 'machine'),
  seed('Standing Calf Raise', 'calves', 'machine'),
  seed('Seated Calf Raise', 'calves', 'machine'),

  // Core
  seed('Cable Crunch', 'core', 'cable'),
  seed('Ab Crunch Machine', 'core', 'machine'),
  seed('Hanging Leg Raise', 'core', 'bodyweight', 'reps'),
  seed('Plank', 'core', 'bodyweight', 'time'),
];
