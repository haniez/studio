'use client';

import { useState, useEffect } from 'react';

/**
 * A custom hook that delays updating a value until a certain amount of time has passed.
 * This is useful for implementing features like auto-saving or debounced search.
 * @param value The value to debounce.
 * @param delay The delay in milliseconds.
 * @returns The debounced value.
 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Cleanup function that will be called if the value or delay changes
    // before the timeout has finished.
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
