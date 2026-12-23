import React, { useMemo } from 'react';
import { Icon } from '../components/Icon';
import { Switch } from '../components/Switch';
import { formatAxisHz, GOLDEN_AXES } from '../lib/goldenSound';
import { AppState } from '../lib/types';

interface HearingPageProps {
  state: AppState;
  onToggleGolden: () => void;
  onToggleSide: (side: 'L' | 'R') => void;
  onSelectProfile: (id: string) => void;
  onDeleteProfile: (id: string) => void;
  onOpenTest: () => void;
}

export const HearingPage: React.FC<HearingPageProps> = ({
  state,
  onToggleGolden,
  onToggleSide,
  onSelectProfile,
  onDeleteProfile,
  onOpenTest,
}) => {
  const active =
    state.hearingProfiles.find((p) => p.id === state.activeHearingId) ||
    state.hearingProfiles[0] || {
      id: 'fallback',
      name: 'Default scan',
      left: [8, 8, 8, 8, 8, 8],
      right: [8, 8, 8, 8, 8, 8],
    };

  const cx = 130;
  const cy = 122;
  const R = 82;

  const poly = useMemo(() => {
    const pt = (i: number, radius: number) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      return `${(cx + Math.cos(a) * radius).toFixed(1)},${(cy + Math.sin(a) * radius).toFixed(1)}`;
    };
    const rings = [0.25, 0.5, 0.75, 1].map((f) => GOLDEN_AXES.map((_, i) => pt(i, R * f)).join(' '));
    const spokes = GOLDEN_AXES.map((_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      return { x2: cx + Math.cos(a) * R, y2: cy + Math.sin(a) * R, lx: cx + Math.cos(a) * (R + 22), ly: cy + Math.sin(a) * (R + 18) };
    });
    const leftPts = active.left.map((v, i) => pt(i, (Math.max(1, Math.min(10, v)) / 10) * R)).join(' ');
    const rightPts = active.right.map((v, i) => pt(i, (Math.max(1, Math.min(10, v)) / 10) * R)).join(' ');
    return { rings, spokes, leftPts, rightPts };
  }, [active]);

  return (
    <div className="page enter" data-page="hearing">
      <div className="ph" style={{ '--i': 0 } as React.CSSProperties}>
        <div className="grow">
          <h2>Hearing profile</h2>
          <div className="sub">Golden Sound hearing compensation</div>
        </div>
      </div>

      <div className="card pad hcard" style={{ '--i': 1 } as React.CSSProperties}>
        <div className="hhead">
          <Icon name="hearing" />
          <div className="txt">
            <div className="t">Golden Sound</div>
            <div className="s">Active profile: {active.name}</div>
          </div>
          <Switch checked={state.hp} onChange={onToggleGolden} label="Golden Sound" />
        </div>

        <div className="hearw">
          <div className="hcol">
            <svg className="radar" viewBox="0 0 260 244" role="img" aria-label="Hearing sensitivity radar chart">
              {poly.rings.map((pts, i) => (
                <polygon key={i} className="grid" points={pts} />
              ))}
              {poly.spokes.map((s, i) => (
                <g key={i}>
                  <line className="grid" x1={cx} y1={cy} x2={s.x2} y2={s.y2} />
                  <text x={s.lx} y={s.ly} textAnchor="middle" dominantBaseline="central">
                    {formatAxisHz(GOLDEN_AXES[i])}
                  </text>
                </g>
              ))}
              <polygon className="lft" points={poly.leftPts} style={{ opacity: state.showL ? 1 : 0 }} />
              <polygon className="rgt" points={poly.rightPts} style={{ opacity: state.showR ? 1 : 0 }} />
            </svg>

            <div className="legend">
              <button
                type="button"
                className="lg press"
                aria-pressed={state.showL}
                onClick={() => onToggleSide('L')}
              >
                <i />
                <span>Left</span>
              </button>
              <button
                type="button"
                className="lg r press"
                aria-pressed={state.showR}
                onClick={() => onToggleSide('R')}
              >
                <i />
                <span>Right</span>
              </button>
            </div>
          </div>

          <div className="hcol">
            <div className="freq">
              {GOLDEN_AXES.map((hz, i) => (
                <React.Fragment key={hz}>
                  <span className="hz">{formatAxisHz(hz)}</span>
                  <div className="bars">
                    <span
                      style={{
                        width: `${(active.left[i] / 10) * 100}%`,
                        opacity: state.showL ? 1 : 0.15,
                      }}
                    />
                    <span
                      className="r"
                      style={{
                        width: `${(active.right[i] / 10) * 100}%`,
                        opacity: state.showR ? 1 : 0.15,
                      }}
                    />
                  </div>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="lbl" style={{ '--i': 2 } as React.CSSProperties}>
        Saved profiles ({state.hearingProfiles.length}/10)
      </div>
      <div className="tiles3" style={{ '--i': 2 } as React.CSSProperties}>
        {state.hearingProfiles.map((pr) => {
          const isActive = pr.id === active.id;
          return (
            <div
              key={pr.id}
              className={`card tl press ${isActive ? 'on' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => onSelectProfile(pr.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectProfile(pr.id);
                }
              }}
            >
              <div className="tlh">
                <Icon name="hearing" />
                <span className="t">{pr.name}</span>
              </div>
              <div className="s">{isActive ? 'Applied' : 'Tap to apply'}</div>
              {state.hearingProfiles.length > 1 && (
                <button
                  type="button"
                  className="btn icon tla press"
                  aria-label={`Delete ${pr.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteProfile(pr.id);
                  }}
                >
                  <Icon name="del" />
                </button>
              )}
            </div>
          );
        })}

        {state.hearingProfiles.length < 10 && (
          <button type="button" className="card tl go press" onClick={onOpenTest}>
            <div className="tlh">
              <Icon name="plus" />
              <span className="t">Take hearing test</span>
            </div>
            <div className="s">12 tones · L & R ears</div>
          </button>
        )}
      </div>
    </div>
  );
};
