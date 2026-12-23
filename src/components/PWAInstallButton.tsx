import React, { useState } from 'react';
import { Icon } from './Icon';
import { usePWAInstall } from '../lib/usePWAInstall';
import { AppStyle } from '../lib/types';

interface PWAInstallButtonProps {
  styleMode: AppStyle;
  variant?: 'bar' | 'app';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ styleMode, variant = 'bar' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const btnClass = variant === 'bar' ? 'pbtn' : 'btn pri press';
  const btnStyle =
    variant === 'bar'
      ? { border: '1px solid var(--page-line)', color: 'var(--page-ink)' }
      : undefined;

  if (isInstallable) {
    return (
      <button type="button" className={btnClass} style={btnStyle} onClick={install}>
        <Icon name="update" />
        <span>Install app</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        className={btnClass}
        style={btnStyle}
        onClick={() => setShowGuide(true)}
      >
        <Icon name="update" />
        <span>{isIOS ? 'Install on iOS' : 'Get on mobile'}</span>
      </button>

      {showGuide && (
        <div
          className="scrim"
          style={{ position: 'fixed', zIndex: 50 }}
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="dlg card pk" role="dialog" aria-modal="true" aria-label="Install QuickBuds on mobile">
            <h3>Install QuickBuds on mobile</h3>
            <div className="prose" style={{ whiteSpace: 'pre-line', textAlign: 'left' }}>
              {isIOS
                ? '1. Open this link in Safari on your iPhone or iPad.\n2. Tap the Share button in the toolbar.\n3. Scroll down and tap Add to Home Screen.\n\nUpdates download automatically whenever a new version is published.'
                : 'Android (Chrome):\n1. Open this link in Chrome.\n2. Tap the ⋮ menu in the top-right corner.\n3. Tap Add to Home screen or Install app.\n\niPhone (Safari):\n1. Tap Share → Add to Home Screen.\n\nUpdates download automatically whenever a new version is published.'}
            </div>
            <div className="acts">
              <button type="button" className="btn pri press" onClick={() => setShowGuide(false)}>
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
