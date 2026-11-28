import { useEffect } from 'react';
import { useRouteError } from 'react-router';
import { reportError } from '@/core/monitoring';
import { Button, EmptyState } from '@/ui';

/** Shown when a screen crashes. Reports the error and offers a reload. */
export function RouteError() {
  const error = useRouteError();

  useEffect(() => {
    reportError(error);
  }, [error]);

  return (
    <EmptyState
      title="Something went wrong"
      message="Your data is safe. Reloading the app usually fixes this."
      action={<Button onClick={() => window.location.assign('/')}>Reload</Button>}
    />
  );
}
