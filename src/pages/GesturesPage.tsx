import React from 'react';
import { Icon } from '../components/Icon';
import { Segmented } from '../components/Segmented';
import { ModelCapabilities } from '../lib/models';
import { OPPO_GESTURE_ACTIONS, OPPO_GESTURE_ROWS } from '../lib/strings';
import { AppState } from '../lib/types';

const SC_ACTION_LABELS: Record<string, string> = {
  none: 'No action',
  playPause: 'Play/Pause',
  next: 'Next track',
  previous: 'Previous track',
  volUp: 'Volume up',
  volDown: 'Volume down',
  assistant: 'Voice assistant',
  noiseMode: 'Ambient sound',
  adaptive: 'Adaptive',
};

const SC_ROWS: Array<{ key: 'single' | 'double' | 'triple' | 'hold'; icon: string; label: string }> = [
  { key: 'single', icon: 'tap1', label: 'Single tap' },
  { key: 'double', icon: 'tap2', label: 'Double tap' },
  { key: 'triple', icon: 'tap3', label: 'Triple tap' },
  { key: 'hold', icon: 'hold', label: 'Hold' },
];

const HOLD_CYCLE_OPTIONS = [
  { value: 'off', label: 'Off' },
  { value: 'anc', label: 'ANC' },
  { value: 'adaptive', label: 'Adaptive' },
  { value: 'transp', label: 'Transparency' },
];

interface GesturesPageProps {
  state: AppState;
  caps: ModelCapabilities;
  onChangeOppoGesture: (side: 'L' | 'R', rowId: number, value: string) => void;
  onChangeHoldCycle: (next: string[]) => void;
  onUpdateScButtonsHalf: (half: 'both' | 'alone') => void;
  onChangeScGesture: (side: 0 | 1, key: 'single' | 'double' | 'triple' | 'hold', value: string) => void;
  onResetScGestures: () => void;
}

