import React, { useState } from 'react';
import { Icon } from '../components/Icon';
import { Switch } from '../components/Switch';
import { FEEDBACK_CATS } from '../lib/strings';
import { AppState, PacketLogEntry } from '../lib/types';

interface FeedbackPageProps {
  state: AppState;
  modelName: string;
  logs: PacketLogEntry[];
  onToggleLog: () => void;
  onPreview: (summary: string) => void;
  onNotify: (msg: string) => void;
}

export const FeedbackPage: React.FC<FeedbackPageProps> = ({
  state,
  modelName,
  logs,
  onToggleLog,
  onPreview,
  onNotify,
}) => {
  const [modelInput, setModelInput] = useState(modelName);
  const [desc, setDesc] = useState('');
  const [cat, setCat] = useState(FEEDBACK_CATS[0]);

  const buildSummary = () => {
    const lines = [
      `Category: ${cat}`,
      `Model: ${modelInput || modelName}`,
      `Install ID: ${state.installId}`,
      '',
      desc.trim() || '(no description entered)',
    ];
    if (state.fblog) {
      lines.push('', `Attached log lines: ${logs.length}`);
    }
    return lines.join('\n');
  };

  return (
    <div className="page narrow enter" data-page="feedback">
      <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
        <div className="grow">
          <h2>Report a problem</h2>
          <div className="sub">Preview a local report summary (no remote server in browser mode)</div>
        </div>
      </div>

      <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 10, '--i': 1 } as React.CSSProperties}>
        <div>
          <div className="s" style={{ marginBottom: 4 }}>Earbud model</div>
          <input
            type="text"
            className="field"
            value={modelInput}
            onChange={(e) => setModelInput(e.target.value)}
            placeholder="Model name"
          />
        </div>

        <div>
          <div className="s" style={{ marginBottom: 6 }}>Category</div>
          <div className="chips">
            {FEEDBACK_CATS.map((c) => (
              <button
                key={c}
                type="button"
                className="chip press"
                aria-pressed={cat === c}
                onClick={() => setCat(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="s" style={{ marginBottom: 4 }}>What happened?</div>
          <textarea
            className="field"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Describe the issue and steps to reproduce..."
          />
        </div>
      </div>

      <div className="group" style={{ '--i': 2 } as React.CSSProperties}>
        <div className="row">
          <Icon name="dev" />
          <div className="txt">
            <div className="t">Include packet log</div>
            <div className="s">{logs.length} frames currently buffered</div>
          </div>
          <Switch checked={state.fblog} onChange={onToggleLog} label="Include packet log" />
        </div>
      </div>

      <div className="btnrow" style={{ '--i': 3 } as React.CSSProperties}>
        <button type="button" className="btn press" onClick={() => onPreview(buildSummary())}>
          Preview report
        </button>
        <button
          type="button"
          className="btn pri press"
          disabled={!desc.trim()}
          onClick={() => {
            onNotify('Saved locally — remote report uploads are inactive in browser mode.');
            setDesc('');
          }}
        >
          Save report
        </button>
      </div>
    </div>
  );
};
