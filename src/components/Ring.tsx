import React from 'react';
import { BIG, tint } from '../lib/icons';

interface RingProps {
  glyph: 'budL' | 'budR' | 'case' | 'neck';
  pct: number | null;
  label: string;
  sub?: string;
}

export const Ring: React.FC<RingProps> = ({ glyph, pct, label, sub }) => {
  const none = pct == null;
  const val = none ? 0 : Math.max(0, Math.min(100, pct));
  const len = 213.6;
  const off = (len * (1 - val / 100)).toFixed(1);
  const cs = glyph === 'case';
  const big = BIG[glyph];
  const glyphStyle: React.CSSProperties =
    glyph === 'neck'
      ? { left: '24%', top: '25%', width: '52%', height: '49%' }
      : { left: cs ? '26%' : '35%', top: cs ? '30.5%' : '27%', width: cs ? '48%' : '30%', height: cs ? '39%' : '46%' };

  return (
    <div className="bud">
      <div className="ringc">
        <div className="ring" data-pct={val} data-g={glyph}>
          <svg viewBox="0 0 76 76" role="img" aria-label={`${label} ${none ? 'unknown' : val + ' percent'}`}>
            <circle className="rt" cx="38" cy="38" r="34" />
            <circle className="rf" cx="38" cy="38" r="34" strokeDasharray={`${len} ${len}`} strokeDashoffset={off} />
          </svg>
          <svg
            viewBox={big[0]}
            className={`glyph ${cs || glyph === 'neck' ? 'case' : ''}`}
            style={{ position: 'absolute', ...glyphStyle }}
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: tint(big[1]) }}
          />
        </div>
        <div className="rtx">
          <div className="pct">{none ? '–' : `${val}%`}</div>
        </div>
      </div>
      {sub && (
        <div className="bst">
          <span className="t">{sub}</span>
        </div>
      )}
    </div>
  );
};
