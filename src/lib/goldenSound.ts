export const GOLDEN_STOPS = [
  -120, -88, -55, -52, -49, -45, -41, -38, -35, -30, -25, -22, -19, -15, -11, -8, -5, -1, 3, 5, 7, 10, 13, 15, 17,
];
export const GOLDEN_RESULTS = [-55, -49, -41, -35, -25, -19, -11, -5, 3, 7, 13, 17];
export const GOLDEN_START_STOP = 9;
export const GOLDEN_LOUD_STOP = 21;
export const GOLDEN_AXES = [80, 10000, 4800, 2400, 1200, 250];
const AXIS_SCALE = [7.5, 15, 15, 12.5, 12.5, 7.5];

export function snapGoldenValue(value: number): number {
  let best = GOLDEN_RESULTS[0];
  let bestDiff = Math.abs(best - value);
  for (const r of GOLDEN_RESULTS) {
    const d = Math.abs(r - value);
    if (d < bestDiff) {
      bestDiff = d;
      best = r;
    }
  }
  return best;
}

export function formatAxisHz(f: number): string {
  return f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`;
}

export function computeRadarFromStops(stops: number[]): number[] {
  // Maps 6 threshold stops (0..24) to 0..10 radar radii (10 = sensitive / flat, 2 = max boost).
  return GOLDEN_AXES.map((_, i) => {
    const raw = stops[i] ?? GOLDEN_START_STOP;
    const db = Math.abs(raw - GOLDEN_START_STOP) * 1.1;
    return Math.max(2, Math.min(10, 10 - (db * 10) / AXIS_SCALE[i]));
  });
}

export function responseDb(c: number[], fs: number, freq: number): number {
  const w = (2 * Math.PI * freq) / fs;
  let db = 0;
  for (let k = 0; k < Math.floor(c.length / 6) * 6; k += 6) {
    const mag = (x0: number, x1: number, x2: number) => {
      const re = x0 + x1 * Math.cos(w) + x2 * Math.cos(2 * w);
      const im = -x1 * Math.sin(w) - x2 * Math.sin(2 * w);
      return Math.hypot(re, im);
    };
    const den = mag(c[k], c[k + 1], c[k + 2]);
    const num = mag(c[k + 3], c[k + 4], c[k + 5]);
    if (den > 0 && num > 0) db += 20 * Math.log10(num / den);
  }
  return db;
}
