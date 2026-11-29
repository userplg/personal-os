import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { db } from '@/core/db';
import { reportError } from '@/core/monitoring';
import { ensureSeedMoves } from '../data/moves';

/** Wraps every breakdance screen: makes sure the starter tree exists. */
export function DanceLayout() {
  useEffect(() => {
    ensureSeedMoves(db).catch(reportError);
  }, []);

  return <Outlet />;
}
