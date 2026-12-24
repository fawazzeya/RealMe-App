import React, { useMemo, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { Switch } from '../components/Switch';
import { formatHzShort, ModelCapabilities } from '../lib/models';
import { OPPO_PRESET_10, OPPO_PRESETS, SC_EQ_HZ, SC_PRESETS } from '../lib/strings';
import { AppState } from '../lib/types';

function smoothPath(pts: Array<[number, number]>, height: number): { line: string; fill: string } {
  if (pts.length === 0) return { line: '', fill: '' };
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  const last = pts[pts.length - 1];
  const fill = `${d} L ${last[0].toFixed(2)} ${height} L ${pts[0][0].toFixed(2)} ${height} Z`;
  return { line: d, fill };
}

interface EqPageProps {
  state: AppState;
  caps: ModelCapabilities;
  onSelectOppoPreset: (name: string) => void;
  onUpdateOppoGain: (index: number, value: number) => void;
  onOpenRenameCustom: (slotIndex: number, currentName: string | null) => void;
  onDeleteCustom: (slotIndex: number) => void;
  onSelectScPreset: (id: number) => void;
  onUpdateScBand: (index: number, value: number) => void;
  onToggleBass: () => void;
  onSetBassLevel: (lv: number) => void;
  onSetBassBand: (idx: number, val: number) => void;
}

export const EqPage: React.FC<EqPageProps> = ({
  state,
  caps,
  onSelectOppoPreset,
  onUpdateOppoGain,
  onOpenRenameCustom,
  onDeleteCustom,
  onSelectScPreset,
  onUpdateScBand,
  onToggleBass,
  onSetBassLevel,
  onSetBassBand,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<number | null>(null);

  const isSc = caps.isSoundcore;
  const freqs = isSc ? SC_EQ_HZ : caps.eqFreqs;
  const isTen = !isSc && freqs.length >= 10;
  const recommended = isTen ? OPPO_PRESET_10 : OPPO_PRESETS;
  const minVal = isSc ? -120 : -6;
  const maxVal = isSc ? 120 : 6;

  const rawValues: number[] = isSc
    ? state.sc.eqBands
    : freqs.map((_, i) => state.gains[i] ?? 0);

  const locked = false;

  const svgH = 180;
  const svgW = 600;
  const pts = useMemo(() => {
    const n = freqs.length;
    return freqs.map((_, i) => {
      const x = ((i + 0.5) / n) * svgW;
      const v = Math.max(minVal, Math.min(maxVal, rawValues[i] ?? 0));
      const norm = (maxVal - v) / (maxVal - minVal);
      const y = norm * svgH;
      return [x, y] as [number, number];
    });
  }, [freqs, rawValues, minVal, maxVal]);

  const { line, fill } = useMemo(() => smoothPath(pts, svgH), [pts]);

  const setFromPointer = (idx: number, clientY: number) => {
    const el = editorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const norm = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const raw = maxVal - norm * (maxVal - minVal);
    if (isSc) {
      const snapped = Math.round(raw / 5) * 5;
      onUpdateScBand(idx, snapped);
    } else {
      onUpdateOppoGain(idx, Math.round(raw));
    }
  };

  const fmtVal = (v: number) => {
    if (isSc) {
      const d = (v / 10).toFixed(1).replace(/\.0$/, '');
      return v > 0 ? `+${d}` : d;
    }
    return v > 0 ? `+${v}` : String(v);
  };

  return (
    <div className="page enter" data-page="eq">
      <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
        <div className="grow">
          <h2>Equalizer</h2>
          <div className="sub">
            {isSc
              ? '8-band Soundcore EQ · -12 to +12 dB'
              : `Editing: ${state.eqPreset} · drag any band to tune`}
          </div>
        </div>
        {isSc && (
          <button type="button" className="btn press" onClick={() => onSelectScPreset(9)}>
            Reset flat
          </button>
        )}
      </div>

      <div className="card pad" style={{ '--i': 1 } as React.CSSProperties}>
        <div
          ref={editorRef}
          className={`eqed ${locked ? 'locked' : ''}`}
          onPointerMove={(e) => {
            if (dragging == null || locked) return;
            setFromPointer(dragging, e.clientY);
          }}
          onPointerUp={() => setDragging(null)}
          onPointerCancel={() => setDragging(null)}
        >
          <div className="axis">
            <span>{isSc ? '+12' : '+6'}</span>
            <span>0 dB</span>
            <span>{isSc ? '-12' : '-6'}</span>
          </div>
          <div className="zero" />
          <svg className="curve" viewBox={`0 0 ${svgW} ${svgH}`} preserveAspectRatio="none" aria-hidden="true">
            <path className="fillp" d={fill} />
            <path className="ln" d={line} />
          </svg>
          <div className="bands">
            {freqs.map((hz, i) => {
              const v = Math.max(minVal, Math.min(maxVal, rawValues[i] ?? 0));
              const pct = ((maxVal - v) / (maxVal - minVal)) * 100;
              const barTop = Math.min(pct, 50);
              const barH = Math.abs(pct - 50);
              return (
                <div
                  key={hz}
                  className="band"
                  onPointerDown={(e) => {
                    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                    setDragging(i);
                    setFromPointer(i, e.clientY);
                  }}
                >
                  <div className="rail" />
                  <div className="bar" style={{ top: `${barTop}%`, height: `${barH}%` }} />
                  <span className="val">{fmtVal(v)}</span>
                  <button
                    type="button"
                    className="knob"
                    style={{ top: `calc(${pct}% - 9px)` }}
                    aria-label={`${formatHzShort(hz)} Hz gain ${fmtVal(v)} dB`}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      const bandEl = e.currentTarget.parentElement;
                      bandEl?.setPointerCapture(e.pointerId);
                      setDragging(i);
                      setFromPointer(i, e.clientY);
                    }}
                    onKeyDown={(e) => {
                      if (locked) return;
                      const step = isSc ? 5 : 1;
                      if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        const nv = Math.min(maxVal, v + step);
                        isSc ? onUpdateScBand(i, nv) : onUpdateOppoGain(i, nv);
                      } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        const nv = Math.max(minVal, v - step);
                        isSc ? onUpdateScBand(i, nv) : onUpdateOppoGain(i, nv);
                      }
                    }}
                  />
                  <span className="hz">{formatHzShort(hz)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {!isSc && caps.hasBass && (
        <div className={`card pad ${state.bass ? '' : 'bassoff'}`} style={{ '--i': 2 } as React.CSSProperties}>
          <div className="row" style={{ padding: 0, minHeight: 34 }}>
            <Icon name="volume" />
            <div className="txt">
              <div className="t">{caps.bassThreeBands ? 'Dynamic sound' : 'BassWave'}</div>
              <div className="s">{caps.bassThreeBands ? 'Low / Mid / High adjustment' : 'Hardware bass enhancement'}</div>
            </div>
            {!caps.bassThreeBands && (
              <span className="v mono">{state.bassLv > 0 ? `+${state.bassLv}` : state.bassLv}</span>
            )}
            <Switch checked={state.bass} onChange={onToggleBass} label="Bass boost" />
          </div>
          {!caps.bassThreeBands ? (
            <div style={{ marginTop: 10 }}>
              <input
                type="range"
                className="range"
                min={-5}
                max={5}
                step={1}
                disabled={!state.bass}
                value={state.bassLv}
                style={{ '--p': `${((state.bassLv + 5) / 10) * 100}%` } as React.CSSProperties}
                onChange={(e) => onSetBassLevel(Number(e.target.value))}
                aria-label="BassWave level"
              />
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 12, marginTop: 10 }}>
              {['Bass', 'Mid', 'Treble'].map((lbl, bi) => (
                <div key={lbl} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                    <span className="s">{lbl}</span>
                    <span className="mono">{state.bassBands[bi]}</span>
                  </div>
                  <input
                    type="range"
                    className="range"
                    min={-6}
                    max={6}
                    step={1}
                    disabled={!state.bass}
                    value={state.bassBands[bi]}
                    style={{ '--p': `${((state.bassBands[bi] + 6) / 12) * 100}%` } as React.CSSProperties}
                    onChange={(e) => onSetBassBand(bi, Number(e.target.value))}
                    aria-label={lbl}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {isSc ? (
        <div className="col" style={{ '--i': 2 } as React.CSSProperties}>
          <div className="lbl">Soundcore presets</div>
          <div className="card pad">
            <div className="chips">
              {SC_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="chip press"
                  aria-pressed={state.sc.eqPreset === p.id}
                  onClick={() => onSelectScPreset(p.id)}
                >
                  {p.label}
                </button>
              ))}
              {state.sc.eqPreset === 0xfefe && (
                <button type="button" className="chip press" aria-pressed="true">
                  Custom
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="cols" style={{ '--i': 3 } as React.CSSProperties}>
          <div className="col">
            <div className="lbl">Recommended</div>
            <div className="group">
              {Object.keys(recommended).map((name) => (
                <button
                  key={name}
                  type="button"
                  className="row press"
                  aria-pressed={state.eqPreset === name}
                  onClick={() => onSelectOppoPreset(name)}
                >
                  <div className="txt">
                    <div className="t">{name}</div>
                  </div>
                  {state.eqPreset === name && <Icon name="check" />}
                </button>
              ))}
            </div>
          </div>

          <div className="col">
            <div className="lbl">Custom presets (up to 3)</div>
            <div className="group">
              {state.eqCustom.map((name, slotIdx) => {
                if (!name) {
                  return (
                    <button
                      key={`empty-${slotIdx}`}
                      type="button"
                      className="row slot press"
                      onClick={() => onOpenRenameCustom(slotIdx, null)}
                    >
                      <Icon name="plus" />
                      <div className="txt">
                        <div className="t">Save current curve</div>
                      </div>
                    </button>
                  );
                }
                const active = state.eqPreset === name;
                return (
                  <div key={`slot-${slotIdx}`} className="row" aria-pressed={active}>
                    <button
                      type="button"
                      style={{ flex: 1, border: 0, background: 'transparent', textAlign: 'left', padding: 0, color: 'inherit' }}
                      onClick={() => onSelectOppoPreset(name)}
                    >
                      <div className="t">{name}</div>
                    </button>
                    <button
                      type="button"
                      className="btn icon press"
                      aria-label={`Rename ${name}`}
                      onClick={() => onOpenRenameCustom(slotIdx, name)}
                    >
                      <Icon name="pencil" />
                    </button>
                    <button
                      type="button"
                      className="btn icon press"
                      aria-label={`Delete ${name}`}
                      onClick={() => onDeleteCustom(slotIdx)}
                    >
                      <Icon name="del" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
