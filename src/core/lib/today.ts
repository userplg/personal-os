/**
 * The contract between the Home screen and each module: a short, already
 * formatted summary of where that module stands today. Each feature builds its
 * own (it owns the logic and the wording); Home only lays the cards out.
 */
export interface TodaySummary {
  /** The main line, e.g. "Workout in progress". */
  headline: string;
  /** One supporting line, or null. */
  detail: string | null;
  /** Label/value pairs shown under the headline, e.g. Lunch → "Chicken curry". */
  lines?: readonly { label: string; value: string }[];
  /** Where tapping the card goes. */
  to: string;
  /** The call to action on the card, e.g. "Resume". */
  action: string;
  /** Something is happening right now (a workout in progress). */
  live?: boolean;
}
