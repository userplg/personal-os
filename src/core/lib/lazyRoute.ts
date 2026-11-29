import type { ComponentType } from 'react';

/**
 * Builds React Router `lazy` functions for one feature's screens.
 *
 * Every screen of a feature is exported from one barrel module
 * (`screens/index.ts`), and that module is loaded with a single dynamic
 * import, so each feature becomes one code chunk that's only fetched when
 * one of its routes is first opened. The service worker still precaches it.
 *
 * @example
 * const screen = lazyScreens(() => import('./screens'));
 * { index: true, lazy: screen('GymHomeScreen') }
 */
export function lazyScreens<Module extends Record<string, ComponentType>>(
  load: () => Promise<Module>,
) {
  return (name: keyof Module & string) => async () => ({ Component: (await load())[name] });
}
