import React from 'react';
import { Icon } from './Icon';
import { Ring } from './Ring';
import { Segmented } from './Segmented';
import { Switch } from './Switch';
import { ModelCapabilities, ModelEntry } from '../lib/models';
import { AppState } from '../lib/types';

interface TrayPanelProps {
  state: AppState;
  model: ModelEntry;
  caps: ModelCapabilities;
  onExpand: () => void;
  onOpenModelPicker: () => void;
  onSetAnc: (mode: number) => void;
  onSetLevel: (lv: number) => void;
  onToggleSwitch: (key: 'll' | 'hq' | 'sp' | 'wind') => void;
  onToggleConnect: () => void;
}

export const TrayPanel: React.FC<TrayPanelProps> = ({
  state,
  model,
  caps,
  onExpand,
  onOpenModelPicker,
  onSetAnc,
  onSetLevel,
  onToggleSwitch,
  onToggleConnect,
}) => {
  const connLabel = state.conn === 'on' ? '' : state.conn === 'connecting' ? 'Connecting...' : 'Disconnected';
  const showLevels = state.anc === 1 && caps.ancLevels.some(Boolean);

  return (
    <div className="tray app pop" role="region" aria-label="QuickBuds tray panel">
      <div className="thead">
        <div className="tnm">
          <button type="button" className="mname press" onClick={onOpenModelPicker} title="Switch model">
            <span>{model.name}</span>
            <Icon name="chev" className="dn" />
          </button>
        </div>
        <button
          type="button"
          className="btn icon press"
          aria-label={state.conn === 'on' ? 'Disconnect' : 'Connect'}
          title={state.conn === 'on' ? 'Disconnect' : 'Connect'}
          onClick={onToggleConnect}
        >
          <Icon name="power" />
        </button>
        <button type="button" className="btn icon press" aria-label="Open full window" title="Open window" onClick={onExpand}>
          <Icon name="expand" />
        </button>
      </div>

      <div className="card budsw tb">
        {connLabel && (
          <div className="s" style={{ textAlign: 'center', marginBottom: 4 }}>
            {connLabel}
          </div>
        )}
        <div className={`bwr ${caps.oneButton ? 'one' : ''}`}>
          {caps.oneButton ? (
            <Ring glyph="neck" pct={state.battery.L} label="Neckband" />
          ) : (
            <>
              <Ring glyph="budL" pct={state.battery.L} label="Left earbud" sub={caps.hasWear ? state.wear.L : undefined} />
              <Ring glyph="case" pct={state.battery.C} label="Charging case" />
              <Ring glyph="budR" pct={state.battery.R} label="Right earbud" sub={caps.hasWear ? state.wear.R : undefined} />
            </>
          )}
        </div>
      </div>

      {caps.hasAnc && (
        <div className="card">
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
        </div>
      )}

      <div className="group">
        {caps.hasGame && (
          <div className="row">
            <Icon name="bolt" />
            <div className="txt">
              <div className="t">Low latency</div>
            </div>
            <Switch checked={state.ll} onChange={() => onToggleSwitch('ll')} label="Low latency" />
          </div>
        )}
        {caps.hasHiRes && (
          <div className="row">
            <Icon name="hires" />
            <div className="txt">
              <div className="t">Hi-Res audio</div>
              {caps.bestHiResCodec && <div className="s">{caps.bestHiResCodec}</div>}
            </div>
            <Switch checked={state.hq} onChange={() => onToggleSwitch('hq')} label="Hi-Res audio" />
          </div>
        )}
        {caps.hasSpatial && (
          <div className="row">
            <Icon name="spatial" />
            <div className="txt">
              <div className="t">Spatial audio</div>
            </div>
            <Switch checked={state.sp} onChange={() => onToggleSwitch('sp')} label="Spatial audio" />
          </div>
        )}
        {caps.hasWind && (
          <div className="row">
            <Icon name="transp" />
            <div className="txt">
              <div className="t">Wind noise reduction</div>
            </div>
            <Switch checked={state.wind} onChange={() => onToggleSwitch('wind')} label="Wind noise reduction" />
          </div>
        )}
      </div>
    </div>
  );
};
