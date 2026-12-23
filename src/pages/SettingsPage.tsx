import React from 'react';
import { Icon } from '../components/Icon';
import { Switch } from '../components/Switch';
import { ANC_CONN_OPTS, CORNERS, LANGS } from '../lib/strings';
import { AppState } from '../lib/types';

interface SettingsPageProps {
  state: AppState;
  onUpdate: (patch: Partial<AppState>, logMsg?: string) => void;
  onOpenLangPicker: () => void;
  onOpenCornerPicker: () => void;
  onOpenAncConnPicker: () => void;
  onOpenKnownIssues: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  state,
  onUpdate,
  onOpenLangPicker,
  onOpenCornerPicker,
  onOpenAncConnPicker,
  onOpenKnownIssues,
}) => {
  const ancConnLabel = ANC_CONN_OPTS.find(([k]) => k === state.ancOnConnect)?.[1] || "Keep earbuds' mode";

  return (
    <div className="page enter" data-page="settings">
      <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
        <div className="grow">
          <h2>App settings</h2>
          <div className="sub">Behavior, tray panel, and diagnostics</div>
        </div>
      </div>

      <div className="group" style={{ '--i': 1 } as React.CSSProperties}>
        <button type="button" className="row press" onClick={onOpenLangPicker}>
          <Icon name="language" />
          <div className="txt">
            <div className="t">Language</div>
            <div className="s">{LANGS[state.lang] || 'English'}</div>
          </div>
          <Icon name="chev" className="ch" />
        </button>

        <div className="row">
          <Icon name="power" />
          <div className="txt">
            <div className="t">Launch at startup</div>
            <div className="s">Preference saved locally (desktop app feature)</div>
          </div>
          <Switch checked={state.autostart} onChange={() => onUpdate({ autostart: !state.autostart })} label="Launch at startup" />
        </div>

        <div className="row">
          <Icon name="tray" />
          <div className="txt">
            <div className="t">Quick Settings card</div>
            <div className="s">Show compact controls in tray view</div>
          </div>
          <Switch checked={state.qsCard} onChange={() => onUpdate({ qsCard: !state.qsCard })} label="Quick Settings card" />
        </div>

        <div className="row">
          <Icon name="popup" />
          <div className="txt">
            <div className="t">Connection popup</div>
            <div className="s">Show battery popup when earbuds connect</div>
          </div>
          <Switch checked={state.popup} onChange={() => onUpdate({ popup: !state.popup })} label="Connection popup" />
        </div>

        <button type="button" className="row press" onClick={onOpenCornerPicker}>
          <Icon name="expand" />
          <div className="txt">
            <div className="t">Panel corner</div>
            <div className="s">{CORNERS[state.panelCorner] || 'Automatic'}</div>
          </div>
          <Icon name="chev" className="ch" />
        </button>
      </div>

      <div className="lbl" style={{ '--i': 2 } as React.CSSProperties}>Connection</div>
      <div className="group" style={{ '--i': 2 } as React.CSSProperties}>
        <button type="button" className="row press" onClick={onOpenAncConnPicker}>
          <Icon name="connectMode" />
          <div className="txt">
            <div className="t">Noise control on connect</div>
            <div className="s">{ancConnLabel}</div>
          </div>
          <Icon name="chev" className="ch" />
        </button>

        <div className="row">
          <Icon name="anc" />
          <div className="txt">
            <div className="t">Pick ANC strength first</div>
            <div className="s">Wait for level selection when switching to ANC</div>
          </div>
          <Switch checked={state.ancPick} onChange={() => onUpdate({ ancPick: !state.ancPick })} label="Pick ANC strength first" />
        </div>

        <div className="row">
          <Icon name="battery" />
          <div className="txt">
            <div className="t">Hide old battery levels</div>
            <div className="s">Clear cached percentages after disconnect</div>
          </div>
          <Switch
            checked={state.hideOldBattery}
            onChange={() => onUpdate({ hideOldBattery: !state.hideOldBattery })}
            label="Hide old battery levels"
          />
        </div>
      </div>

      <div className="group" style={{ '--i': 3 } as React.CSSProperties}>
        <div className="row">
          <Icon name="dev" />
          <div className="txt">
            <div className="t">Developer tools</div>
            <div className="s">Show TX/RX packet log in sidebar</div>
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
            <div className="s">Model and browser compatibility notes</div>
          </div>
          <Icon name="chev" className="ch" />
        </button>
      </div>
    </div>
  );
};
