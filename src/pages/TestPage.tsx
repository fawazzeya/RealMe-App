import React, { useState } from 'react';
import { Icon } from '../components/Icon';
import { ModelCapabilities, ModelEntry } from '../lib/models';
import { TestFeatureRow } from '../lib/types';

interface TestPageProps {
  model: ModelEntry;
  caps: ModelCapabilities;
  onPreview: (summary: string) => void;
  onNotify: (msg: string) => void;
}

function buildInitialRows(caps: ModelCapabilities): TestFeatureRow[] {
  const rows: TestFeatureRow[] = [
    { title: 'Battery reporting', sub: 'Left, right, and case percentages', mark: 0, note: '' },
  ];
  if (caps.hasAnc) rows.push({ title: 'Noise control', sub: 'Switch between Off / ANC / Transparency', mark: 0, note: '' });
  if (caps.hasEq) rows.push({ title: 'Equalizer', sub: 'Apply presets and adjust band sliders', mark: 0, note: '' });
  if (caps.hasGame) rows.push({ title: 'Low latency', sub: 'Toggle game mode on and off', mark: 0, note: '' });
  if (caps.hasSpatial) rows.push({ title: 'Spatial audio', sub: '3D sound toggle and mode selection', mark: 0, note: '' });
  if (caps.hasControls) rows.push({ title: 'Gestures', sub: 'Read and write tap/hold mappings', mark: 0, note: '' });
  if (caps.hasDual) rows.push({ title: 'Dual connection', sub: 'Toggle multipoint and device list', mark: 0, note: '' });
  return rows;
}

export const TestPage: React.FC<TestPageProps> = ({ model, caps, onPreview, onNotify }) => {
  const [rows, setRows] = useState<TestFeatureRow[]>(() => buildInitialRows(caps));
  const [running, setRunning] = useState(false);
  const [autoDone, setAutoDone] = useState(false);

  const runAuto = () => {
    setRunning(true);
    setAutoDone(false);
    window.setTimeout(() => {
      setRows((prev) => prev.map((r) => ({ ...r, mark: r.mark === 0 ? 1 : r.mark })));
      setRunning(false);
      setAutoDone(true);
      onNotify(`Automated simulation finished for ${model.name}`);
    }, 1000);
  };

  const setMark = (idx: number, mark: 1 | 2 | 3) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, mark } : r)));
  };

  const setNote = (idx: number, note: string) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, note } : r)));
  };

  const buildSummary = () => {
    const label = (m: number) => (m === 1 ? 'Works' : m === 2 ? 'Broken' : m === 3 ? 'Skipped' : 'Unchecked');
    return [
      `Model Test Summary · ${model.name} (${model.id})`,
      'Mode: Browser simulator',
      '',
      ...rows.map((r) => `- ${r.title}: ${label(r.mark)}${r.note ? ` (${r.note})` : ''}`),
    ].join('\n');
  };

  return (
    <div className="page enter" data-page="test">
      <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
        <div className="grow">
          <h2>Test my earbuds</h2>
          <div className="sub">Verify supported features for {model.name}</div>
        </div>
        <button type="button" className="btn pri press" disabled={running} onClick={runAuto}>
          <Icon name="test" />
          <span>{running ? 'Running...' : autoDone ? 'Run again' : 'Run automated check'}</span>
        </button>
      </div>

      {autoDone && (
        <div className="card pad" style={{ '--i': 1 } as React.CSSProperties}>
          <div className="t">Simulation complete</div>
          <div className="s">
            {rows.filter((r) => r.mark === 1).length} passed · {rows.filter((r) => r.mark === 2).length} flagged ·{' '}
            {rows.filter((r) => r.mark === 3).length} skipped
          </div>
        </div>
      )}

      <div className="group" style={{ '--i': 2 } as React.CSSProperties}>
        {rows.map((r, i) => (
          <div key={r.title} className="srow" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div className="txt">
                <div className="t">{r.title}</div>
                <div className="s">{r.sub}</div>
              </div>
              <div className="chips">
                <button type="button" className="chip press" aria-pressed={r.mark === 1} onClick={() => setMark(i, 1)}>
                  Works
                </button>
                <button type="button" className="chip press" aria-pressed={r.mark === 2} onClick={() => setMark(i, 2)}>
                  Doesn&apos;t work
                </button>
                <button type="button" className="chip press" aria-pressed={r.mark === 3} onClick={() => setMark(i, 3)}>
                  Skip
                </button>
              </div>
            </div>
            {r.mark === 2 && (
              <input
                type="text"
                className="field"
                style={{ height: 30, fontSize: 12 }}
                value={r.note}
                placeholder="Describe what went wrong..."
                onChange={(e) => setNote(i, e.target.value)}
              />
            )}
          </div>
        ))}
      </div>

      <div className="btnrow" style={{ '--i': 3 } as React.CSSProperties}>
        <button type="button" className="btn press" onClick={() => onPreview(buildSummary())}>
          Preview summary
        </button>
        <button
          type="button"
          className="btn pri press"
          onClick={() => onNotify('Test summary saved locally — remote submission is inactive in browser mode.')}
        >
          Save results
        </button>
      </div>
    </div>
  );
};
