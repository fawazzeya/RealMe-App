import React from 'react';
import { Icon } from '../components/Icon';
import { Switch } from '../components/Switch';
import { PRIVACY_BODY } from '../lib/strings';
import { AppState } from '../lib/types';

interface PrivacyPageProps {
  state: AppState;
  onUpdate: (patch: Partial<AppState>) => void;
  onDisableAllOnline: () => void;
  onResetInstallId: () => void;
}

export const PrivacyPage: React.FC<PrivacyPageProps> = ({
  state,
  onUpdate,
  onDisableAllOnline,
  onResetInstallId,
}) => (
  <div className="page narrow enter" data-page="privacy">
    <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
      <div className="grow">
        <h2>Privacy</h2>
        <div className="sub">Network preferences and local install ID</div>
      </div>
    </div>

    <div className="card pad" style={{ '--i': 1 } as React.CSSProperties}>
      <div className="prose">{PRIVACY_BODY}</div>
      <div className="s" style={{ marginTop: 10 }}>
        Install ID: <span className="mono">{state.installId}</span>
      </div>
    </div>

    <div className="group" style={{ '--i': 2 } as React.CSSProperties}>
      <div className="row">
        <Icon name="shield" />
        <div className="txt">
          <div className="t">Anonymous install count</div>
          <div className="s">Disabled in browser mode (local preference only)</div>
        </div>
        <Switch checked={state.count} onChange={() => onUpdate({ count: !state.count })} label="Install count" />
      </div>
      <div className="row">
        <Icon name="update" />
        <div className="txt">
          <div className="t">Update checks</div>
          <div className="s">Disabled in browser mode</div>
        </div>
        <Switch checked={state.updAuto} onChange={() => onUpdate({ updAuto: !state.updAuto })} label="Update checks" />
      </div>
      <div className="row">
        <Icon name="beta" />
        <div className="txt">
          <div className="t">Beta channel</div>
          <div className="s">Opt in to pre-release updates</div>
        </div>
        <Switch checked={state.updBeta} onChange={() => onUpdate({ updBeta: !state.updBeta })} label="Beta channel" />
      </div>
    </div>

    <div className="btnrow" style={{ '--i': 3 } as React.CSSProperties}>
      <button type="button" className="btn press" onClick={onDisableAllOnline}>
        <Icon name="eyeOff" />
        <span>Disable all online features</span>
      </button>
      <button type="button" className="btn press" onClick={onResetInstallId}>
        <Icon name="reset" />
        <span>Reset install ID</span>
      </button>
    </div>
  </div>
);
