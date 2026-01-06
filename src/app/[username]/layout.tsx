
import React from 'react';

// The layout's only responsibility is to render the children,
// which will be the page component.
export default function UserPublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
