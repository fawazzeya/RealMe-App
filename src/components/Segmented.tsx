import React from 'react';
import { Icon } from './Icon';

export interface SegItem {
  icon?: string;
  label: string;
  hidden?: boolean;
}

interface SegmentedProps {
  items: SegItem[];
  value: number;
  onChange: (index: number, ev: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}

export const Segmented: React.FC<SegmentedProps> = ({ items, value, onChange, className = '' }) => {
  let visibleCount = 0;
  let selPos = -1;
  items.forEach((it, idx) => {
    if (!it.hidden) {
      if (idx === value) selPos = visibleCount;
      visibleCount++;
    }
  });

  return (
    <div
      className={`seg ${className}`}
      role="radiogroup"
      style={{ '--n': Math.max(1, visibleCount), '--sel': Math.max(0, selPos) } as React.CSSProperties}
    >
      <span className="ind" style={{ opacity: selPos < 0 ? 0 : 1 }} />
      {items.map((it, idx) => (
        <button
          key={idx}
          type="button"
          className={`cell press ${it.hidden ? 'gone' : ''}`}
          role="radio"
          aria-checked={idx === value}
          onClick={(e) => onChange(idx, e)}
        >
          {it.icon && <Icon name={it.icon} />}
          <span>{it.label}</span>
        </button>
      ))}
    </div>
  );
};
