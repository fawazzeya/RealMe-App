import React from 'react';
import { Icon } from '../components/Icon';
import { Ring } from '../components/Ring';
import { Segmented } from '../components/Segmented';
import { Switch } from '../components/Switch';
import { ModelCapabilities, ModelEntry } from '../lib/models';
import { AppState, PageId } from '../lib/types';

const SPATIAL_LABELS = ['Fixed', 'Head tracking', 'Concert'];

interface OverviewPageProps {
  state: AppState;
  model: ModelEntry;
  caps: ModelCapabilities;
  nowPlayingNode?: React.ReactNode;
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

export const OverviewPage: React.FC<OverviewPageProps> = ({
  state,
  model,
  caps,
  nowPlayingNode,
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
      : 'Preset #' + (state.sc.eqPreset + 1)
    : state.eqPreset;
  const hiResBlockedBySpatial = !caps.isSoundcore && caps.hasSpatial && state.sp;
  const spatialBlockedByHiRes = !caps.isSoundcore && caps.hasHiRes && state.hq;

  return (
    <div className="page enter" data-page="overview">
      <div className="card budsw" style={{ '--i': 0 } as React.CSSProperties}>
        <div className="bwh">
          <span className="cdot" aria-hidden="true" />
          <button type="button" className="mname press" onClick={onOpenModelPicker} title="Switch earbud model">
            <span>{model.name}</span>
            <Icon name="chev" className="dn" />
          </button>
          <span style={{ flex: 1 }} />
          <button type="button" className="btn press" onClick={onDetectEarphones} title="Detect paired earphones">
            <Icon name="devices" />
            <span>Detect</span>
          </button>
          <button
            type="button"
            className="btn icon press mobile-only"
            aria-label={state.conn === 'on' ? 'Disconnect earbuds' : 'Connect earbuds'}
            onClick={onToggleConnect}
          >
            <Icon name="power" />
          </button>
          <span className="s desktop-only">FW {state.firmware}</span>
        </div>

        <div className={`bwr ${caps.oneButton ? 'one' : ''}`}>
          {caps.oneButton ? (
            <Ring glyph="neck" pct={state.battery.L} label="Neckband" />
          ) : (
            <>
              <Ring glyph="budL" pct={state.battery.L} label="Left earbud" sub={caps.hasWear ? state.wear.L : 'Left'} />
              <Ring glyph="case" pct={state.battery.C} label="Charging case" sub="Case" />
              <Ring glyph="budR" pct={state.battery.R} label="Right earbud" sub={caps.hasWear ? state.wear.R : 'Right'} />
            </>
          )}
        </div>
      </div>

      {nowPlayingNode}

      {caps.hasAnc && (
        <div className="card" style={{ '--i': 1 } as React.CSSProperties}>
          <Segmented
            className="big"
            value={state.anc}
            onChange={(i) => onSetAnc(i)}
            items={[
              { icon: 'off', label: 'Off', hidden: !caps.ancModes[0] },
              { icon: 'anc', label: 'ANC', hidden: !caps.ancModes[1] },
              { icon: 'adaptive', label: 'Adaptive', hidden: !caps.ancModes[2] },
              { icon: 'transp', label: 'Transparent', hidden: !caps.ancModes[3] },
            ]}
          />
          <div className={`lvls-wrap ${showLevels ? 'open' : 'shut'}`}>
            <Segmented
              className="lvls"
              value={state.level >= 0 ? state.level : -1}
              onChange={(i) => onSetLevel(i)}
              items={[
                { icon: 'low', label: 'Mild', hidden: !caps.ancLevels[0] },
                { icon: 'anc', label: 'Moderate', hidden: !caps.ancLevels[1] },
                { icon: 'high', label: 'Deep', hidden: !caps.ancLevels[2] },
                { icon: 'smart', label: 'Smart', hidden: !caps.ancLevels[3] },
              ]}
            />
          </div>
          {caps.isSoundcore && state.anc === 1 && (
            <div className="srow" style={{ borderTop: '1px solid color-mix(in srgb,var(--outline) 60%,transparent)' }}>
              <div className="txt">
                <div className="t">ANC scene</div>
              </div>
              <div className="ctrl" style={{ flex: '0 1 250px' }}>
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
            <div className="srow" style={{ borderTop: '1px solid color-mix(in srgb,var(--outline) 60%,transparent)' }}>
              <div className="txt">
                <div className="t">Transparency mode</div>
              </div>
              <div className="ctrl" style={{ flex: '0 1 210px' }}>
                <Segmented
                  className="txt"
                  value={state.sc.transparencyMode === 'full' ? 0 : 1}
                  onChange={(idx) => onUpdateSc({ transparencyMode: idx === 0 ? 'full' : 'vocal' })}
                  items={[{ label: 'Fully transparent' }, { label: 'Vocal mode' }]}
                />
              </div>
            </div>
          )}
        </div>
      )}

      <div className="cols st" style={{ '--i': 2 } as React.CSSProperties}>
        <div className="col">
          <div className="lbl">Sound</div>
          <div className="group">
            {caps.hasGame && (
              <div className="row">
                <Icon name="bolt" />
                <div className="txt">
                  <div className="t">Low latency</div>
                  <div className="s">Game mode</div>
                </div>
                <Switch checked={state.ll} onChange={() => onToggleSwitch('ll')} label="Low latency" />
              </div>
            )}
            {caps.hasHiRes && (
              <div className="row">
                <Icon name="hires" />
                <div className="txt">
                  <div className="t">Hi-Res audio</div>
                  <div className="s">
                    {caps.bestHiResCodec ? caps.bestHiResCodec : 'SBC / AAC only'}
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
            {caps.hasSpatial && (
              <div className="row">
                <Icon name="spatial" />
                <div className="txt">
                  <div className="t">Spatial audio</div>
                  <div className="s">
                    {caps.spatialModes ? SPATIAL_LABELS[state.spatialType] || 'Fixed' : '3D audio'}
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
                  label="Spatial audio"
                />
              </div>
            )}
            {caps.hasWind && (
              <div className="row">
                <Icon name="transp" />
                <div className="txt">
                  <div className="t">Wind noise reduction</div>
                  <div className="s">Reduces wind roar outdoors</div>
                </div>
                <Switch
                  checked={caps.isSoundcore ? state.sc.windNoise : state.wind}
                  onChange={() =>
                    caps.isSoundcore ? onUpdateSc({ windNoise: !state.sc.windNoise }) : onToggleSwitch('wind')
                  }
                  label="Wind noise reduction"
                />
              </div>
            )}
            {caps.hasGolden && !caps.isSoundcore && (
              <div className="row">
                <Icon name="hearing" />
                <div className="txt">
                  <div className="t">Golden Sound</div>
                  <div className="s">Personalized audio boost</div>
                </div>
                <Switch checked={state.hp} onChange={() => onToggleSwitch('hp')} label="Golden Sound" />
              </div>
            )}
          </div>
        </div>

        <div className="col">
          <div className="lbl">Features</div>
          <div className="group">
            {caps.hasDual && (
              <div className="row">
                <Icon name="devices" />
                <div className="txt">
                  <div className="t">{caps.isTriple ? 'Triple connection' : 'Dual connection'}</div>
                  <div className="s">{state.devices.filter((d) => d.connected).length} connected</div>
                </div>
                <Switch checked={state.dual} onChange={() => onToggleSwitch('dual')} label="Dual connection" />
              </div>
            )}
            {caps.hasWear && (
              <div className="row">
                <Icon name="earbud" />
                <div className="txt">
                  <div className="t">In-ear detection</div>
                  <div className="s">Auto play / pause</div>
                </div>
                <Switch checked={state.wearAuto} onChange={() => onToggleSwitch('wearAuto')} label="In-ear detection" />
              </div>
            )}
            {caps.hasBass && (
              <div className="row">
                <Icon name="volume" />
                <div className="txt">
                  <div className="t">{caps.bassThreeBands ? 'Dynamic sound' : 'BassWave'}</div>
                  <div className="s">
                    {caps.bassThreeBands ? '3-band tuning' : `Level ${state.bassLv >= 0 ? `+${state.bassLv}` : state.bassLv}`}
                  </div>
                </div>
                <Switch checked={state.bass} onChange={() => onToggleSwitch('bass')} label="Bass boost" />
              </div>
            )}
            {caps.hasEq && (
              <button type="button" className="row press" onClick={() => onNavigate('eq')}>
                <Icon name="eq" />
                <div className="txt">
                  <div className="t">Equalizer</div>
                  <div className="s">{currentEqLabel}</div>
                </div>
                <span className="v">{caps.eqFreqs.length}-band</span>
                <Icon name="chev" className="ch" />
              </button>
            )}
            {caps.hasControls && (
              <button type="button" className="row press" onClick={() => onNavigate('gestures')}>
                <Icon name="gesture" />
                <div className="txt">
                  <div className="t">Gestures</div>
                  <div className="s">Tap and hold actions</div>
                </div>
                <Icon name="chev" className="ch" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
