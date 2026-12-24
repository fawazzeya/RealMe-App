import React from 'react';
import { Icon } from '../components/Icon';
import { Segmented } from '../components/Segmented';
import { Switch } from '../components/Switch';
import { BUILTIN } from '../lib/palette';
import { ANC_CONN_OPTS, LANGS } from '../lib/strings';
import { AppState, AppStyle, BuiltinTheme, PageId } from '../lib/types';

const STYLES: Array<{ id: AppStyle; label: string }> = [
  { id: 'material', label: 'Material' },
  { id: 'quickbuds', label: 'QuickBuds' },
  { id: 'pixel', label: 'Pixel' },
  { id: 'glass', label: 'Glass' },
];

const BUILTIN_THEMES: Array<{ id: BuiltinTheme; label: string }> = [
  { id: 'oled', label: 'OLED' },
  { id: 'dark', label: 'Dark' },
  { id: 'white', label: 'White' },
];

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
  onChangeTheme: (theme: BuiltinTheme, ev: React.MouseEvent<HTMLButtonElement>) => void;
  onChangeStyle: (style: AppStyle, ev: React.MouseEvent<HTMLButtonElement>) => void;
  onToggleAuto: () => void;
  onToggleSongColors: () => void;
  onOpenNotificationAccess: () => void;
  onOpenLangPicker: () => void;
  onOpenAncConnPicker: () => void;
  onOpenKnownIssues: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  state,
  nativeMedia,
  onUpdate,
  onNavigate,
  onChangeTheme,
  onChangeStyle,
  onToggleAuto,
  onToggleSongColors,
  onOpenNotificationAccess,
  onOpenLangPicker,
  onOpenAncConnPicker,
  onOpenKnownIssues,
}) => {
  const ancConnLabel = ANC_CONN_OPTS.find(([k]) => k === state.ancOnConnect)?.[1] || "Keep earbuds' mode";

  const songColorSubtitle = !nativeMedia.native
    ? 'Works in Android APK with your music apps'
    : !nativeMedia.hasPermission
      ? 'Tap to grant Notification Access'
      : nativeMedia.title
        ? `Now: ${nativeMedia.title}${nativeMedia.artist ? ` · ${nativeMedia.artist}` : ''}`
        : 'Waiting for music playback';

  return (
    <div className="page narrow enter" data-page="settings">
      <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
        <div className="grow">
          <h2>Settings</h2>
        </div>
      </div>

      <div className="group" style={{ '--i': 1 } as React.CSSProperties}>
        <div className="srow">
          <div className="txt">
            <div className="t">Theme</div>
            <div className="s">{state.auto ? 'Following system' : BUILTIN[state.theme].name}</div>
          </div>
          <div className="ctrl">
            <Segmented
              className="txt"
              value={BUILTIN_THEMES.findIndex((x) => x.id === state.theme)}
              onChange={(i, e) => onChangeTheme(BUILTIN_THEMES[i].id, e)}
              items={BUILTIN_THEMES.map((x) => ({ label: x.label }))}
            />
          </div>
        </div>

        <div className="srow">
          <div className="txt">
            <div className="t">Style</div>
          </div>
          <div className="ctrl">
            <Segmented
              className="txt"
              value={STYLES.findIndex((x) => x.id === state.style)}
              onChange={(i, e) => onChangeStyle(STYLES[i].id, e)}
              items={STYLES.map((x) => ({ label: x.label }))}
            />
          </div>
        </div>

        <div className="row">
          <Icon name="palette" />
          <div className="txt">
            <div className="t">Match system theme</div>
          </div>
          <Switch checked={state.auto} onChange={onToggleAuto} label="Match system theme" />
        </div>

        {nativeMedia.native && !nativeMedia.hasPermission ? (
          <button type="button" className="row press" onClick={onOpenNotificationAccess}>
            <Icon name="eq" />
            <div className="txt">
              <div className="t">Native song colors</div>
              <div className="s">{songColorSubtitle}</div>
            </div>
            <Icon name="chev" className="ch" />
          </button>
        ) : (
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
        )}
      </div>

      <div className="group" style={{ '--i': 2 } as React.CSSProperties}>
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

      <div className="group" style={{ '--i': 3 } as React.CSSProperties}>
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
