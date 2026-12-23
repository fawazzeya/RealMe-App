import React, { useState } from 'react';
import { Icon } from '../components/Icon';
import { Switch } from '../components/Switch';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { APP_VERSION } from '../lib/strings';
import { AppState } from '../lib/types';

interface UpdatePageProps {
  state: AppState;
  onUpdate: (patch: Partial<AppState>) => void;
}

export const UpdatePage: React.FC<UpdatePageProps> = ({ state, onUpdate }) => {
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState('Web app updates automatically when a new version is published.');

  const checkAgain = async () => {
    setChecking(true);
    setNote('Checking service worker for a newer version...');
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
          if (reg.waiting || reg.installing) {
            setNote('A new version is downloading and will apply automatically.');
          } else {
            setNote(`QuickBuds Web ${APP_VERSION} is up to date.`);
          }
        } else {
          setNote(`QuickBuds Web ${APP_VERSION} is up to date.`);
        }
      } else {
        setNote(`QuickBuds Web ${APP_VERSION} is running without service worker support.`);
      }
    } catch {
      setNote(`Could not check for updates right now. Running ${APP_VERSION}.`);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="page narrow enter" data-page="update">
      <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
        <div className="grow">
          <h2>Updates</h2>
          <div className="sub">QuickBuds mobile install &amp; auto-update status</div>
        </div>
      </div>

      <div className="card updc" style={{ '--i': 1 } as React.CSSProperties}>
        <div className="updv">
          <div>
            <div className="s">Installed</div>
            <div className="pct">{APP_VERSION}</div>
          </div>
          <div>
            <div className="s">Latest</div>
            <div className="pct">{APP_VERSION}</div>
          </div>
        </div>
        <div className="s">{note}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button type="button" className="btn pri press" disabled={checking} onClick={checkAgain}>
            <Icon name="reset" />
            <span>{checking ? 'Checking...' : 'Check for update'}</span>
          </button>
          <PWAInstallButton styleMode={state.style} variant="app" />
        </div>
      </div>

      <div className="group" style={{ '--i': 2 } as React.CSSProperties}>
        <div className="row">
          <Icon name="update" />
          <div className="txt">
            <div className="t">Check for updates automatically</div>
            <div className="s">Service worker downloads new builds in the background</div>
          </div>
          <Switch checked={state.updAuto} onChange={() => onUpdate({ updAuto: !state.updAuto })} label="Auto update" />
        </div>
        <div className="row">
          <Icon name="beta" />
          <div className="txt">
            <div className="t">Include beta builds</div>
            <div className="s">Preview upcoming changes before stable release</div>
          </div>
          <Switch checked={state.updBeta} onChange={() => onUpdate({ updBeta: !state.updBeta })} label="Beta builds" />
        </div>
      </div>

      <div className="card pad" style={{ '--i': 3 } as React.CSSProperties}>
        <div className="t" style={{ marginBottom: 6 }}>How mobile updates work</div>
        <div className="prose">
          Install QuickBuds from Chrome (Android) or Safari (iPhone) using &ldquo;Add to Home Screen&rdquo;. Whenever you republish here or deploy a new commit to GitHub Pages, Vercel, or Netlify, the service worker automatically downloads the updated version the next time you open the app.
        </div>
      </div>
    </div>
  );
};
