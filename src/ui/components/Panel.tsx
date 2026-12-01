import type { HTMLAttributes, ReactNode } from 'react';

export type PanelTone = 'default' | 'elevated' | 'inset';
export type PanelPadding = 'sm' | 'md' | 'lg';
export type PanelAccent = 'none' | 'gold' | 'cyan' | 'purple' | 'past' | 'present' | 'future';

export interface PanelProps extends HTMLAttributes<HTMLDivElement> {
  tone?: PanelTone;
  padding?: PanelPadding;
  accent?: PanelAccent;
  children: ReactNode;
}

/**
 * Reusable DARK CHRONO surface container with optional timeline or theme accent.
 */
export function Panel({
  tone = 'default',
  padding = 'md',
  accent = 'none',
  className = '',
  children,
  ...rest
}: PanelProps) {
  const classes = [
    'dc-panel',
    tone === 'elevated' ? 'dc-panel--elevated' : '',
    tone === 'inset' ? 'dc-panel--inset' : '',
    `dc-panel--pad-${padding}`,
    accent !== 'none' ? `dc-accent-${accent}` : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} {...rest}>
      {children}
    </div>
  );
}
