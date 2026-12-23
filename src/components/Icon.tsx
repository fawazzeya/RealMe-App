import React from 'react';
import { BIG, I, tint } from '../lib/icons';

interface IconProps {
  name: string;
  className?: string;
}

export const Icon: React.FC<IconProps> = ({ name, className = '' }) => {
  const big = BIG[name];
  const viewBox = big ? big[0] : '0 0 24 24';
  const raw = big ? big[1] : I[name] || '';
  return (
    <span className={`ic ${className}`} data-ic={name}>
      <svg viewBox={viewBox} aria-hidden="true" dangerouslySetInnerHTML={{ __html: tint(raw) }} />
    </span>
  );
};
