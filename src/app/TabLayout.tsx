import { Outlet } from 'react-router';
import {
  CodeIcon,
  DanceIcon,
  DumbbellIcon,
  HomeIcon,
  TabBar,
  UtensilsIcon,
  type TabItem,
} from '@/ui';

// Settings is not a tab: it opens from the gear button on Home.
const TABS: readonly TabItem[] = [
  { to: '/', label: 'Home', icon: <HomeIcon size={22} />, end: true },
  { to: '/gym', label: 'Gym', icon: <DumbbellIcon size={22} /> },
  { to: '/food', label: 'Food', icon: <UtensilsIcon size={22} /> },
  { to: '/dance', label: 'Dance', icon: <DanceIcon size={22} /> },
  { to: '/learn', label: 'Learn', icon: <CodeIcon size={22} /> },
];

export function TabLayout() {
  return (
    <>
      <Outlet />
      <TabBar items={TABS} />
    </>
  );
}
