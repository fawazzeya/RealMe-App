import React from 'react';
import { EarbudsArt } from '../components/EarbudsArt';
import { Icon } from '../components/Icon';
import { Segmented } from '../components/Segmented';
import { Switch } from '../components/Switch';
import { ModelCapabilities, ModelEntry } from '../lib/models';
import { AppState, PageId } from '../lib/types';

const SPATIAL_LABELS = ['Fixed', 'Head tracking', 'Concert'];

const WAVE_BARS = [
  16, 26, 20, 38, 28, 52, 34, 62, 42, 72, 48, 82, 54, 68, 42, 58, 32, 44, 24, 34, 18, 26, 14,
];

interface OverviewPageProps {
  state: AppState;
  model: ModelEntry;
  caps: ModelCapabilities;
  nativeSong?: { title: string; artist: string; color: string | null } | null;
  batteryNote?: string | null;
  onOpenModelPicker: () => void;
  onDetectEarphones: () => void;
  onToggleConnect: () => void;
  onSetAnc: (mode: number) => void;
  onSetLevel: (lv: number) => void;
  onToggleSwitch: (key: 'll' | 'hq' | 'sp' | 'wind' | 'hp' | 'dual' | 'wearAuto' | 'bass') => void;
  onOpenSpatialPicker: () => void;
  onNavigate: (page: PageId) => void;
  onUpdateSc: (patch: Partial<AppState['sc']>) => void;
}

interface BatteryMeterProps {
  badge?: string;
  label: string;
  pct: number | null;
  tone: 'bud' | 'case';
}

const BatteryMeter: React.FC<BatteryMeterProps> = ({ badge, label, pct, tone }) => {
  const clamped = pct == null ? 0 : Math.max(0, Math.min(100, pct));
  const isLow = pct != null && pct <= 20;
  const fillStyle: React.CSSProperties = {
    width: `${clamped}%`,
    background: isLow
      ? '#EF4444'
      : tone === 'case'
        ? '#10B981'
        : 'linear-gradient(90deg, #EAB308 0%, #84CC16 100%)',
  };

  return (
    <div className="rm-bat-item">
      <div className="rm-bat-head">
        <div className="rm-bat-left">
          {badge ? <span className="rm-bat-badge">{badge}</span> : null}
          {label ? <span className="rm-bat-lbl">{label}</span> : null}
        </div>
        <span className={`rm-bat-val${isLow ? ' low' : ''}`}>{pct == null ? '–' : `${pct}%`}</span>
      </div>
      <div
        className="rm-bat-track"
        role="progressbar"
        aria-label={`${badge || label} battery`}
        aria-valuenow={pct ?? undefined}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="rm-bat-fill" style={fillStyle} />
      </div>
    </div>
  );
};

