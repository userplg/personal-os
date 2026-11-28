import type * as SentrySdk from '@sentry/react';

type SentryModule = typeof SentrySdk;

let sentry: SentryModule | null = null;

/**
 * Crash reporting. Only active when VITE_SENTRY_DSN is set at build time; otherwise
 * the Sentry SDK isn't even downloaded.
 *
 * No personal data is sent: user info, cookies, headers, bodies, query strings
 * and stack variables are not collected, there is no session replay, and
 * breadcrumbs from text inputs are dropped.
 */
export async function initMonitoring(): Promise<void> {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn) return;

  const Sentry = await import('@sentry/react');
  Sentry.init({
    dsn,
    release: `personal-os@${__APP_VERSION__}`,
    environment: import.meta.env.MODE,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    },
    tracesSampleRate: 0,
    beforeBreadcrumb(breadcrumb) {
      if (breadcrumb.category === 'ui.input') return null;
      return breadcrumb;
    },
  });
  sentry = Sentry;
}

export function isMonitoringEnabled(): boolean {
  return sentry !== null;
}

export function reportError(error: unknown): void {
  if (sentry) sentry.captureException(error);
  else console.error(error);
}
