import type { ReactNode } from 'react';

interface StatusBadgeProps {
  children: ReactNode;
  tone?: 'default' | 'danger';
}

export function StatusBadge({ children, tone = 'default' }: StatusBadgeProps) {
  return <span className={tone === 'danger' ? 'status blocked-status' : 'status'}>{children}</span>;
}
