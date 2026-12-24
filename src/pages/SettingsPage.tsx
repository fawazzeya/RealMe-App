import React from 'react';
import { Icon } from '../components/Icon';
import { Switch } from '../components/Switch';
import { ANC_CONN_OPTS, LANGS } from '../lib/strings';
import { AppState, PageId } from '../lib/types';

interface SettingsPageProps {
  state: AppState;
  nativeMedia: {
    native: boolean;
    hasPermission: boolean;
    title: string;
    artist: string;
  };
  onUpdate: (patch: Partial<AppState>, logMsg?: string) => void;
  onNavigate: (page: PageId) => void;
  onToggleSongColors: () => void;
  onOpenLangPicker: () => void;
  onOpenAncConnPicker: () => void;
  onOpenKnownIssues: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  state,
  nativeMedia,
  onUpdate,
  onNavigate,
  onToggleSongColors,
  onOpenLangPicker,
  onOpenAncConnPicker,
  onOpenKnownIssues,
}) => {
  const ancConnLabel = ANC_CONN_OPTS.find(([k]) => k === state.ancOnConnect)?.[1] || "Keep earbuds' mode";

  const songColorSubtitle = !nativeMedia.native
    ? 'Works in Android APK with supported music players'
    : nativeMedia.title
      ? `Now: ${nativeMedia.title}${nativeMedia.artist ? ` · ${nativeMedia.artist}` : ''}`
      : 'No notification access needed · waiting for playback';

  return (
    <div className="page narrow enter" data-page="settings">
      <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
        <div className="grow">
          <h2>Settings</h2>
        </div>
      </div>

      <div className="group" style={{ '--i': 1 } as React.CSSProperties}>
        <div className="row">
          <Icon name="eq" />
          <div className="txt">
            <div className="t">Native song colors</div>
            <div className="s">{songColorSubtitle}</div>
          </div>
          <Switch
            checked={state.colorMode === 'song'}
            onChange={onToggleSongColors}
            label="Native song colors"
          />
        </div>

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
