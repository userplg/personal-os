import { useNavigate } from 'react-router';
import styled, { css, useTheme } from 'styled-components';
import { toLocalDate } from '@/core/lib/dates';
import { useSettings } from '@/core/settings';
import { useDanceToday } from '@/features/breakdance/today';
import { useFoodToday } from '@/features/food/today';
import { useGymToday } from '@/features/gym/today';
import { useLearningToday } from '@/features/learning/today';
import {
  CodeIcon,
  DanceIcon,
  DumbbellIcon,
  GearIcon,
  NavButton,
  Scene,
  Screen,
  UtensilsIcon,
} from '@/ui';
import { TodayCard } from '../components/TodayCard';
import { greetingFor } from '../greeting';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/** Home: today across every module, one card each, plus the way into Settings. */
export function HomeScreen() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { weekStart } = useSettings();
  const now = new Date();
  const today = toLocalDate(now);

  const gym = useGymToday(today);
  const food = useFoodToday(today, weekStart);
  const dance = useDanceToday(today, weekStart);
  const learn = useLearningToday(today);

  return (
    <Screen
      wide
      title={greetingFor(now.getHours())}
      eyebrow={dateFormat.format(now)}
      actions={
        <NavButton ariaLabel="Settings" onClick={() => void navigate('/settings')}>
          <GearIcon size={22} />
        </NavButton>
      }
    >
      <Banner height={128}>One small step a day.</Banner>
      <Cards>
        <TodayCard
          module="Gym"
          icon={<DumbbellIcon size={18} />}
          color={theme.colors.gym}
          soft={theme.colors.gymSoft}
          summary={gym}
        />
        <TodayCard
          module="Food"
          icon={<UtensilsIcon size={18} />}
          color={theme.colors.food}
          soft={theme.colors.foodSoft}
          summary={food}
        />
        <TodayCard
          module="Dance"
          icon={<DanceIcon size={18} />}
          color={theme.colors.dance}
          soft={theme.colors.danceSoft}
          summary={dance}
        />
        <TodayCard
          module="Learn"
          icon={<CodeIcon size={18} />}
          color={theme.colors.learn}
          soft={theme.colors.learnSoft}
          summary={learn}
        />
      </Cards>
    </Screen>
  );
}

const Banner = styled(Scene)`
  margin-bottom: ${({ theme }) => theme.space[4]};
`;

/** One column on phones, two on wide screens. */
const Cards = styled.div`
  ${({ theme }) => css`
    display: grid;
    gap: ${theme.space[4]};

    @media (min-width: ${theme.layout.wideBreakpoint}) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: ${theme.space[4]};
    }
  `}
`;
