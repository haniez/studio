import { useMemo, type DependencyList } from 'react';

/**
 * A wrapper around React's `useMemo` that adds a `__memo` property
 * to the returned value. This is used by `useCollection` and `useDoc`
 * hooks to ensure that the query or document reference they receive
 * has been properly memoized.
 *
 * @param factory The function to compute the value.
 * @param deps An array of dependencies.
 * @returns The memoized value.
 */
export function useMemoFirebase<T>(factory: () => T, deps: DependencyList): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(factory, deps);

  if (value && typeof value === 'object' && !('__memo' in value)) {
    try {
      Object.defineProperty(value, '__memo', {
        value: true,
        enumerable: false,
        configurable: false,
      });
    } catch (e) {
      // Ignore errors in environments where defineProperty is not supported
    }
  }

  return value;
}
