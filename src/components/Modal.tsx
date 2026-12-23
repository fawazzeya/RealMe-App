import React, { useEffect, useRef } from 'react';
import { pixelize } from '../lib/dotArt';
import { AppStyle } from '../lib/types';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  size?: 'pk' | 'md' | 'wide';
  styleMode: AppStyle;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ open, onClose, title, size = 'md', styleMode, children }) => {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open && cardRef.current && styleMode === 'pixel') {
      const id = requestAnimationFrame(() => pixelize(cardRef.current, styleMode));
      return () => cancelAnimationFrame(id);
    }
  }, [open, styleMode, children]);

  if (!open) return null;

  const sizeClass = size === 'pk' ? 'pk' : size === 'wide' ? 'wide' : '';

  return (
    <div
      className="scrim"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={cardRef}
        className={`dlg card ${sizeClass}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        {title && <h3>{title}</h3>}
        {children}
      </div>
    </div>
  );
};
