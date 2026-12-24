import React from 'react';
import { Icon } from '../components/Icon';
import { Segmented } from '../components/Segmented';
import { Switch } from '../components/Switch';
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
  gameMode: 'Game mode',
};

const SC_ROWS: Array<{ key: 'single' | 'double' | 'triple' | 'hold'; icon: string; label: string }> = [
  { key: 'single', icon: 'tap1', label: 'Single tap' },
  { key: 'double', icon: 'tap2', label: 'Double tap' },
  { key: 'triple', icon: 'tap3', label: 'Triple tap' },
  { key: 'hold', icon: 'hold', label: 'Hold' },
];

interface GesturesPageProps {
  state: AppState;
  caps: ModelCapabilities;
  onPickOppoGesture: (side: 'L' | 'R', rowId: number) => void;
  onOpenHoldCycle: () => void;
  onToggleBothHoldGame: () => void;
  onUpdateScButtonsHalf: (half: 'both' | 'alone') => void;
  onPickScGesture: (side: 0 | 1, key: 'single' | 'double' | 'triple' | 'hold') => void;
  onResetScGestures: () => void;
}

export const GesturesPage: React.FC<GesturesPageProps> = ({
  state,
  caps,
  onPickOppoGesture,
  onOpenHoldCycle,
  onToggleBothHoldGame,
  onUpdateScButtonsHalf,
  onPickScGesture,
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
                    <button
                      type="button"
                      className="sel press"
                      onClick={() => onPickScGesture(0, r.key)}
                    >
                      {SC_ACTION_LABELS[map[r.key][0]] || map[r.key][0]}
                    </button>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="sel press"
                      onClick={() => onPickScGesture(1, r.key)}
                    >
                      {SC_ACTION_LABELS[map[r.key][1]] || map[r.key][1]}
                    </button>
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
  const holdSummary = state.holdCycle
    .map((k) => (k === 'off' ? 'Off' : k === 'anc' ? 'ANC' : k === 'adaptive' ? 'Adaptive' : 'Transparency'))
    .join(' / ');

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
                  <button
                    type="button"
                    className="sel press"
                    onClick={() => onPickOppoGesture('L', row.id)}
                  >
                    {OPPO_GESTURE_ACTIONS[state.gest.L[row.id]] || 'No action'}
                  </button>
                </td>
                {!caps.oneButton && (
                  <td>
                    <button
                      type="button"
                      className="sel press"
                      onClick={() => onPickOppoGesture('R', row.id)}
                    >
                      {OPPO_GESTURE_ACTIONS[state.gest.R[row.id]] || 'No action'}
                    </button>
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
                  <button
                    type="button"
                    className="sel press"
                    onClick={() => onPickOppoGesture('L', row.id)}
                  >
                    {OPPO_GESTURE_ACTIONS[state.gest.L[row.id]] || 'No action'}
                  </button>
                </td>
                {!caps.oneButton && (
                  <td>
                    <button
                      type="button"
                      className="sel press"
                      onClick={() => onPickOppoGesture('R', row.id)}
                    >
                      {OPPO_GESTURE_ACTIONS[state.gest.R[row.id]] || 'No action'}
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="group" style={{ '--i': 2 } as React.CSSProperties}>
        <button type="button" className="row press" onClick={onOpenHoldCycle}>
          <Icon name="anc" />
          <div className="txt">
            <div className="t">Press and hold noise cycle</div>
            <div className="s">{holdSummary || 'Select at least 2 modes'}</div>
          </div>
          <Icon name="chev" className="ch" />
        </button>

        {caps.bothHold && (
          <div className="row">
            <Icon name="bolt" />
            <div className="txt">
              <div className="t">Hold both earbuds for Game mode</div>
              <div className="s">Toggles low-latency mode</div>
            </div>
            <Switch checked={state.bothHoldGame} onChange={onToggleBothHoldGame} label="Hold both for game mode" />
          </div>
        )}
      </div>
    </div>
  );
};
