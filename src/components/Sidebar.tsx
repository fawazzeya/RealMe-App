import React from 'react';
import { Icon } from './Icon';
import { ConnStatus, PageId } from '../lib/types';

interface NavDef {
  id: PageId;
  icon: string;
  label: string;
}

const MAIN_NAV: NavDef[] = [
  { id: 'overview', icon: 'budR', label: 'My Buds' },
  { id: 'eq', icon: 'transp', label: 'Sound & EQ' },
  { id: 'earbud', icon: 'anc', label: 'Device' },
  { id: 'gestures', icon: 'gesture', label: 'Gestures' },
];

const APP_NAV: NavDef[] = [
  { id: 'settings', icon: 'cog', label: 'Settings' },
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
}) => {
  const statusText = conn === 'on' ? 'Connected' : conn === 'connecting' ? 'Connecting…' : 'Disconnected';
  const isSettingsGroup = page === 'settings' || page === 'update' || page === 'privacy' || page === 'about';

  return (
    <aside className="side rm-side" aria-label="Navigation">
      <div className="rm-side-brand desktop-only">
        <span className="rm-side-mark" aria-hidden="true">R</span>
        <span className="rm-side-name">My Buds</span>
      </div>

      <div className="rm-side-nav">
        {MAIN_NAV.map((n) => (
          <button
            key={n.id}
            type="button"
            className="nav press"
            aria-current={page === n.id ? 'page' : undefined}
            aria-label={n.label}
            title={n.label}
            onClick={() => onNavigate(n.id)}
          >
            <Icon name={n.icon} />
            <span className="nl desktop-label">{n.label}</span>
          </button>
        ))}

        <div className="rm-navlbl desktop-only">App</div>
        {APP_NAV.map((n) => {
          const keepOnMobile = n.id === 'settings';
          const active = keepOnMobile ? isSettingsGroup : page === n.id;
          return (
            <button
              key={n.id}
              type="button"
              className={`nav press ${keepOnMobile ? '' : 'desktop-only'}`}
              aria-current={active ? 'page' : undefined}
              aria-label={n.label}
              title={n.label}
              onClick={() => onNavigate(n.id)}
            >
              <Icon name={n.icon} />
              <span className="nl desktop-label">{n.label}</span>
            </button>
          );
        })}

        {devtools && (
          <button
            type="button"
            className="nav press desktop-only"
            aria-current={page === 'dev' ? 'page' : undefined}
            onClick={() => onNavigate('dev')}
          >
            <Icon name="dev" />
            <span className="nl desktop-label">Dev tools</span>
          </button>
        )}

        <button
          type="button"
          className="nav press desktop-only"
          aria-current={page === 'feedback' ? 'page' : undefined}
          onClick={() => onNavigate('feedback')}
        >
          <Icon name="chat" />
          <span className="nl desktop-label">Feedback</span>
        </button>

        {!isSoundcore && (
          <button
            type="button"
            className="nav press desktop-only"
            aria-current={page === 'test' ? 'page' : undefined}
            onClick={() => onNavigate('test')}
          >
            <Icon name="test" />
            <span className="nl desktop-label">Test earbuds</span>
          </button>
        )}
      </div>

      <div className="rm-side-spacer desktop-only" />

      <div className="rm-conn-card desktop-only">
        <span className={`rm-dot${conn === 'on' ? ' live' : conn === 'connecting' ? ' busy' : ''}`} aria-hidden="true" />
        <div className="rm-conn-txt">
          <div className="rm-conn-name">{modelName}</div>
          <div className="rm-conn-sub">{statusText}</div>
        </div>
        <button
          type="button"
          className={`rm-conn-btn press${conn === 'on' ? ' on' : ''}`}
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
