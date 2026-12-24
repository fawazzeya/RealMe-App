import React from 'react';
import { Icon } from '../components/Icon';
import { Switch } from '../components/Switch';
import { ANC_CONN_OPTS, LANGS } from '../lib/strings';
import { AppState, PageId } from '../lib/types';

interface SettingsPageProps {
  state: AppState;
  onUpdate: (patch: Partial<AppState>, logMsg?: string) => void;
  onNavigate: (page: PageId) => void;
  onOpenLangPicker: () => void;
  onOpenAncConnPicker: () => void;
  onOpenKnownIssues: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  state,
  onUpdate,
  onNavigate,
  onOpenLangPicker,
  onOpenAncConnPicker,
  onOpenKnownIssues,
}) => {
  const ancConnLabel = ANC_CONN_OPTS.find(([k]) => k === state.ancOnConnect)?.[1] || "Keep earbuds' mode";

  return (
    <div className="page narrow enter" data-page="settings">
      <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
        <div className="grow">
          <h2>Settings</h2>
        </div>
      </div>

      <div className="group" style={{ '--i': 1 } as React.CSSProperties}>
        <button type="button" className="row press" onClick={() => onNavigate('appearance')}>
          <Icon name="palette" />
          <div className="txt">
            <div className="t">Appearance</div>
            <div className="s">Style, theme &amp; song colors</div>
          </div>
          <Icon name="chev" className="ch" />
        </button>

        <button type="button" className="row press" onClick={onOpenLangPicker}>
          <Icon name="language" />
          <div className="txt">
            <div className="t">Language</div>
            <div className="s">{LANGS[state.lang] || 'English'}</div>
          </div>
          <Icon name="chev" className="ch" />
        </button>

        <button type="button" className="row press" onClick={onOpenAncConnPicker}>
          <Icon name="connectMode" />
          <div className="txt">
            <div className="t">Noise control on connect</div>
            <div className="s">{ancConnLabel}</div>
          </div>
          <Icon name="chev" className="ch" />
        </button>

        <div className="row">
          <Icon name="battery" />
          <div className="txt">
            <div className="t">Hide old battery levels</div>
          </div>
          <Switch
            checked={state.hideOldBattery}
            onChange={() => onUpdate({ hideOldBattery: !state.hideOldBattery })}
            label="Hide old battery levels"
          />
        </div>
      </div>

      <div className="group" style={{ '--i': 2 } as React.CSSProperties}>
        <button type="button" className="row press" onClick={() => onNavigate('update')}>
          <Icon name="update" />
          <div className="txt">
            <div className="t">Updates</div>
          </div>
          <Icon name="chev" className="ch" />
        </button>

        <div className="row">
          <Icon name="dev" />
          <div className="txt">
            <div className="t">Developer tools</div>
          </div>
          <Switch
            checked={state.devtools}
            onChange={() => onUpdate({ devtools: !state.devtools }, `Dev tools: ${!state.devtools ? 'shown' : 'hidden'}`)}
            label="Developer tools"
          />
        </div>

        <button type="button" className="row press" onClick={onOpenKnownIssues}>
          <Icon name="warn" />
          <div className="txt">
            <div className="t">Known issues</div>
          </div>
          <Icon name="chev" className="ch" />
        </button>

        <button type="button" className="row press" onClick={() => onNavigate('about')}>
          <Icon name="info" />
          <div className="txt">
            <div className="t">About</div>
          </div>
          <Icon name="chev" className="ch" />
        </button>
      </div>
    </div>
  );
};
