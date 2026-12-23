import React, { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { Segmented } from '../components/Segmented';
import { Switch } from '../components/Switch';
import {
  ActivePalette,
  BUILTIN,
  fromHsv,
  GLASS_BGS,
  hex,
  hsvOf,
  PalettePreset,
  PaletteTokens,
  QUICK_COLORS,
  TOKEN_META,
  WALLS,
  wallpaperTokens,
} from '../lib/palette';
import { buildCoverGradient, SongOverview } from '../lib/songColor';
import { AppState, AppStyle, BuiltinTheme, ColorMode } from '../lib/types';

const STYLES: Array<{ id: AppStyle; label: string }> = [
  { id: 'material', label: 'Material' },
  { id: 'quickbuds', label: 'QuickBuds' },
  { id: 'pixel', label: 'Pixel art' },
  { id: 'glass', label: 'Glass' },
];

const COLOR_MODES: Array<{ id: ColorMode; label: string }> = [
  { id: 'song', label: 'Song' },
  { id: 'wallpaper', label: 'Wallpaper' },
  { id: 'accent', label: 'Accent' },
  { id: 'palette', label: 'Custom' },
];

const BUILTIN_THEMES: Array<{ id: BuiltinTheme; label: string }> = [
  { id: 'oled', label: 'OLED Black' },
  { id: 'dark', label: 'Classic Dark' },
  { id: 'white', label: 'White' },
];

interface AppearancePageProps {
  state: AppState;
  palette: ActivePalette;
  songs: SongOverview[];
  activeSong: SongOverview;
  onSelectSong: (id: string) => void;
  onToggleSongReactive: () => void;
  onChangeStyle: (style: AppStyle, ev: React.MouseEvent<HTMLButtonElement>) => void;
  onChangeTheme: (theme: BuiltinTheme, ev: React.MouseEvent<HTMLButtonElement>) => void;
  onToggleAuto: () => void;
  onChangeColorMode: (mode: ColorMode) => void;
  onPickAccent: (color: number) => void;
  onPickGlassBg: (id: string) => void;
  onPickWall: (idx: number) => void;
  onCreatePreset: () => void;
  onSelectPreset: (id: string) => void;
  onDeletePreset: (id: string) => void;
  onUpdatePresetToken: (key: keyof PaletteTokens, color: number) => void;
  onChangeEditTok: (idx: number) => void;
}

export const AppearancePage: React.FC<AppearancePageProps> = ({
  state,
  palette,
  songs,
  activeSong,
  onSelectSong,
  onToggleSongReactive,
  onChangeStyle,
  onChangeTheme,
  onToggleAuto,
  onChangeColorMode,
  onPickAccent,
  onPickGlassBg,
  onPickWall,
  onCreatePreset,
  onSelectPreset,
  onDeletePreset,
  onUpdatePresetToken,
  onChangeEditTok,
}) => {
  const activePreset: PalettePreset | undefined = state.presets.find((x) => x.id === state.activePreset);
  const editTokenKey = TOKEN_META[state.editTok]?.[0] || 'accent';
  const pickerColor =
    state.colorMode === 'palette' && activePreset
      ? activePreset[editTokenKey]
      : state.accent ?? palette.accent;

  const [h, s, v] = hsvOf(pickerColor);
  const [hexInput, setHexInput] = useState(hex(pickerColor));

  useEffect(() => {
    setHexInput(hex(pickerColor).toUpperCase());
  }, [pickerColor]);

  const applyPickedColor = (c: number) => {
    if (state.colorMode === 'palette' && activePreset) {
      onUpdatePresetToken(editTokenKey, c);
    } else {
      onPickAccent(c);
    }
  };

  const wallPreview = wallpaperTokens(state.theme, WALLS[state.wall]?.seed ?? WALLS[0].seed);

  return (
    <div className="page enter" data-page="appearance">
      <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
        <div className="grow">
          <h2>Appearance</h2>
          <div className="sub">Style, theme, and glass backgrounds</div>
        </div>
      </div>

      <div className="group" style={{ '--i': 1 } as React.CSSProperties}>
        <div className="srow">
          <div className="txt">
            <div className="t">Style</div>
            <div className="s">Visual language across window and tray panel</div>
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

        <div className="srow">
          <div className="txt">
            <div className="t">Theme</div>
            <div className="s">{state.auto ? 'Following system color scheme' : BUILTIN[state.theme].name}</div>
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

        <div className="row">
          <Icon name="palette" />
          <div className="txt">
            <div className="t">Match system theme</div>
            <div className="s">Switch automatically between light and dark</div>
          </div>
          <Switch checked={state.auto} onChange={onToggleAuto} label="Match system theme" />
        </div>
      </div>

      <div className="group" style={{ '--i': 2 } as React.CSSProperties}>
        <div className="srow">
          <div className="txt">
            <div className="t">Colors</div>
            <div className="s">Source for surface and accent tones</div>
          </div>
          <div className="ctrl">
            <Segmented
              className="txt"
              value={COLOR_MODES.findIndex((x) => x.id === state.colorMode)}
              onChange={(i) => onChangeColorMode(COLOR_MODES[i].id)}
              items={COLOR_MODES.map((x) => ({ label: x.label }))}
            />
          </div>
        </div>

        {state.colorMode === 'song' && (
          <div className="srow cpanel" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div className="txt">
                <div className="t">Adapted to {activeSong.title}</div>
                <div className="s">{activeSong.genre} · {activeSong.mood} — {activeSong.summary}</div>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <span className="s" style={{ margin: 0 }}>Live frequency pulse</span>
                <Switch checked={state.songReactive} onChange={onToggleSongReactive} label="Live frequency pulse" />
              </div>
            </div>
            <div className="song-list">
              {songs.map((sg) => (
                <button
                  key={sg.id}
                  type="button"
                  className="song-item press"
                  aria-pressed={sg.id === activeSong.id}
                  onClick={() => onSelectSong(sg.id)}
                >
                  <span className="cov" style={{ background: sg.coverUrl ? undefined : buildCoverGradient(sg) }}>
                    {sg.coverUrl && <img src={sg.coverUrl} alt="" />}
                  </span>
                  <span className="txt">
                    <div className="t">{sg.title}</div>
                    <div className="s">{sg.mood} · {sg.genre}</div>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {state.colorMode === 'wallpaper' && (
          <div className="srow cpanel">
            <div className="txt">
              <div className="t">Wallpaper palette</div>
              <div className="s">Derived from {WALLS[state.wall]?.name}</div>
            </div>
            <div className="ctrl" style={{ gap: 10, alignItems: 'center' }}>
              <div className="tones">
                <span style={{ background: hex(wallPreview.bg) }} />
                <span style={{ background: hex(wallPreview.card) }} />
                <span style={{ background: hex(wallPreview.accent) }} />
                <span style={{ background: hex(wallPreview.text2) }} />
              </div>
              <div className="chips">
                {WALLS.map((w, idx) => (
                  <button
                    key={w.name}
                    type="button"
                    className="cs press"
                    aria-label={w.name}
                    aria-pressed={state.wall === idx}
                    style={{ background: hex(w.seed) }}
                    onClick={() => onPickWall(idx)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {(state.colorMode === 'accent' || (state.colorMode === 'palette' && activePreset)) && (
          <div className="srow cpanel" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            {state.colorMode === 'palette' && (
              <>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  {state.presets.map((pr) => (
                    <div key={pr.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <button
                        type="button"
                        className="chip press"
                        aria-pressed={state.activePreset === pr.id}
                        onClick={() => onSelectPreset(pr.id)}
                      >
                        <span className="mini">
                          <i style={{ background: hex(pr.bg) }} />
                          <i style={{ background: hex(pr.accent) }} />
                        </span>
                        <span>{pr.name}</span>
                      </button>
                      <button
                        type="button"
                        className="btn icon press"
                        aria-label={`Delete ${pr.name}`}
                        onClick={() => onDeletePreset(pr.id)}
                      >
                        <Icon name="x" />
                      </button>
                    </div>
                  ))}
                  {state.presets.length < 3 && (
                    <button type="button" className="btn press" onClick={onCreatePreset}>
                      <Icon name="plus" />
                      <span>New palette</span>
                    </button>
                  )}
                </div>
                <div className="tokens">
                  {TOKEN_META.map(([key, label], idx) => (
                    <button
                      key={key}
                      type="button"
                      className="tok press"
                      aria-pressed={state.editTok === idx}
                      onClick={() => onChangeEditTok(idx)}
                    >
                      <i style={{ background: hex(activePreset![key]) }} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="picker">
              <div className="pv" style={{ background: hex(pickerColor) }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  className="hex"
                  maxLength={7}
                  value={hexInput}
                  aria-label="Hex color"
                  onChange={(e) => {
                    const raw = e.target.value;
                    setHexInput(raw);
                    const clean = raw.replace(/^#/, '');
                    if (/^[0-9a-fA-F]{6}$/.test(clean)) {
                      applyPickedColor(parseInt(clean, 16));
                    }
                  }}
                />
                {QUICK_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="cs press"
                    aria-label={hex(c)}
                    aria-pressed={pickerColor === c}
                    style={{ background: hex(c) }}
                    onClick={() => applyPickedColor(c)}
                  />
                ))}
                {state.recentColors.slice(0, 4).map((c) => (
                  <button
                    key={`r-${c}`}
                    type="button"
                    className="cs press"
                    aria-label={`Recent ${hex(c)}`}
                    style={{ background: hex(c) }}
                    onClick={() => applyPickedColor(c)}
                  />
                ))}
              </div>
              <div className="sls">
                <div className="sl">
                  <span>H</span>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={Math.round(h)}
                    style={{ '--tr': 'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)' } as React.CSSProperties}
                    onChange={(e) => applyPickedColor(fromHsv(Number(e.target.value), s, Math.max(0.15, v)))}
                    aria-label="Hue"
                  />
                </div>
                <div className="sl">
                  <span>S</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(s * 100)}
                    style={{
                      '--tr': `linear-gradient(90deg,${hex(fromHsv(h, 0, Math.max(0.15, v)))},${hex(fromHsv(h, 1, Math.max(0.15, v)))})`,
                    } as React.CSSProperties}
                    onChange={(e) => applyPickedColor(fromHsv(h, Number(e.target.value) / 100, Math.max(0.15, v)))}
                    aria-label="Saturation"
                  />
                </div>
                <div className="sl">
                  <span>V</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(v * 100)}
                    style={{
                      '--tr': `linear-gradient(90deg,#000,${hex(fromHsv(h, s, 1))})`,
                    } as React.CSSProperties}
                    onChange={(e) => applyPickedColor(fromHsv(h, s, Number(e.target.value) / 100))}
                    aria-label="Brightness"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {state.colorMode === 'palette' && !activePreset && (
          <div className="srow">
            <div className="txt">
              <div className="t">No custom palette yet</div>
              <div className="s">Create up to 3 custom 6-color palettes</div>
            </div>
            <button type="button" className="btn pri press" onClick={onCreatePreset}>
              <Icon name="plus" />
              <span>Create palette</span>
            </button>
          </div>
        )}
      </div>

      {state.style === 'glass' && (
        <div className="card pad" style={{ '--i': 3 } as React.CSSProperties}>
          <div className="srow" style={{ padding: 0 }}>
            <div className="txt">
              <div className="t">Glass background</div>
              <div className="s">Backdrop used behind translucent glass panels</div>
            </div>
            <div className="gsws">
              {GLASS_BGS.map((g) => {
                let bg = 'rgba(255,255,255,.08)';
                if (g.blobs) {
                  bg = `radial-gradient(circle at 20% 25%,${hex(g.blobs[0])},transparent 60%),radial-gradient(circle at 80% 75%,${hex(g.blobs[1])},transparent 60%),#111320`;
                } else if (g.id === 'accent') {
                  bg = `radial-gradient(circle at 30% 30%,${hex(palette.accent)},#121218 75%)`;
                } else if (g.id === 'black') {
                  bg = '#000';
                }
                return (
                  <button
                    key={g.id}
                    type="button"
                    className="gsw press"
                    aria-pressed={state.glassBg === g.id}
                    onClick={() => onPickGlassBg(g.id)}
                  >
                    <span style={{ background: bg }} />
                    <span>{g.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
