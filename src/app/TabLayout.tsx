import { Outlet } from 'react-router';
import styled from 'styled-components';
import {
  CodeIcon,
  DanceIcon,
  DumbbellIcon,
  GearIcon,
  HomeIcon,
  Mascot,
  Scene,
  Sidebar,
  TabBar,
  UtensilsIcon,
  type TabItem,
} from '@/ui';

// Phones: a floating tab bar, with Settings behind the gear button on Home.
const TABS: readonly TabItem[] = [
  { to: '/', label: 'Home', icon: <HomeIcon size={22} />, end: true },
  { to: '/gym', label: 'Gym', icon: <DumbbellIcon size={22} /> },
  { to: '/food', label: 'Food', icon: <UtensilsIcon size={22} /> },
  { to: '/dance', label: 'Dance', icon: <DanceIcon size={22} /> },
  { to: '/learn', label: 'Learn', icon: <CodeIcon size={22} /> },
];

// Wide screens: a sidebar, which has room for Settings too.
const SIDEBAR_ITEMS: readonly TabItem[] = [
  ...TABS,
  { to: '/settings', label: 'Settings', icon: <GearIcon size={22} /> },
];

/** Only one of the two navigations shows, decided in CSS by screen width. */
export function TabLayout() {
  return (
    <>
      <Main>
        <Outlet />
      </Main>
      <Sidebar
        items={SIDEBAR_ITEMS}
        brand={
          <>
            <Mascot size={26} />
            Personal OS
          </>
        }
        footer={<Scene height={104} />}
      />
      <TabBar items={TABS} />
    </>
  );
}

/** Leaves room for the sidebar when it shows (the variable is 0 on phones). */
const Main = styled.div`
  padding-left: var(--sidebar-width);
`;
