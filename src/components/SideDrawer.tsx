import type { ReactNode } from 'react';

interface SideDrawerProps {
  eyebrow: string;
  title: string;
  children: ReactNode;
  onClose: () => void;
}

export function SideDrawer({ eyebrow, title, children, onClose }: SideDrawerProps) {
  return (
    <div className="drawer-backdrop" role="presentation">
      <aside className="side-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <div className="drawer-header">
          <div>
            <p>{eyebrow}</p>
            <h2 id="drawer-title">{title}</h2>
          </div>
          <button type="button" className="secondary-button compact-button" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>
  );
}
