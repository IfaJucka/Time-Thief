import type { ReactNode } from 'react';

export interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
  action?: ReactNode;
  className?: string;
}

/**
 * Structured DARK CHRONO heading block with optional eyebrow label, subtitle, and rule.
 */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'left',
  action,
  className = '',
}: SectionHeadingProps) {
  return (
    <header
      className={`dc-section-heading ${align === 'center' ? 'dc-section-heading--center' : ''} ${className}`.trim()}
    >
      <div
        style={{
          display: 'flex',
          alignItems: align === 'center' ? 'center' : 'flex-end',
          justifyContent: align === 'center' ? 'center' : 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div>
          {eyebrow ? <div className="dc-eyebrow">{eyebrow}</div> : null}
          <h2 className="dc-heading">{title}</h2>
          {subtitle ? <p className="dc-subtitle">{subtitle}</p> : null}
        </div>
        {action ? <div>{action}</div> : null}
      </div>
      <div className="dc-section-heading__rule" aria-hidden="true" />
    </header>
  );
}
