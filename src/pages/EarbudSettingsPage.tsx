import React, { useState } from 'react';
import { Icon } from '../components/Icon';
import { Switch } from '../components/Switch';
import { ModelCapabilities, ModelEntry } from '../lib/models';
import { SC_COLORS } from '../lib/strings';
import { AppState } from '../lib/types';

interface EarbudSettingsPageProps {
  state: AppState;
  model: ModelEntry;
  caps: ModelCapabilities;
  onOpenModelPicker: () => void;
  onOpenFind: () => void;
  onOpenFit: () => void;
  onOpenPnc: () => void;
  onOpenScCycle: () => void;
  onOpenFirmware: () => void;
  onUpdate: (patch: Partial<AppState>, logMsg?: string, hex?: string) => void;
  onUpdateSc: (patch: Partial<AppState['sc']>, logMsg?: string, hex?: string) => void;
  onToggleDeviceConn: (id: string) => void;
  onForgetDevice: (id: string) => void;
  onAddDevice: (name: string) => void;
}

export const EarbudSettingsPage: React.FC<EarbudSettingsPageProps> = ({
  state,
  model,
  caps,
  onOpenModelPicker,
  onOpenFind,
  onOpenFit,
  onOpenPnc,
  onOpenScCycle,
  onOpenFirmware,
  onUpdate,
  onUpdateSc,
  onToggleDeviceConn,
  onForgetDevice,
  onAddDevice,
}) => {
  const [newDev, setNewDev] = useState('');

  const add = () => {
    const clean = newDev.trim();
    if (!clean) return;
    onAddDevice(clean);
    setNewDev('');
  };

  if (caps.isSoundcore) {
    const sc = state.sc;
    const sw = sc.switches;
    const cycleCount = [sc.cycle.anc, sc.cycle.transparency, sc.cycle.normal].filter(Boolean).length;
    const setSw = (k: keyof typeof sw, label: string) =>
      onUpdateSc({ switches: { ...sw, [k]: !sw[k] } }, `Soundcore ${label}: ${!sw[k] ? 'on' : 'off'}`);

    return (
      <div className="page enter" data-page="earbud">
        <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
          <div className="grow">
            <h2>Earbud settings</h2>
            <div className="sub">{model.name} · Soundcore</div>
          </div>
          <button type="button" className="btn press" onClick={onOpenModelPicker}>
            Switch model
          </button>
        </div>

        <div className="tiles" style={{ '--i': 1 } as React.CSSProperties}>
          <button type="button" className="card tile press" onClick={onOpenFind}>
            <Icon name="find" />
            <div className="txt">
              <div className="t">Find my earbuds</div>
              <div className="s">2400 Hz stepped alert tone</div>
            </div>
            <Icon name="chev" className="ch" />
          </button>
          <button type="button" className="card tile press" onClick={onOpenScCycle}>
            <Icon name="anc" />
            <div className="txt">
              <div className="t">Noise cycle rule</div>
              <div className="s">{cycleCount} modes enabled</div>
            </div>
            <Icon name="chev" className="ch" />
          </button>
        </div>

        <div className="lbl" style={{ '--i': 2 } as React.CSSProperties}>Ambient sound</div>
        <div className="group" style={{ '--i': 2 } as React.CSSProperties}>
          <div className="row">
            <Icon name="transp" />
            <div className="txt">
              <div className="t">Wind noise reduction</div>
              <div className="s">Suppress wind gusts automatically</div>
            </div>
            <Switch checked={sc.windNoise} onChange={() => onUpdateSc({ windNoise: !sc.windNoise })} label="Wind noise reduction" />
          </div>
          <div className="row">
            <Icon name="adaptive" />
            <div className="txt">
              <div className="t">Environment detection</div>
              <div className="s">Adapt noise cancellation to surroundings</div>
            </div>
            <Switch
              checked={sc.environmentDetection}
              onChange={() => onUpdateSc({ environmentDetection: !sc.environmentDetection })}
              label="Environment detection"
            />
          </div>
          <div className="row">
            <Icon name="smart" />
            <div className="txt">
              <div className="t">Real-time adaptive ANC</div>
              <div className="s">Continuously track ear canal leakage</div>
            </div>
            <Switch
              checked={sc.realTimeAdaptive}
              onChange={() => onUpdateSc({ realTimeAdaptive: !sc.realTimeAdaptive })}
              label="Real-time adaptive ANC"
            />
          </div>
        </div>

        <div className="lbl" style={{ '--i': 3 } as React.CSSProperties}>Tones and alerts</div>
        <div className="group" style={{ '--i': 3 } as React.CSSProperties}>
          <div className="row">
            <div className="txt"><div className="t">Touch tone</div></div>
            <Switch checked={sw.touchTone} onChange={() => setSw('touchTone', 'touch tone')} label="Touch tone" />
          </div>
          <div className="row">
            <div className="txt"><div className="t">Wearing tone</div></div>
            <Switch checked={sw.wearingTone} onChange={() => setSw('wearingTone', 'wearing tone')} label="Wearing tone" />
          </div>
          <div className="row">
            <div className="txt"><div className="t">Low battery prompt</div></div>
            <Switch checked={sw.lowBattery} onChange={() => setSw('lowBattery', 'low battery prompt')} label="Low battery prompt" />
          </div>
          <div className="row">
            <div className="txt"><div className="t">Voice prompt</div></div>
            <Switch checked={sw.voicePrompt} onChange={() => setSw('voicePrompt', 'voice prompt')} label="Voice prompt" />
          </div>
          <div className="row">
            <div className="txt"><div className="t">Touch lock</div></div>
            <Switch checked={sw.touchLock} onChange={() => setSw('touchLock', 'touch lock')} label="Touch lock" />
          </div>
          <div className="row">
            <div className="txt"><div className="t">Side tone (calls)</div></div>
            <Switch checked={sw.sideTone} onChange={() => setSw('sideTone', 'side tone')} label="Side tone" />
          </div>
        </div>

        <div className="lbl" style={{ '--i': 4 } as React.CSSProperties}>Power and safety</div>
        <div className="group" style={{ '--i': 4 } as React.CSSProperties}>
          <div className="row">
            <div className="txt">
              <div className="t">Auto power off</div>
              <div className="s">After {sc.autoOff.minutes[sc.autoOff.index]} minutes idle</div>
            </div>
            <select
              className="sel"
              style={{ width: 130 }}
              value={sc.autoOff.index}
              onChange={(e) => onUpdateSc({ autoOff: { ...sc.autoOff, index: Number(e.target.value) } })}
              aria-label="Auto power off timer"
            >
              {sc.autoOff.minutes.map((m, idx) => (
                <option key={m} value={idx}>{m} min</option>
              ))}
            </select>
            <Switch
              checked={sc.autoOff.on}
              onChange={() => onUpdateSc({ autoOff: { ...sc.autoOff, on: !sc.autoOff.on } })}
              label="Auto power off"
            />
          </div>
          <div className="row">
            <div className="txt">
              <div className="t">Safe volume limit</div>
              <div className="s">{sc.volumeLimit.db} dB cap</div>
            </div>
            <input
              type="range"
              className="range short"
              min={70}
              max={100}
              step={1}
              disabled={!sc.volumeLimit.on}
              value={sc.volumeLimit.db}
              style={{ '--p': `${((sc.volumeLimit.db - 70) / 30) * 100}%` } as React.CSSProperties}
              onChange={(e) => onUpdateSc({ volumeLimit: { ...sc.volumeLimit, db: Number(e.target.value) } })}
              aria-label="Volume limit dB"
            />
            <Switch
              checked={sc.volumeLimit.on}
              onChange={() => onUpdateSc({ volumeLimit: { ...sc.volumeLimit, on: !sc.volumeLimit.on } })}
              label="Safe volume limit"
            />
          </div>
          <div className="row">
            <div className="txt">
              <div className="t">Sleep timer</div>
              <div className="s">{sc.timer.minutes} min</div>
            </div>
            <input
              type="range"
              className="range short"
              min={15}
              max={120}
              step={15}
              disabled={!sc.timer.on}
              value={sc.timer.minutes}
              style={{ '--p': `${((sc.timer.minutes - 15) / 105) * 100}%` } as React.CSSProperties}
              onChange={(e) => onUpdateSc({ timer: { ...sc.timer, minutes: Number(e.target.value) } })}
              aria-label="Sleep timer"
            />
            <Switch
              checked={sc.timer.on}
              onChange={() => onUpdateSc({ timer: { ...sc.timer, on: !sc.timer.on } })}
              label="Sleep timer"
            />
          </div>
        </div>

        <div className="lbl" style={{ '--i': 5 } as React.CSSProperties}>Case lights</div>
        <div className="group" style={{ '--i': 5 } as React.CSSProperties}>
          <div className="row">
            <div className="txt"><div className="t">LED lights</div></div>
            <div className="chips">
              {SC_COLORS.slice(0, 6).map((c) => {
                const active = sc.lights.color[0] === c.rgb[0] && sc.lights.color[1] === c.rgb[1] && sc.lights.color[2] === c.rgb[2];
                return (
                  <button
                    key={c.name}
                    type="button"
                    className="cs press"
                    aria-label={c.name}
                    aria-pressed={active}
                    style={{ background: `rgb(${c.rgb.join(',')})` }}
                    onClick={() => onUpdateSc({ lights: { ...sc.lights, color: c.rgb } })}
                  />
                );
              })}
            </div>
            <Switch
              checked={sc.lights.on}
              onChange={() => onUpdateSc({ lights: { ...sc.lights, on: !sc.lights.on } })}
              label="Case lights"
            />
          </div>
        </div>

        <div className="group" style={{ '--i': 6 } as React.CSSProperties}>
          <button type="button" className="row press" onClick={onOpenFirmware}>
            <Icon name="info" />
            <div className="txt">
              <div className="t">Firmware & serial</div>
              <div className="s">FW {state.firmware} · {sc.serial}</div>
            </div>
            <Icon name="chev" className="ch" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page enter" data-page="earbud">
      <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
        <div className="grow">
          <h2>Earbud settings</h2>
          <div className="sub">{model.name}</div>
        </div>
        <button type="button" className="btn press" onClick={onOpenModelPicker}>
          Change model
        </button>
      </div>

      {(caps.hasFind || caps.hasFit) && (
        <div className="tiles" style={{ '--i': 1 } as React.CSSProperties}>
          {caps.hasFind && (
            <button type="button" className="card tile press" onClick={onOpenFind}>
              <Icon name="find" />
              <div className="txt">
                <div className="t">Find my earbuds</div>
                <div className="s">Play an alert tone</div>
              </div>
              <Icon name="chev" className="ch" />
            </button>
          )}
          {caps.hasFit && (
            <button type="button" className="card tile press" onClick={onOpenFit}>
              <Icon name="earbud" />
              <div className="txt">
                <div className="t">Earbud fit test</div>
                <div className="s">Check ear tip seal</div>
              </div>
              <Icon name="chev" className="ch" />
            </button>
          )}
        </div>
      )}

      <div className="group" style={{ '--i': 2 } as React.CSSProperties}>
        {caps.hasWear && (
          <div className="row">
            <Icon name="earbud" />
            <div className="txt">
              <div className="t">Auto play / pause</div>
              <div className="s">Pause when you remove an earbud</div>
            </div>
            <Switch
              checked={state.wearAuto}
              onChange={() => onUpdate({ wearAuto: !state.wearAuto }, `Auto play/pause: ${!state.wearAuto ? 'on' : 'off'}`)}
              label="Auto play/pause"
            />
          </div>
        )}

        <div className="row">
          <Icon name="volume" />
          <div className="txt">
            <div className="t">Alert volume</div>
            <div className="s">Level {state.alertVol} / 10</div>
          </div>
          <input
            type="range"
            className="range short"
            min={0}
            max={10}
            step={1}
            value={state.alertVol}
            style={{ '--p': `${(state.alertVol / 10) * 100}%` } as React.CSSProperties}
            onChange={(e) => onUpdate({ alertVol: Number(e.target.value) }, `Alert volume: ${e.target.value}`)}
            aria-label="Alert volume"
          />
        </div>

        {caps.hasTapLevel && (
          <div className="row">
            <Icon name="tap1" />
            <div className="txt">
              <div className="t">Tap sensitivity</div>
              <div className="s wrapok">
                Level {state.tapLevel} / 5
                {state.tapLevel < 3 ? ' · low sensitivity may miss soft taps' : ''}
              </div>
            </div>
            <input
              type="range"
              className="range short"
              min={1}
              max={5}
              step={1}
              value={state.tapLevel}
              style={{ '--p': `${((state.tapLevel - 1) / 4) * 100}%` } as React.CSSProperties}
              onChange={(e) => onUpdate({ tapLevel: Number(e.target.value) }, `Tap sensitivity: ${e.target.value}`)}
              aria-label="Tap sensitivity"
            />
          </div>
        )}

        {caps.hasPersonalAnc && (
          <button type="button" className="row press" onClick={onOpenPnc}>
            <Icon name="anc" />
            <div className="txt">
              <div className="t">Personalized noise cancellation</div>
              <div className="s">{state.pncOn ? 'Calibrated and enabled' : 'Not calibrated yet'}</div>
            </div>
            <Icon name="chev" className="ch" />
          </button>
        )}

        {caps.hasAutoVolume && (
          <div className="row">
            <div className="txt">
              <div className="t">Auto volume</div>
              <div className="s">Adjust volume with ambient noise</div>
            </div>
            <Switch checked={state.autoVolume} onChange={() => onUpdate({ autoVolume: !state.autoVolume })} label="Auto volume" />
          </div>
        )}

        {caps.hasVoiceBoost && (
          <div className="row">
            <div className="txt">
              <div className="t">Voice boost</div>
              <div className="s">Emphasize voices in transparency</div>
            </div>
            <Switch checked={state.voiceBoost} onChange={() => onUpdate({ voiceBoost: !state.voiceBoost })} label="Voice boost" />
          </div>
        )}

        {caps.hasVolumeEnhancer && (
          <div className="row">
            <div className="txt">
              <div className="t">Volume enhancer</div>
              <div className="s">Raise maximum output level</div>
            </div>
            <Switch checked={state.volumeEnhancer} onChange={() => onUpdate({ volumeEnhancer: !state.volumeEnhancer })} label="Volume enhancer" />
          </div>
        )}

        {caps.hasGameSoundFx && (
          <div className="row">
            <div className="txt">
              <div className="t">Game sound effects</div>
              <div className="s">Boost footsteps and directional cues</div>
            </div>
            <Switch checked={state.gameSoundFx} onChange={() => onUpdate({ gameSoundFx: !state.gameSoundFx })} label="Game sound effects" />
          </div>
        )}

        {caps.hasFindPhone && (
          <div className="row">
            <div className="txt">
              <div className="t">Find phone by tapping earbuds</div>
            </div>
            <Switch checked={state.findPhone} onChange={() => onUpdate({ findPhone: !state.findPhone })} label="Find phone" />
          </div>
        )}

        {caps.hasLostReminder && (
          <div className="row">
            <div className="txt">
              <div className="t">Lost earbud reminder</div>
            </div>
            <Switch checked={state.lostReminder} onChange={() => onUpdate({ lostReminder: !state.lostReminder })} label="Lost reminder" />
          </div>
        )}

        {caps.hasAutoAnswer && (
          <div className="row">
            <div className="txt">
              <div className="t">Auto answer incoming calls</div>
            </div>
            <Switch checked={state.autoAnswer} onChange={() => onUpdate({ autoAnswer: !state.autoAnswer })} label="Auto answer" />
          </div>
        )}
      </div>

      {caps.hasDual && (
        <div className={`card dualw ${state.dual ? '' : 'off'}`} style={{ '--i': 3 } as React.CSSProperties}>
          <div className="row">
            <Icon name="devices" />
            <div className="txt">
              <div className="t">{caps.isTriple ? 'Triple connection' : 'Dual connection'}</div>
              <div className="s">Manage paired devices</div>
            </div>
            <Switch
              checked={state.dual}
              onChange={() => onUpdate({ dual: !state.dual }, `Dual connection: ${!state.dual ? 'on' : 'off'}`)}
              label="Dual connection"
            />
          </div>

          <div className="devs">
            {state.devices.length === 0 ? (
              <div className="devempty">
                <Icon name="devices" />
                <div className="s">No paired devices</div>
              </div>
            ) : (
              state.devices.map((d) => (
                <div key={d.id} className="dev">
                  <span className="dd" style={{ opacity: d.connected ? 1 : 0.25 }} />
                  <div className="txt">
                    <div className="t">{d.name}</div>
                    <div className="s mono">{d.mac}</div>
                  </div>
                  <button
                    type="button"
                    className={`btn press ${d.connected ? 'pri' : ''}`}
                    onClick={() => onToggleDeviceConn(d.id)}
                  >
                    {d.connected ? 'Connected' : 'Connect'}
                  </button>
                  <button
                    type="button"
                    className="btn icon devx press"
                    aria-label={`Forget ${d.name}`}
                    onClick={() => onForgetDevice(d.id)}
                  >
                    <Icon name="x" />
                  </button>
                </div>
              ))
            )}
            <div className="dev add" style={{ gap: 8 }}>
              <input
                type="text"
                className="field"
                style={{ height: 30, fontSize: 12 }}
                placeholder="Add paired device..."
                value={newDev}
                onChange={(e) => setNewDev(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') add();
                }}
              />
              <button type="button" className="btn press" onClick={add}>
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="group" style={{ '--i': 4 } as React.CSSProperties}>
        <button type="button" className="row press" onClick={onOpenFirmware}>
          <Icon name="info" />
          <div className="txt">
            <div className="t">Firmware & device info</div>
            <div className="s">Version {state.firmware} · {model.id}</div>
          </div>
          <Icon name="chev" className="ch" />
        </button>
      </div>
    </div>
  );
};
