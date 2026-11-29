import { Outlet } from 'react-router';
import {
  CodeIcon,
  DanceIcon,
  DumbbellIcon,
  GearIcon,
  TabBar,
  UtensilsIcon,
  type TabItem,
} from '@/ui';

// A Home tab joins in Phase 6; other modules get tabs as they are built.
const TABS: readonly TabItem[] = [
  { to: '/gym', label: 'Gym', icon: <DumbbellIcon size={22} /> },
  { to: '/food', label: 'Food', icon: <UtensilsIcon size={22} /> },
  { to: '/dance', label: 'Dance', icon: <DanceIcon size={22} /> },
  { to: '/learn', label: 'Learn', icon: <CodeIcon size={22} /> },
  { to: '/settings', label: 'Settings', icon: <GearIcon size={22} /> },
];

export function TabLayout() {
  return (
    <>
      <Outlet />
      <TabBar items={TABS} />
    </>
  );
}
