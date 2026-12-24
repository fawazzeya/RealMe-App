import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from './Modal';
import { Icon } from './Icon';
import {
  DEFAULT_MODEL_ID,
  getModelSections,
  ModelCapabilities,
  ModelEntry,
  SOUNDCORE_MODELS,
} from '../lib/models';
import { findAudio, playPreviewTone } from '../lib/audio';
import {
  computeRadarFromStops,
  formatAxisHz,
  GOLDEN_AXES,
  GOLDEN_LOUD_STOP,
  GOLDEN_START_STOP,
  GOLDEN_STOPS,
} from '../lib/goldenSound';
import { getKnownIssues } from '../lib/knownIssues';
import { DetectedBluetoothDevice, matchModelByBluetoothName, openSystemBluetoothSettings, scanPairedEarphones } from '../lib/earbudScanner';
import { AppStyle } from '../lib/types';

/* ============ Model Picker Dialog ============ */
interface ModelPickerDialogProps {
  open: boolean;
  styleMode: AppStyle;
  currentModelId: string;
  onClose: () => void;
  onSelect: (modelId: string) => void;
}

export const ModelPickerDialog: React.FC<ModelPickerDialogProps> = ({
  open,
  styleMode,
  currentModelId,
  onClose,
  onSelect,
}) => {
  const sections = useMemo(() => getModelSections(), []);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const allGroups = useMemo(
    () => [...sections, { brand: 'Soundcore' as const, rows: SOUNDCORE_MODELS }],
    [sections]
  );

  const q = query.trim().toLowerCase();

  return (
    <Modal open={open} onClose={onClose} title="Choose earbud model" size="pk" styleMode={styleMode}>
      <input
        type="text"
        className="field"
        placeholder="Search models..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search models"
      />
      <div className="group opts scroll">
        {!q && (
          <button
            type="button"
            className="row press"
            aria-pressed={currentModelId === 'auto'}
            onClick={() => {
              onSelect('auto');
              onClose();
            }}
          >
            <div className="txt">
              <div className="t">Automatic</div>
              <div className="s">OnePlus Buds 4 (default)</div>
            </div>
            {(currentModelId === 'auto' || currentModelId === DEFAULT_MODEL_ID) && <Icon name="check" />}
          </button>
        )}

        {allGroups.map((sec) => {
          const rows = q ? sec.rows.filter((r) => r.name.toLowerCase().includes(q)) : sec.rows;
          if (rows.length === 0) return null;
          const isOpen = !!q || !!expanded[sec.brand] || rows.some((r) => r.id === currentModelId);
          return (
            <div key={sec.brand} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <button
                type="button"
                className="row pkbrand press"
                aria-expanded={isOpen}
                onClick={() => setExpanded((p) => ({ ...p, [sec.brand]: !p[sec.brand] }))}
              >
                <div className="txt">
                  <div className="t">{sec.brand}</div>
                  <div className="s">{rows.length} models</div>
                </div>
                <Icon name="chev" className="ch" />
              </button>
              <div className={`pkbody ${isOpen ? 'open' : ''}`}>
                <div>
                  {rows.map((m) => {
                    const active = currentModelId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        className="row press"
                        aria-pressed={active}
                        onClick={() => {
                          onSelect(m.id);
                          onClose();
                        }}
                      >
                        <div className="txt">
                          <div className="t">{m.name}</div>
                        </div>
                        {active && <Icon name="check" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="acts">
        <button type="button" className="btn press" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
};

/* ============ Single Pick Dialog ============ */
export interface PickOption<T = string> {
  value: T;
  label: string;
  sub?: string;
}

interface PickDialogProps<T extends string | number> {
  open: boolean;
  styleMode: AppStyle;
  title: string;
  options: PickOption<T>[];
  value: T;
  layout?: 'list' | 'grid' | 'g4';
  scroll?: boolean;
  onClose: () => void;
  onSelect: (value: T) => void;
}

export function PickDialog<T extends string | number>({
  open,
  styleMode,
  title,
  options,
  value,
  layout = 'list',
  scroll = true,
  onClose,
  onSelect,
}: PickDialogProps<T>) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="pk" styleMode={styleMode}>
      <div className={`group opts ${scroll ? 'scroll' : ''} ${layout === 'grid' ? 'grid' : layout === 'g4' ? 'g4' : ''}`}>
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              className="row press"
              aria-pressed={active}
              onClick={() => {
                onSelect(opt.value);
                onClose();
              }}
            >
              <div className="txt">
                <div className="t">{opt.label}</div>
                {opt.sub && <div className="s">{opt.sub}</div>}
              </div>
              {active && <Icon name="check" />}
            </button>
          );
        })}
      </div>
      <div className="acts">
        <button type="button" className="btn press" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Modal>
  );
}

/* ============ Multi Pick Dialog ============ */
interface MultiPickDialogProps {
  open: boolean;
  styleMode: AppStyle;
  title: string;
  subtitle?: string;
  options: PickOption<string>[];
  selected: string[];
  minSelected?: number;
  onClose: () => void;
  onSave: (values: string[]) => void;
}

export const MultiPickDialog: React.FC<MultiPickDialogProps> = ({
  open,
  styleMode,
  title,
  subtitle,
  options,
  selected,
  minSelected = 1,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<string[]>(selected);

  useEffect(() => {
    if (open) setDraft(selected);
  }, [open, selected]);

  const toggle = (val: string) => {
    setDraft((prev) => {
      if (prev.includes(val)) {
        if (prev.length <= minSelected) return prev;
        return prev.filter((x) => x !== val);
      }
      return [...prev, val];
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={title} size="pk" styleMode={styleMode}>
      {subtitle && (
        <div className="s" style={{ textAlign: 'center', marginTop: -4 }}>
          {subtitle}
        </div>
      )}
      <div className="group opts">
        {options.map((opt) => {
          const on = draft.includes(opt.value);
          return (
            <button key={opt.value} type="button" className="row press" aria-pressed={on} onClick={() => toggle(opt.value)}>
              <div className="txt">
                <div className="t">{opt.label}</div>
                {opt.sub && <div className="s">{opt.sub}</div>}
              </div>
              {on && <Icon name="check" />}
            </button>
          );
        })}
      </div>
      <div className="acts two">
        <button type="button" className="btn press" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn pri press"
          disabled={draft.length < minSelected}
          onClick={() => {
            onSave(draft);
            onClose();
          }}
        >
          Done
        </button>
      </div>
    </Modal>
  );
};

/* ============ Confirm / Info Dialog ============ */
interface ConfirmDialogProps {
  open: boolean;
  styleMode: AppStyle;
  title: string;
  body: string;
  confirmLabel?: string;
  cancelLabel?: string;
  infoOnly?: boolean;
  onClose: () => void;
  onConfirm?: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  styleMode,
  title,
  body,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  infoOnly = false,
  onClose,
  onConfirm,
}) => (
  <Modal open={open} onClose={onClose} title={title} size="pk" styleMode={styleMode}>
    <div className="prose" style={{ textAlign: 'center', whiteSpace: 'pre-line' }}>
      {body}
    </div>
    <div className={`acts ${infoOnly ? '' : 'two'}`}>
      {infoOnly ? (
        <button type="button" className="btn pri press" onClick={onClose}>
          OK
        </button>
      ) : (
        <>
          <button type="button" className="btn press" onClick={onClose}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className="btn pri press"
            onClick={() => {
              onConfirm?.();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </>
      )}
    </div>
  </Modal>
);

/* ============ Find My Earbuds Dialog ============ */
interface FindBudsDialogProps {
  open: boolean;
  styleMode: AppStyle;
  isSoundcore: boolean;
  wornL: boolean;
  wornR: boolean;
  onClose: () => void;
  onLog: (msg: string, hex?: string) => void;
}

export const FindBudsDialog: React.FC<FindBudsDialogProps> = ({
  open,
  styleMode,
  isSoundcore,
  wornL,
  wornR,
  onClose,
  onLog,
}) => {
  const [playing, setPlaying] = useState<number | null>(null); // null, 0 L, 1 R, 2 Both
  const [warned, setWarned] = useState(false);

  useEffect(() => {
    if (!open) {
      findAudio.stop();
      setPlaying(null);
      setWarned(false);
    }
    return () => {
      findAudio.stop();
    };
  }, [open]);

  const startSide = (side: 0 | 1 | 2) => {
    if (playing === side) {
      findAudio.stop();
      setPlaying(null);
      onLog('Find my earbuds: stopped', isSoundcore ? '08 EE 00 00 00 01 0E 00' : 'AA 07 00 00 02 22 00 00');
      return;
    }
    findAudio.play(side);
    setPlaying(side);
    const label = side === 0 ? 'Left' : side === 1 ? 'Right' : 'Both';
    onLog(`Find my earbuds: playing ${label} (2400 Hz stepped tone)`, isSoundcore ? `08 EE 00 00 00 01 0E 01 0${side}` : `AA 08 00 00 02 22 00 01 0${side}`);
  };

  const anyWorn = !isSoundcore && (wornL || wornR);

  return (
    <Modal open={open} onClose={onClose} title="Find my earbuds" size="md" styleMode={styleMode}>
      {anyWorn && !warned ? (
        <>
          <div className="prose" style={{ textAlign: 'center' }}>
            One or both earbuds are currently in your ears. Remove them before playing the loud alert tone.
          </div>
          <div className="acts two">
            <button type="button" className="btn press" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn pri press" onClick={() => setWarned(true)}>
              Play anyway
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="s" style={{ textAlign: 'center' }}>
            {isSoundcore
              ? 'Plays a 2400 Hz stepped-volume beep through your browser speakers to preview Find my earbuds.'
              : 'Plays a locating chime on the selected earbud (previewed via Web Audio in browser mode).'}
          </div>
          <div className="fitbuds" style={{ padding: '12px 0' }}>
            <div className={`fb ${playing === 0 || playing === 2 ? 'wave' : ''}`}>
              <Icon name="budL" />
              <button type="button" className={`btn press ${playing === 0 ? 'pri' : ''}`} onClick={() => startSide(0)}>
                {playing === 0 ? 'Stop left' : 'Ring left'}
              </button>
            </div>
            <div className={`fb ${playing === 1 || playing === 2 ? 'wave' : ''}`}>
              <Icon name="budR" />
              <button type="button" className={`btn press ${playing === 1 ? 'pri' : ''}`} onClick={() => startSide(1)}>
                {playing === 1 ? 'Stop right' : 'Ring right'}
              </button>
            </div>
          </div>
          <div className="acts two">
            <button type="button" className={`btn press ${playing === 2 ? 'pri' : ''}`} onClick={() => startSide(2)}>
              {playing === 2 ? 'Stop both' : 'Ring both'}
            </button>
            <button
              type="button"
              className="btn press"
              onClick={() => {
                findAudio.stop();
                setPlaying(null);
                onClose();
              }}
            >
              Done
            </button>
          </div>
        </>
      )}
    </Modal>
  );
};

/* ============ Fit Test Dialog ============ */
interface FitTestDialogProps {
  open: boolean;
  styleMode: AppStyle;
  wornL: boolean;
  wornR: boolean;
  onClose: () => void;
  onLog: (msg: string, hex?: string) => void;
}

export const FitTestDialog: React.FC<FitTestDialogProps> = ({ open, styleMode, wornL, wornR, onClose, onLog }) => {
  const [phase, setPhase] = useState<'ready' | 'running' | 'done'>('ready');
  const [res, setRes] = useState<{ L: string; R: string }>({ L: 'Good', R: 'Good' });

  useEffect(() => {
    if (!open) setPhase('ready');
  }, [open]);

  const runTest = () => {
    if (!wornL || !wornR) return;
    setPhase('running');
    onLog('Fit test started (0x0121)', 'AA 07 00 00 01 21 00 01');
    window.setTimeout(() => {
      const next = {
        L: Math.random() > 0.2 ? 'Good' : 'Average',
        R: Math.random() > 0.2 ? 'Good' : 'Average',
      };
      setRes(next);
      setPhase('done');
      onLog(`Fit test result: L=${next.L}, R=${next.R}`, 'AA 09 00 00 81 21 00 02 01 01');
    }, 1800);
  };

  return (
    <Modal open={open} onClose={onClose} title="Earbud fit test" size="md" styleMode={styleMode}>
      <div className="s" style={{ textAlign: 'center' }}>
        {!wornL || !wornR
          ? 'Place both earbuds securely in your ears before running the seal check.'
          : phase === 'ready'
            ? 'Checks ear tip seal using a short tone sweep to optimize bass and noise cancellation.'
            : phase === 'running'
              ? 'Checking seal in both ears...'
              : 'Seal check complete.'}
      </div>

      <div className="fitbuds" style={{ padding: '14px 0' }}>
        <div className={`fb ${phase === 'running' ? 'wave' : ''}`}>
          <Icon name="budL" />
          <span>Left</span>
          {phase === 'done' && <b>{res.L}</b>}
        </div>
        <div className={`fb ${phase === 'running' ? 'wave' : ''}`}>
          <Icon name="budR" />
          <span>Right</span>
          {phase === 'done' && <b>{res.R}</b>}
        </div>
      </div>

      <div className="acts two">
        <button type="button" className="btn press" onClick={onClose}>
          Close
        </button>
        <button type="button" className="btn pri press" disabled={!wornL || !wornR || phase === 'running'} onClick={runTest}>
          {phase === 'running' ? 'Testing...' : phase === 'done' ? 'Check again' : 'Start test'}
        </button>
      </div>
    </Modal>
  );
};

/* ============ Hearing Test Dialog (Golden Sound 25-stop) ============ */
interface HearingTestDialogProps {
  open: boolean;
  styleMode: AppStyle;
  onClose: () => void;
  onSaveProfile: (name: string, left: number[], right: number[]) => void;
}

export const HearingTestDialog: React.FC<HearingTestDialogProps> = ({
  open,
  styleMode,
  onClose,
  onSaveProfile,
}) => {
  const [step, setStep] = useState(0); // 0 intro, 1..12 tones (0..5 L, 6..11 R), 13 name
  const [stopVal, setStopVal] = useState(GOLDEN_START_STOP);
  const [stopsL, setStopsL] = useState<number[]>(() => GOLDEN_AXES.map(() => GOLDEN_START_STOP));
  const [stopsR, setStopsR] = useState<number[]>(() => GOLDEN_AXES.map(() => GOLDEN_START_STOP));
  const [profileName, setProfileName] = useState('');

  useEffect(() => {
    if (open) {
      setStep(0);
      setStopVal(GOLDEN_START_STOP);
      setStopsL(GOLDEN_AXES.map(() => GOLDEN_START_STOP));
      setStopsR(GOLDEN_AXES.map(() => GOLDEN_START_STOP));
      setProfileName(`Scan ${new Date().toLocaleDateString()}`);
    }
  }, [open]);

  const toneIdx = step - 1;
  const side: 'L' | 'R' = toneIdx < 6 ? 'L' : 'R';
  const axisIdx = toneIdx % 6;
  const freq = GOLDEN_AXES[axisIdx] ?? 1000;

  const nextTone = () => {
    if (side === 'L') {
      const next = [...stopsL];
      next[axisIdx] = stopVal;
      setStopsL(next);
    } else {
      const next = [...stopsR];
      next[axisIdx] = stopVal;
      setStopsR(next);
    }
    setStopVal(GOLDEN_START_STOP);
    setStep((s) => s + 1);
  };

  return (
    <Modal open={open} onClose={onClose} title="Hearing test" size="md" styleMode={styleMode}>
      {step === 0 && (
        <>
          <div className="prose" style={{ textAlign: 'center' }}>
            We will step through 6 frequencies for your left ear and 6 for your right ear. Slide the bar until you can just barely hear each tone.
          </div>
          <div className="acts two">
            <button type="button" className="btn press" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn pri press" onClick={() => setStep(1)}>
              Begin test
            </button>
          </div>
        </>
      )}

      {step >= 1 && step <= 12 && (
        <>
          <div className="s" style={{ textAlign: 'center' }}>
            {side === 'L' ? 'Left ear' : 'Right ear'} · Tone {axisIdx + 1} of 6 · {formatAxisHz(freq)}
          </div>
          <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="t">Volume stop {stopVal + 1} / {GOLDEN_STOPS.length}</span>
              <span className="mono">{GOLDEN_STOPS[stopVal]} dB</span>
            </div>
            <input
              type="range"
              className="range"
              min={0}
              max={GOLDEN_STOPS.length - 1}
              step={1}
              value={stopVal}
              style={{ '--p': `${(stopVal / (GOLDEN_STOPS.length - 1)) * 100}%` } as React.CSSProperties}
              onChange={(e) => setStopVal(Number(e.target.value))}
              aria-label="Tone level"
            />
            {stopVal >= GOLDEN_LOUD_STOP && (
              <div className="s" style={{ color: '#f59e0b' }}>
                High volume level — lower slightly if uncomfortable.
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button type="button" className="btn press" onClick={() => playPreviewTone(freq, stopVal, side)}>
                <Icon name="volume" />
                <span>Play tone</span>
              </button>
            </div>
          </div>
          <div className="acts two">
            <button type="button" className="btn press" onClick={() => setStep((s) => Math.max(0, s - 1))}>
              Back
            </button>
            <button type="button" className="btn pri press" onClick={nextTone}>
              {step === 12 ? 'Finish tones' : 'Next'}
            </button>
          </div>
        </>
      )}

      {step === 13 && (
        <>
          <div className="s" style={{ textAlign: 'center' }}>
            Name this hearing profile to save it to your library.
          </div>
          <input
            type="text"
            className="field"
            maxLength={24}
            value={profileName}
            onChange={(e) => setProfileName(e.target.value)}
            placeholder="Profile name"
            aria-label="Profile name"
          />
          <div className="acts two">
            <button type="button" className="btn press" onClick={onClose}>
              Discard
            </button>
            <button
              type="button"
              className="btn pri press"
              onClick={() => {
                const name = profileName.trim() || 'New scan';
                onSaveProfile(name, computeRadarFromStops(stopsL), computeRadarFromStops(stopsR));
                onClose();
              }}
            >
              Save profile
            </button>
          </div>
        </>
      )}
    </Modal>
  );
};

/* ============ Personalized ANC Dialog ============ */
interface PersonalizedAncDialogProps {
  open: boolean;
  styleMode: AppStyle;
  pncOn: boolean;
  onClose: () => void;
  onComplete: () => void;
}

export const PersonalizedAncDialog: React.FC<PersonalizedAncDialogProps> = ({
  open,
  styleMode,
  pncOn,
  onClose,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'intro' | 'testing' | 'done'>('intro');

  useEffect(() => {
    if (open) setPhase('intro');
  }, [open]);

  const start = () => {
    setPhase('testing');
    window.setTimeout(() => {
      setPhase('done');
      onComplete();
    }, 2000);
  };

  return (
    <Modal open={open} onClose={onClose} title="Personalized noise cancellation" size="md" styleMode={styleMode}>
      {phase === 'intro' && (
        <>
          <div className="prose" style={{ textAlign: 'center' }}>
            {pncOn
              ? 'Your earbuds already have a personalized ear canal calibration stored. Run a new scan anytime to update it.'
              : 'QuickBuds will measure your ear canal acoustics and tailor noise cancellation for a deeper seal.'}
          </div>
          <div className="acts two">
            <button type="button" className="btn press" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn pri press" onClick={start}>
              {pncOn ? 'Calibrate again' : 'Start scan'}
            </button>
          </div>
        </>
      )}
      {phase === 'testing' && (
        <div className="fitbuds" style={{ padding: '20px 0' }}>
          <div className="fb wave">
            <Icon name="budL" />
            <span>Scanning...</span>
          </div>
          <div className="fb wave">
            <Icon name="budR" />
            <span>Scanning...</span>
          </div>
        </div>
      )}
      {phase === 'done' && (
        <>
          <div className="prose" style={{ textAlign: 'center' }}>
            Personalized noise cancellation is now calibrated and enabled.
          </div>
          <div className="acts">
            <button type="button" className="btn pri press" onClick={onClose}>
              Done
            </button>
          </div>
        </>
      )}
    </Modal>
  );
};

/* ============ Known Issues Dialog ============ */
interface KnownIssuesDialogProps {
  open: boolean;
  styleMode: AppStyle;
  model: ModelEntry;
  caps: ModelCapabilities;
  onClose: () => void;
}

export const KnownIssuesDialog: React.FC<KnownIssuesDialogProps> = ({ open, styleMode, model, caps, onClose }) => {
  const issues = useMemo(() => getKnownIssues(model, caps), [model, caps]);
  return (
    <Modal open={open} onClose={onClose} title={`Known issues · ${model.name}`} size="md" styleMode={styleMode}>
      <div className="group opts scroll">
        {issues.map((it) => (
          <div key={it.key} className="row pkinfo">
            <Icon name="warn" />
            <div className="txt">
              <div className="t">{it.title}</div>
              <div className="s wrapok" style={{ whiteSpace: 'normal' }}>
                {it.body}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="acts">
        <button type="button" className="btn pri press" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
};

/* ============ EQ Rename Dialog ============ */
interface EqRenameDialogProps {
  open: boolean;
  styleMode: AppStyle;
  title: string;
  initial: string;
  onClose: () => void;
  onSave: (name: string) => void;
}

export const EqRenameDialog: React.FC<EqRenameDialogProps> = ({ open, styleMode, title, initial, onClose, onSave }) => {
  const [val, setVal] = useState(initial);
  useEffect(() => {
    if (open) setVal(initial);
  }, [open, initial]);

  const commit = () => {
    const clean = val.trim().slice(0, 20);
    if (!clean) return;
    onSave(clean);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={title} size="pk" styleMode={styleMode}>
      <input
        type="text"
        className="field"
        maxLength={20}
        value={val}
        autoFocus
        placeholder="Preset name"
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
        }}
      />
      <div className="acts two">
        <button type="button" className="btn press" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn pri press" disabled={!val.trim()} onClick={commit}>
          Save
        </button>
      </div>
    </Modal>
  );
};

/* ============ Earbud Bluetooth Detection Dialog ============ */
interface EarbudDetectDialogProps {
  open: boolean;
  styleMode: AppStyle;
  onClose: () => void;
  onOpenManualPicker: () => void;
  onSelectDetected: (device: DetectedBluetoothDevice, matchedModelId: string | null) => void;
}

export const EarbudDetectDialog: React.FC<EarbudDetectDialogProps> = ({
  open,
  styleMode,
  onClose,
  onOpenManualPicker,
  onSelectDetected,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scan, setScan] = useState<Awaited<ReturnType<typeof scanPairedEarphones>> | null>(null);

  const runScan = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await scanPairedEarphones();
      setScan(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read Bluetooth devices.');
      setScan(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      runScan();
    } else {
      setError(null);
    }
  }, [open]);

  return (
    <Modal open={open} onClose={onClose} title="Detect earphones" size="md" styleMode={styleMode}>
      {loading && (
        <div className="prose" style={{ textAlign: 'center', padding: '14px 0' }}>
          Scanning paired Bluetooth devices...
        </div>
      )}

      {!loading && error && (
        <>
          <div className="prose" style={{ textAlign: 'center' }}>
            {error}
          </div>
          <div className="acts two">
            <button type="button" className="btn press" onClick={onClose}>
              Close
            </button>
            <button type="button" className="btn pri press" onClick={runScan}>
              Try again
            </button>
          </div>
        </>
      )}

      {!loading && !error && scan && !scan.native && (
        <>
          <div className="prose" style={{ textAlign: 'center' }}>
            Web browsers cannot scan Classic Bluetooth earphones directly. Install the Android APK build on your phone to detect paired and connected earphones automatically.
          </div>
          <div className="acts two">
            <button type="button" className="btn press" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="btn pri press"
              onClick={() => {
                onClose();
                onOpenManualPicker();
              }}
            >
              Choose model
            </button>
          </div>
        </>
      )}

      {!loading && !error && scan && scan.native && !scan.supported && (
        <>
          <div className="prose" style={{ textAlign: 'center' }}>
            This device does not report Bluetooth support.
          </div>
          <div className="acts">
            <button type="button" className="btn pri press" onClick={onClose}>
              Close
            </button>
          </div>
        </>
      )}

      {!loading && !error && scan && scan.native && scan.supported && scan.permissionDenied && (
        <>
          <div className="prose" style={{ textAlign: 'center' }}>
            Nearby devices permission is required to read your paired earphones and their OS-reported battery level.
          </div>
          <div className="acts two">
            <button type="button" className="btn press" onClick={onClose}>
              Close
            </button>
            <button type="button" className="btn pri press" onClick={runScan}>
              Allow &amp; rescan
            </button>
          </div>
        </>
      )}

      {!loading && !error && scan && scan.native && scan.supported && !scan.permissionDenied && !scan.enabled && (
        <>
          <div className="prose" style={{ textAlign: 'center' }}>
            Bluetooth is currently turned off. Turn it on in system settings, then tap Rescan.
          </div>
          <div className="acts two">
            <button type="button" className="btn press" onClick={openSystemBluetoothSettings}>
              Bluetooth settings
            </button>
            <button type="button" className="btn pri press" onClick={runScan}>
              Rescan
            </button>
          </div>
        </>
      )}

      {!loading && !error && scan && scan.native && scan.supported && !scan.permissionDenied && scan.enabled && (
        <>
          {scan.devices.length === 0 ? (
            <div className="prose" style={{ textAlign: 'center' }}>
              No paired Bluetooth devices found. Pair your earphones in Android Bluetooth settings first, then tap Rescan.
            </div>
          ) : (
            <>
              <div className="s" style={{ textAlign: 'center', marginTop: -4 }}>
                Select your earphones to sync name, status, and OS battery %. Vendor ANC/EQ commands remain simulated until the native Bluetooth driver is added.
              </div>
              <div className="group opts scroll">
                {scan.devices.map((d) => {
                  const matched = matchModelByBluetoothName(d.name);
                  const meta = [
                    d.connected ? 'Connected' : 'Paired',
                    d.battery != null ? `${d.battery}%` : null,
                    matched ? `Matches ${matched.name}` : d.mac,
                  ]
                    .filter(Boolean)
                    .join(' · ');
                  return (
                    <button
                      key={d.mac}
                      type="button"
                      className="row press"
                      onClick={() => {
                        onSelectDetected(d, matched ? matched.id : null);
                        onClose();
                      }}
                    >
                      <Icon name={d.isAudio ? 'budR' : 'devices'} />
                      <div className="txt">
                        <div className="t">{d.name}</div>
                        <div className="s">{meta}</div>
                      </div>
                      <Icon name="chev" className="ch" />
                    </button>
                  );
                })}
              </div>
            </>
          )}
          <div className="acts two">
            <button type="button" className="btn press" onClick={openSystemBluetoothSettings}>
              Bluetooth settings
            </button>
            <button type="button" className="btn pri press" onClick={runScan}>
              Rescan
            </button>
          </div>
        </>
      )}
    </Modal>
  );
};

