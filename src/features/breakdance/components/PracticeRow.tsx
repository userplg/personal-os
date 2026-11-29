import { parseLocalDate } from '@/core/lib/dates';
import { ListRow } from '@/ui';
import type { PracticeWithMoves } from '../data/practice';
import { formatMinutes } from '../domain';

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

/** One practice session as a list row: date, moves worked on, time. */
export function PracticeRow({ entry }: { entry: PracticeWithMoves }) {
  const { practice, moves } = entry;
  const names = moves.map((move) => move.name);
  const subtitle =
    names.length === 0
      ? (practice.notes ?? 'No moves recorded')
      : names.length <= 3
        ? names.join(', ')
        : `${names.slice(0, 3).join(', ')} +${names.length - 3}`;
  return (
    <ListRow
      label={dayFormat.format(parseLocalDate(practice.localDate))}
      subtitle={subtitle}
      detail={formatMinutes(practice.durationMinutes)}
      to={`/dance/practice/${practice.id}`}
    />
  );
}
