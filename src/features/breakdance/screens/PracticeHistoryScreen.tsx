import { useNavigate } from 'react-router';
import { DanceIcon, EmptyState, ListSection, NavButton, PlusIcon, Screen } from '@/ui';
import { PracticeRow } from '../components/PracticeRow';
import { usePractices } from '../data/hooks';

/** Every practice session, newest first. */
export function PracticeHistoryScreen() {
  const navigate = useNavigate();
  const practices = usePractices();

  return (
    <Screen
      title="Practice log"
      largeTitle={false}
      backTo="/dance"
      backLabel="Breakdance"
      actions={
        <NavButton ariaLabel="Log practice" onClick={() => void navigate('/dance/practice/new')}>
          <PlusIcon size={22} />
        </NavButton>
      }
    >
      {practices && practices.length === 0 && (
        <EmptyState
          icon={<DanceIcon size={32} />}
          title="No practice yet"
          message="Log a session to start building your history."
        />
      )}
      {practices && practices.length > 0 && (
        <ListSection
          header={`${practices.length} ${practices.length === 1 ? 'session' : 'sessions'}`}
        >
          {practices.map((entry) => (
            <PracticeRow key={entry.practice.id} entry={entry} />
          ))}
        </ListSection>
      )}
    </Screen>
  );
}