export const GesturesPage: React.FC<GesturesPageProps> = ({
  state,
  caps,
  onChangeOppoGesture,
  onChangeHoldCycle,
  onUpdateScButtonsHalf,
  onChangeScGesture,
  onResetScGestures,
}) => {
  if (caps.isSoundcore) {
    const half = state.sc.buttonsHalf;
    const map = state.sc.buttons[half];
    return (
      <div className="page enter" data-page="gestures">
        <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
          <div className="grow">
            <h2>Gestures</h2>
            <div className="sub">Customize touch controls for Soundcore earbuds</div>
          </div>
          <button type="button" className="btn press" onClick={onResetScGestures}>
            <Icon name="reset" />
            <span>Reset</span>
          </button>
        </div>

        <div className="card pad" style={{ '--i': 1 } as React.CSSProperties}>
          <Segmented
            className="txt"
            value={half === 'both' ? 0 : 1}
            onChange={(i) => onUpdateScButtonsHalf(i === 0 ? 'both' : 'alone')}
            items={[
              { label: 'Both earbuds' },
              { label: 'One earbud' },
            ]}
          />
        </div>

        <div className="card gtc" style={{ '--i': 2 } as React.CSSProperties}>
          <table className="gt">
            <thead>
              <tr>
                <th>Gesture</th>
                <th>
                  <span className="budh">
                    <Icon name="budL" />
                    Left
                  </span>
                </th>
                <th>
                  <span className="budh">
                    <Icon name="budR" />
                    Right
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {SC_ROWS.map((r) => (
                <tr key={r.key} className="r">
                  <td>
                    <div className="gl">
                      <Icon name={r.icon} />
                      <span>{r.label}</span>
                    </div>
                  </td>
                  <td>
                    <select
                      className="sel"
                      aria-label={`Left ${r.label}`}
                      value={map[r.key][0]}
                      onChange={(e) => onChangeScGesture(0, r.key, e.target.value)}
                    >
                      {Object.entries(SC_ACTION_LABELS).map(([val, lbl]) => (
                        <option key={val} value={val}>{lbl}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      className="sel"
                      aria-label={`Right ${r.label}`}
                      value={map[r.key][1]}
                      onChange={(e) => onChangeScGesture(1, r.key, e.target.value)}
                    >
                      {Object.entries(SC_ACTION_LABELS).map(([val, lbl]) => (
                        <option key={val} value={val}>{lbl}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const idleRows = OPPO_GESTURE_ROWS.filter((r) => r.section === 'idle');
  const callRows = OPPO_GESTURE_ROWS.filter((r) => r.section === 'call');

  const toggleHoldMode = (val: string) => {
    if (state.holdCycle.includes(val)) {
      if (state.holdCycle.length <= 2) return;
      onChangeHoldCycle(state.holdCycle.filter((x) => x !== val));
    } else {
      onChangeHoldCycle([...state.holdCycle, val]);
    }
  };

  return (
    <div className="page enter" data-page="gestures">
      <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
        <div className="grow">
          <h2>Gestures</h2>
          <div className="sub">Customize touch and squeeze actions</div>
        </div>
      </div>

      <div className="card gtc" style={{ '--i': 1 } as React.CSSProperties}>
        <table className="gt">
          <thead>
            <tr>
              <th>Action</th>
              <th>
                <span className="budh">
                  <Icon name={caps.oneButton ? 'neck' : 'budL'} />
                  {caps.oneButton ? 'Neckband' : 'Left'}
                </span>
              </th>
              {!caps.oneButton && (
                <th>
                  <span className="budh">
                    <Icon name="budR" />
                    Right
                  </span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {idleRows.map((row) => (
              <tr key={row.id} className="r">
                <td>
                  <div className="gl">
                    <Icon name={row.icon} />
                    <span>{row.label}</span>
                  </div>
                </td>
                <td>
                  <select
                    className="sel"
                    aria-label={`${caps.oneButton ? 'Neckband' : 'Left'} ${row.label}`}
                    value={state.gest.L[row.id]}
                    onChange={(e) => onChangeOppoGesture('L', row.id, e.target.value)}
                  >
                    {row.options.map((k) => (
                      <option key={k} value={k}>{OPPO_GESTURE_ACTIONS[k] || k}</option>
                    ))}
                  </select>
                </td>
                {!caps.oneButton && (
                  <td>
                    <select
                      className="sel"
                      aria-label={`Right ${row.label}`}
                      value={state.gest.R[row.id]}
                      onChange={(e) => onChangeOppoGesture('R', row.id, e.target.value)}
                    >
                      {row.options.map((k) => (
                        <option key={k} value={k}>{OPPO_GESTURE_ACTIONS[k] || k}</option>
                      ))}
                    </select>
                  </td>
                )}
              </tr>
            ))}

            <tr className="sect">
              <td colSpan={caps.oneButton ? 2 : 3}>During calls</td>
            </tr>
            {callRows.map((row) => (
              <tr key={row.id} className="r">
                <td>
                  <div className="gl">
                    <Icon name={row.icon} />
                    <span>{row.label}</span>
                  </div>
                </td>
                <td>
                  <select
                    className="sel"
                    aria-label={`${caps.oneButton ? 'Neckband' : 'Left'} ${row.label}`}
                    value={state.gest.L[row.id]}
                    onChange={(e) => onChangeOppoGesture('L', row.id, e.target.value)}
                  >
                    {row.options.map((k) => (
                      <option key={k} value={k}>{OPPO_GESTURE_ACTIONS[k] || k}</option>
                    ))}
                  </select>
                </td>
                {!caps.oneButton && (
                  <td>
                    <select
                      className="sel"
                      aria-label={`Right ${row.label}`}
                      value={state.gest.R[row.id]}
                      onChange={(e) => onChangeOppoGesture('R', row.id, e.target.value)}
                    >
                      {row.options.map((k) => (
                        <option key={k} value={k}>{OPPO_GESTURE_ACTIONS[k] || k}</option>
                      ))}
                    </select>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card pad" style={{ '--i': 2, display: 'flex', flexDirection: 'column', gap: 10 } as React.CSSProperties}>
        <div>
          <div className="t">Press and hold noise cycle</div>
          <div className="s">Keep at least 2 modes selected</div>
        </div>
        <div className="chips">
          {HOLD_CYCLE_OPTIONS.map((opt) => {
            const active = state.holdCycle.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                className="chip press"
                aria-pressed={active}
                onClick={() => toggleHoldMode(opt.value)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
