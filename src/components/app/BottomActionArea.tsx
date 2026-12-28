import type { ReactNode } from 'react';

export function BottomActionArea({ children }: { children: ReactNode }) {
  return <div className="app-actions">{children}</div>;
}