export const OverviewPage: React.FC<OverviewPageProps> = ({
  state,
  model,
  caps,
  nativeSong,
  batteryNote,
  onOpenModelPicker,
  onDetectEarphones,
  onToggleConnect,
  onSetAnc,
  onSetLevel,
  onToggleSwitch,
  onOpenSpatialPicker,
  onNavigate,
  onUpdateSc,
}) => {
  const showLevels = state.anc === 1 && caps.ancLevels.some(Boolean);
  const currentEqLabel = caps.isSoundcore
    ? state.sc.eqPreset === 0xfefe
      ? 'Custom'
      : `Preset #${state.sc.eqPreset + 1}`
    : state.eqPreset;
  const hiResBlockedBySpatial = !caps.isSoundcore && caps.hasSpatial && state.sp;
  const spatialBlockedByHiRes = !caps.isSoundcore && caps.hasHiRes && state.hq;

  const isConnected = state.conn === 'on';
  const statusLabel = isConnected ? 'Connected' : state.conn === 'connecting' ? 'Connecting…' : 'Disconnected';
  const codecLine = caps.bestHiResCodec || caps.codecs.slice(0, 2).join(' · ') || 'AAC · SBC';
  const shortModel = model.name.replace(new RegExp(`^${model.brand}\\s+`, 'i'), '').trim() || model.name;
  const cardBrandTitle = model.brand === 'Soundcore' ? 'Soundcore' : `${model.brand} Buds`;

  const noiseModes = [
    { id: 1, icon: 'anc', label: 'Noise Cancellation', short: 'ANC', enabled: caps.ancModes[1] },
    { id: 2, icon: 'adaptive', label: 'Adaptive', short: 'Adaptive', enabled: caps.ancModes[2] },
    { id: 3, icon: 'transp', label: 'Transparency', short: 'Transparency', enabled: caps.ancModes[3] },
    { id: 0, icon: 'off', label: 'Off', short: 'Off', enabled: caps.ancModes[0] },
  ].filter((m) => m.enabled);

  return (
    <div className="page enter rm-page" data-page="overview">
      {/* Screen 2 top circular action bar */}
      <div className="rm-top" style={{ '--i': 0 } as React.CSSProperties}>
        <button
          type="button"
          className="rm-circle-btn press"
          onClick={onDetectEarphones}
          title="Detect paired earphones"
          aria-label="Detect paired earphones"
        >
          <Icon name="devices" />
        </button>
        <span style={{ flex: 1 }} />
        <button
          type="button"
          className={`rm-circle-btn press${isConnected ? ' on' : ''}`}
          aria-label={isConnected ? 'Disconnect earbuds' : 'Connect earbuds'}
          title={isConnected ? 'Disconnect earbuds' : 'Connect earbuds'}
          onClick={onToggleConnect}
        >
          <Icon name="power" />
        </button>
      </div>

      {/* Screen 2 greeting header */}
      <div className="rm-greeting" style={{ '--i': 0 } as React.CSSProperties}>
        <h1>My Buds</h1>
        <button type="button" className="rm-sub-btn press" onClick={onOpenModelPicker} title="Switch earbud model">
          <span>{shortModel}</span>
          <Icon name="chev" className="rm-dn" />
        </button>
      </div>

      {/* Screen 2 pure white hero card — tap art/title to open Screen 3 device controls */}
      <div className="card rm-hero budsw" style={{ '--i': 1 } as React.CSSProperties}>
        <button
          type="button"
          className="rm-hero-click press"
          onClick={() => onNavigate('earbud')}
          aria-label={`Open ${model.name} controls`}
        >
          <div className="rm-hero-info">
            <div className="rm-card-title">{cardBrandTitle}</div>
            <div className="rm-card-sub">{shortModel}</div>
            <div className="rm-status">
              <span
                className={`rm-dot${isConnected ? ' live' : state.conn === 'connecting' ? ' busy' : ''}`}
                aria-hidden="true"
              />
              <span>{statusLabel}</span>
            </div>
          </div>

          <div className="rm-hero-art">
            <EarbudsArt connected={isConnected} oneButton={caps.oneButton} brandLabel={model.brand} variant="case" />
          </div>
        </button>

        {(() => {
          if (caps.oneButton) {
            return state.battery.L != null ? (
              <div className="rm-bat one">
                <BatteryMeter label="Neckband" pct={state.battery.L} tone="bud" />
              </div>
            ) : (
              <div className="rm-bat-empty">Battery level not reported by this device</div>
            );
          }

          const hasL = state.battery.L != null;
          const hasR = state.battery.R != null;
          const hasC = state.battery.C != null;
          const count = (hasL ? 1 : 0) + (hasR ? 1 : 0) + (hasC ? 1 : 0);

          if (count === 0) {
            return <div className="rm-bat-empty">Battery level not reported by this device</div>;
          }

          return (
            <div className={`rm-bat${count === 1 ? ' one' : count === 2 ? ' two' : ''}`}>
              {hasL && <BatteryMeter badge="L" label="" pct={state.battery.L} tone="bud" />}
              {hasR && <BatteryMeter badge="R" label="" pct={state.battery.R} tone="bud" />}
              {hasC && <BatteryMeter label="Case" pct={state.battery.C} tone="case" />}
            </div>
          );
        })()}

        {batteryNote && <div className="rm-bat-note">{batteryNote}</div>}
      </div>

      {/* Active native song color banner (only when native media is playing) */}
      {nativeSong && nativeSong.title && (
        <div className="card rm-song" style={{ '--i': 1 } as React.CSSProperties}>
          <span
            className="rm-song-dot"
            aria-hidden="true"
            style={{ background: nativeSong.color || 'var(--accent)' }}
          />
          <div className="rm-song-txt">
            <div className="t">{nativeSong.title}</div>
            {nativeSong.artist && <div className="s">{nativeSong.artist}</div>}
          </div>
        </div>
      )}

      {/* Screen 2 primary section: Noise Control tray + split yellow/black Hi-Res Audio & Bass banner */}
      <div className="rm-main-grid">
        {caps.hasAnc && noiseModes.length > 0 && (
          <div className="rm-noise-wrap" style={{ '--i': 2 } as React.CSSProperties}>
            <div className="rm-section-lbl">Noise Control</div>
            <div className="rm-noise-tray">
              <div
                className="rm-noise-grid"
                style={{ gridTemplateColumns: `repeat(${noiseModes.length}, minmax(0, 1fr))` }}
              >
                {noiseModes.map((mode) => {
                  const active = state.anc === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      className={`rm-noise-tile press${active ? ' active' : ''}`}
                      aria-pressed={active}
                      onClick={() => onSetAnc(mode.id)}
                    >
                      <span className="rm-noise-circle">
                        <Icon name={mode.icon} />
                      </span>
                      <span className="rm-noise-txt">
                        {noiseModes.length >= 4 ? mode.short : mode.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`lvls-wrap ${showLevels ? 'open' : 'shut'}`}>
              <div className="rm-lvls-inner">
                <Segmented
                  className="txt rm-lvls-seg"
                  value={state.level >= 0 ? state.level : -1}
                  onChange={(i) => onSetLevel(i)}
                  items={[
                    { label: 'Mild', hidden: !caps.ancLevels[0] },
                    { label: 'Moderate', hidden: !caps.ancLevels[1] },
                    { label: 'Deep', hidden: !caps.ancLevels[2] },
                    { label: 'Smart', hidden: !caps.ancLevels[3] },
                  ]}
                />
              </div>
            </div>

            {caps.isSoundcore && state.anc === 1 && (
              <div className="rm-sub-row">
                <div className="txt">
                  <div className="t">ANC scene</div>
                </div>
                <div className="ctrl" style={{ flex: '0 1 240px' }}>
                  <Segmented
                    className="txt"
                    value={state.sc.ancMode === 'outdoor' ? 0 : state.sc.ancMode === 'indoor' ? 1 : 2}
                    onChange={(idx) =>
                      onUpdateSc({ ancMode: idx === 0 ? 'outdoor' : idx === 1 ? 'indoor' : 'transport' })
                    }
                    items={[
                      { label: 'Outdoor' },
                      { label: 'Indoor' },
                      { label: 'Transport' },
                    ]}
                  />
                </div>
              </div>
            )}

            {caps.isSoundcore && state.anc === 3 && (
              <div className="rm-sub-row">
                <div className="txt">
                  <div className="t">Transparency mode</div>
                </div>
                <div className="ctrl" style={{ flex: '0 1 210px' }}>
                  <Segmented
                    className="txt"
                    value={state.sc.transparencyMode === 'full' ? 0 : 1}
                    onChange={(idx) => onUpdateSc({ transparencyMode: idx === 0 ? 'full' : 'vocal' })}
                    items={[{ label: 'Full' }, { label: 'Vocal' }]}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Screen 2 split yellow-to-black Hi-Res Audio & Bass banner */}
        {caps.hasEq && (
          <button
            type="button"
            className="rm-hires-banner press"
            style={{ '--i': 3 } as React.CSSProperties}
            onClick={() => onNavigate('eq')}
          >
            <svg
              className="rm-hires-curve"
              viewBox="0 0 360 140"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M170 -10 C220 20, 145 78, 196 150 L370 150 L370 -10 Z"
                fill="#141414"
              />
              <path
                d="M150 -10 C205 28, 128 84, 178 150 L215 150 C165 82, 240 24, 185 -10 Z"
                fill="rgba(20,20,20,0.22)"
              />
            </svg>

            <div className="rm-hires-copy">
              <div className="rm-hires-title">Hi-Res Audio &amp; Bass</div>
              <div className="rm-hires-sub">
                {codecLine} · {currentEqLabel}
                {caps.eqFreqs.length ? ` (${caps.eqFreqs.length}-band EQ)` : ''}
              </div>
            </div>

            <div className="rm-hires-right" aria-hidden="true">
              <div className="rm-waveform">
                {WAVE_BARS.map((h, idx) => (
                  <span key={idx} style={{ height: `${h}%` }} />
                ))}
              </div>
              <span className="rm-hires-arrow">
                <Icon name="chev" />
              </span>
            </div>
          </button>
        )}
      </div>

      {/* Clean quick switches (matches Screen 3 rows) */}
      <div className="col" style={{ '--i': 4 } as React.CSSProperties}>
        <div className="rm-section-lbl" style={{ paddingLeft: 4 }}>Controls</div>
        <div className="group rm-quick-group">
          {caps.hasAnc && caps.ancModes[2] && (
            <div className="row">
              <span className="rm-row-ic">
                <Icon name="adaptive" />
              </span>
              <div className="txt">
                <div className="t">Smart Adaptive ANC</div>
                <div className="s">Adjusts automatically to surroundings</div>
              </div>
              <Switch
                checked={state.anc === 2}
                onChange={() => onSetAnc(state.anc === 2 ? 1 : 2)}
                label="Smart Adaptive ANC"
              />
            </div>
          )}
          {caps.hasGame && (
            <div className="row">
              <span className="rm-row-ic">
                <Icon name="bolt" />
              </span>
              <div className="txt">
                <div className="t">Low Latency Game Mode</div>
                <div className="s">Ultra-low wireless audio delay</div>
              </div>
              <Switch checked={state.ll} onChange={() => onToggleSwitch('ll')} label="Low latency game mode" />
            </div>
          )}
          {caps.hasSpatial && (
            <div className="row">
              <span className="rm-row-ic">
                <Icon name="spatial" />
              </span>
              <div className="txt">
                <div className="t">360° Spatial Audio</div>
                <div className="s">
                  {caps.spatialModes ? SPATIAL_LABELS[state.spatialType] || 'Fixed' : '3D soundstage'}
                  {spatialBlockedByHiRes ? ' · turns off Hi-Res' : ''}
                </div>
              </div>
              {caps.spatialModes && state.sp && (
                <button type="button" className="btn press" onClick={onOpenSpatialPicker}>
                  {SPATIAL_LABELS[state.spatialType] || 'Fixed'}
                </button>
              )}
              <Switch
                checked={state.sp}
                dimmed={spatialBlockedByHiRes}
                onChange={() => onToggleSwitch('sp')}
                label="360° Spatial audio"
              />
            </div>
          )}
          {caps.hasHiRes && (
            <div className="row">
              <span className="rm-row-ic">
                <Icon name="hires" />
              </span>
              <div className="txt">
                <div className="t">Hi-Res Audio</div>
                <div className="s">
                  {codecLine}
                  {hiResBlockedBySpatial ? ' · turns off 3D audio' : ''}
                </div>
              </div>
              <Switch
                checked={state.hq}
                dimmed={hiResBlockedBySpatial}
                onChange={() => onToggleSwitch('hq')}
                label="Hi-Res audio"
              />
            </div>
          )}
          {caps.hasControls && (
            <button type="button" className="row press" onClick={() => onNavigate('gestures')}>
              <span className="rm-row-ic">
                <Icon name="gesture" />
              </span>
              <div className="txt">
                <div className="t">Gestures</div>
                <div className="s">Tap, hold &amp; adaptive controls</div>
              </div>
              <Icon name="chev" className="ch" />
            </button>
          )}
          <button type="button" className="row press" onClick={() => onNavigate('earbud')}>
            <span className="rm-row-ic">
              <Icon name="earbud" />
            </span>
            <div className="txt">
              <div className="t">All Device Settings</div>
              <div className="s">Find buds, fit test, multipoint &amp; firmware</div>
            </div>
            <Icon name="chev" className="ch" />
          </button>
        </div>
      </div>
    </div>
  );
};
