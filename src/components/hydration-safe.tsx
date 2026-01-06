'use client';

import { useState, useEffect } from 'react';

type HydrationSafeProps = {
  children: React.ReactNode;
};

/**
 * A wrapper component that ensures its children are only rendered on the client-side.
 * This is used to prevent React hydration errors with components that generate
 * unique IDs or rely on browser-specific APIs during their initial render.
 */
export default function HydrationSafe({ children }: HydrationSafeProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return null;
  }

  return <>{children}</>;
}
