import React, { useEffect, useRef } from 'react';
import { Icon } from './Icon';
import { ConnStatus, PageId } from '../lib/types';

interface NavDef {
  id: PageId;
  icon: string;
  label: string;
  shortLabel?: string;
}

const MAIN_NAV: NavDef[] = [
  { id: 'overview', icon: 'battery', label: 'Overview', shortLabel: 'Home' },
  { id: 'eq', icon: 'eq', label: 'Equalizer', shortLabel: 'EQ' },
  { id: 'hearing', icon: 'hearing', label: 'Hearing profile', shortLabel: 'Hearing' },
  { id: 'gestures', icon: 'gesture', label: 'Gestures', shortLabel: 'Touch' },
  { id: 'earbud', icon: 'earbud', label: 'Earbud settings', shortLabel: 'Buds' },
];

const APP_NAV: NavDef[] = [
  { id: 'appearance', icon: 'palette', label: 'Appearance' },
  { id: 'settings', icon: 'cog', label: 'Settings', shortLabel: 'Settings' },
  { id: 'update', icon: 'update', label: 'Updates' },
  { id: 'privacy', icon: 'shield', label: 'Privacy' },
  { id: 'about', icon: 'info', label: 'About' },
];

interface SidebarProps {
  page: PageId;
  onNavigate: (page: PageId) => void;
  isSoundcore: boolean;
  devtools: boolean;
  conn: ConnStatus;
  modelName: string;
  onToggleConnect: () => void;
  styleKey: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  page,
  onNavigate,
  isSoundcore,
  devtools,
  conn,
  modelName,
  onToggleConnect,
  styleKey,
}) => {
  const sideRef = useRef<HTMLElement>(null);
  const indRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const side = sideRef.current;
    const ind = indRef.current;
    if (!side || !ind) return;
    const move = () => {
      const btn = side.querySelector('.nav[aria-current="page"]') as HTMLElement | null;
      if (!btn || btn.offsetHeight === 0) {
        ind.style.opacity = '0';
        return;
      }
      ind.style.opacity = '1';
      ind.style.height = `${btn.offsetHeight}px`;
      ind.style.transform = `translateY(${btn.offsetTop}px)`;
    };
    const raf = requestAnimationFrame(move);
    const t = window.setTimeout(move, 60);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [page, isSoundcore, devtools, styleKey]);

  const statusText = conn === 'on' ? 'Connected' : conn === 'connecting' ? 'Connecting...' : 'Disconnected';
  const visibleMain = MAIN_NAV.filter((n) => !(isSoundcore && n.id === 'hearing'));

  return (
    <aside className="side" ref={sideRef} aria-label="Navigation">
      <div className="navind" ref={indRef} aria-hidden="true" />
      <div className="logo desktop-only">
        <Icon name="budR" />
        <span>QuickBuds</span>
      </div>

      {visibleMain.map((n) => (
        <button
          key={n.id}
          type="button"
          className="nav press"
          aria-current={page === n.id ? 'page' : undefined}
          onClick={() => onNavigate(n.id)}
        >
          <Icon name={n.icon} />
          <span className="nl desktop-label">{n.label}</span>
          <span className="nl mobile-label">{n.shortLabel || n.label}</span>
        </button>
      ))}

      <div className="navlbl desktop-only">App</div>
      {APP_NAV.map((n) => {
        const keepOnMobile = n.id === 'settings';
        return (
          <button
            key={n.id}
            type="button"
            className={`nav press ${keepOnMobile ? '' : 'desktop-only'}`}
            aria-current={
              keepOnMobile && (page === 'settings' || page === 'appearance' || page === 'update' || page === 'privacy' || page === 'about')
                ? 'page'
                : page === n.id
                  ? 'page'
                  : undefined
            }
            onClick={() => onNavigate(n.id)}
          >
            <Icon name={n.icon} />
            <span className="nl desktop-label">{n.label}</span>
            <span className="nl mobile-label">{n.shortLabel || n.label}</span>
          </button>
        );
      })}

      <div className="desktop-only" style={{ flex: 1, minHeight: 8 }} />

      {devtools && (
        <button
          type="button"
          className="nav press desktop-only"
          aria-current={page === 'dev' ? 'page' : undefined}
          onClick={() => onNavigate('dev')}
        >
          <Icon name="dev" />
          <span className="nl">Dev tools</span>
        </button>
      )}

      <button
        type="button"
        className="nav press desktop-only"
        aria-current={page === 'feedback' ? 'page' : undefined}
        onClick={() => onNavigate('feedback')}
      >
        <Icon name="chat" />
        <span className="nl">Report a problem</span>
      </button>

      {!isSoundcore && (
        <button
          type="button"
          className="nav press desktop-only"
          aria-current={page === 'test' ? 'page' : undefined}
          onClick={() => onNavigate('test')}
        >
          <Icon name="test" />
          <span className="nl">Test my earbuds</span>
        </button>
      )}

      <div className="connf desktop-only">
        <span className="cdot" aria-hidden="true" />
        <div className="txt">
          <div className="t">{modelName}</div>
          <div className="s">{statusText}</div>
        </div>
        <button
          type="button"
          className="btn icon press"
          aria-label={conn === 'on' ? 'Disconnect earbuds' : 'Connect earbuds'}
          title={conn === 'on' ? 'Disconnect' : 'Connect'}
          onClick={onToggleConnect}
        >
          <Icon name="power" />
        </button>
      </div>
    </aside>
  );
};
