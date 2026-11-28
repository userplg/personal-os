import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { db } from '@/core/db';
import { reportError } from '@/core/monitoring';
import { RestTimerBar } from '../components/RestTimerBar';
import { ensureSeedExercises } from '../data/exercises';

/** Wraps every gym screen: makes sure the exercise library exists and shows the rest timer. */
export function GymLayout() {
  useEffect(() => {
    ensureSeedExercises(db).catch(reportError);
  }, []);

  return (
    <>
      <Outlet />
      <RestTimerBar />
    </>
  );
}
