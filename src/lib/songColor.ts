import { hex, intOf, rgbOf, rgbToOklch } from './palette';

export interface SongOverview {
  id: string;
  title: string;
  artist: string;
  genre: string;
  mood: string;
  summary: string;
  bpm: number;
  energy: number; // 0..1
  valence: number; // 0..1
  duration: number; // seconds
  primary: number; // 0xRRGGBB
  secondary: number; // 0xRRGGBB
  tertiary: number; // 0xRRGGBB
  coverUrl?: string;
  audioUrl?: string;
  isCustom?: boolean;
  chordHz?: number[]; // gentle Web Audio API preview chord for built-in tracks
}

export const SAMPLE_SONGS: SongOverview[] = [
  {
    id: 'midnight-drift',
    title: 'Midnight Drift',
    artist: 'Haze & Harbor',
    genre: 'Electronic',
    mood: 'Calm',
    summary: 'Deep sub-bass pads with airy midnight synths and slow rolling rhythm.',
    bpm: 94,
    energy: 0.42,
    valence: 0.36,
    duration: 214,
    primary: 0x3b82f6,
    secondary: 0x1d4ed8,
    tertiary: 0x06b6d4,
    chordHz: [146.83, 220.0, 261.63, 329.63],
  },
  {
    id: 'ember-horizon',
    title: 'Ember Horizon',
    artist: 'Redline Echo',
    genre: 'Indie Rock',
    mood: 'Energetic',
    summary: 'Driving drums, warm overdriven guitars, and punchy chorus energy.',
    bpm: 128,
    energy: 0.86,
    valence: 0.68,
    duration: 196,
    primary: 0xef4444,
    secondary: 0xf97316,
    tertiary: 0xb91c1c,
    chordHz: [164.81, 246.94, 329.63, 415.3],
  },
  {
    id: 'rainforest-echo',
    title: 'Rainforest Echo',
    artist: 'Kira Sato',
    genre: 'Ambient',
    mood: 'Peaceful',
    summary: 'Soft acoustic plucks, lush green textures, and wide stereo breathing room.',
    bpm: 72,
    energy: 0.28,
    valence: 0.58,
    duration: 248,
    primary: 0x10b981,
    secondary: 0x0f766e,
    tertiary: 0x84cc16,
    chordHz: [130.81, 196.0, 246.94, 293.66],
  },
  {
    id: 'velvet-gold',
    title: 'Velvet Gold',
    artist: 'Loom Quartet',
    genre: 'Lo-Fi Jazz',
    mood: 'Warm',
    summary: 'Dusty Rhodes chords, mellow upright bass, and laid-back late-evening swing.',
    bpm: 84,
    energy: 0.38,
    valence: 0.72,
    duration: 182,
    primary: 0xf59e0b,
    secondary: 0xd97706,
    tertiary: 0xfde047,
    chordHz: [174.61, 220.0, 261.63, 329.63],
  },
  {
    id: 'neon-pulse',
    title: 'Neon Pulse',
    artist: 'Vespera',
    genre: 'Synthwave',
    mood: 'Electric',
    summary: 'Bright retro arpeggios, tight snare hits, and vibrant magenta sheen.',
    bpm: 118,
    energy: 0.79,
    valence: 0.64,
    duration: 205,
    primary: 0xc026d3,
    secondary: 0x7c3aed,
    tertiary: 0xf43f5e,
    chordHz: [196.0, 246.94, 293.66, 369.99],
  },
];

export function buildSongBackdropCss(song: SongOverview): string {
  const c1 = hex(song.primary);
  const c2 = hex(song.secondary);
  const c3 = hex(song.tertiary);
  return `radial-gradient(circle at 16% 20%,${c1} 0,transparent 46%),radial-gradient(circle at 86% 26%,${c2} 0,transparent 42%),radial-gradient(circle at 68% 88%,${c3} 0,transparent 48%),radial-gradient(circle at 14% 84%,${c2}88 0,transparent 40%),#09090d`;
}

export function buildCoverGradient(song: SongOverview): string {
  return `radial-gradient(circle at 22% 20%,${hex(song.tertiary)} 0,transparent 55%),linear-gradient(135deg,${hex(song.primary)},${hex(song.secondary)})`;
}

export function formatTimeSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function colorFromSpectrum(bass: number, mid: number, treble: number, fallback: number): number {
  const sum = bass + mid + treble;
  if (sum < 0.08) return fallback;
  // Blend warm red/orange for bass, emerald/teal for mids, electric blue/violet for treble
  const wb = bass / sum;
  const wm = mid / sum;
  const wt = treble / sum;
  const r = wb * 239 + wm * 24 + wt * 139;
  const g = wb * 72 + wm * 195 + wt * 92;
  const b = wb * 68 + wm * 155 + wt * 246;
  return intOf(r, g, b);
}

export function moodFromSpectrum(bass: number, mid: number, treble: number): {
  mood: string;
  energy: number;
  summary: string;
} {
  const energy = Math.min(1, Math.max(0, (bass * 0.45 + mid * 0.35 + treble * 0.2) * 1.4));
  if (energy > 0.72) {
    return {
      mood: bass > treble ? 'Driving' : 'Bright',
      energy,
      summary: bass > treble ? 'Heavy low-end punch with high overall intensity.' : 'Crisp upper harmonics and vibrant live energy.',
    };
  }
  if (energy > 0.42) {
    return {
      mood: mid >= bass ? 'Balanced' : 'Warm',
      energy,
      summary: 'Smooth midrange presence with steady rhythmic pulse.',
    };
  }
  return {
    mood: 'Calm',
    energy,
    summary: 'Soft dynamics and relaxed low-volume atmosphere.',
  };
}

export function extractColorsFromImage(imgUrl: string): Promise<{
  primary: number;
  secondary: number;
  tertiary: number;
  mood: string;
  summary: string;
}> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = 40;
      const cv = document.createElement('canvas');
      cv.width = size;
      cv.height = size;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        resolve({
          primary: 0x3b82f6,
          secondary: 0x1d4ed8,
          tertiary: 0x06b6d4,
          mood: 'Custom',
          summary: 'Colors derived from uploaded artwork.',
        });
        return;
      }
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;

      // Bucket hues (12 buckets x 30 deg) weighted by chroma & brightness
      const buckets: Array<{ w: number; r: number; g: number; b: number }> = Array.from({ length: 12 }, () => ({
        w: 0,
        r: 0,
        g: 0,
        b: 0,
      }));
      let avgL = 0;
      let count = 0;

      for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3];
        if (a < 180) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const c = intOf(r, g, b);
        const [L, C, h] = rgbToOklch(c);
        avgL += L;
        count++;
        if (L < 0.14 || L > 0.94) continue;
        const weight = 0.05 + C * 6;
        const idx = Math.floor(h / 30) % 12;
        buckets[idx].w += weight;
        buckets[idx].r += r * weight;
        buckets[idx].g += g * weight;
        buckets[idx].b += b * weight;
      }

      const ranked = buckets
        .filter((bk) => bk.w > 0)
        .sort((x, y) => y.w - x.w)
        .map((bk) => intOf(bk.r / bk.w, bk.g / bk.w, bk.b / bk.w));

      const primary = ranked[0] ?? 0x3b82f6;
      const secondary = ranked[1] ?? blendDark(primary);
      const tertiary = ranked[2] ?? blendLight(primary);
      const meanL = count ? avgL / count : 0.5;
      const [, pChroma, pHue] = rgbToOklch(primary);

      const toneDesc =
        pHue < 45 || pHue >= 330
          ? 'warm crimson'
          : pHue < 95
            ? 'golden amber'
            : pHue < 175
              ? 'emerald green'
              : pHue < 255
                ? 'cool blue'
                : 'violet magenta';

      const mood = meanL > 0.68 ? 'Bright' : meanL < 0.35 ? 'Moody' : pChroma > 0.12 ? 'Vibrant' : 'Mellow';
      resolve({
        primary,
        secondary,
        tertiary,
        mood,
        summary: `${mood} artwork palette with dominant ${toneDesc} tones.`,
      });
    };
    img.onerror = () => {
      resolve({
        primary: 0x3b82f6,
        secondary: 0x1d4ed8,
        tertiary: 0x06b6d4,
        mood: 'Custom',
        summary: 'Unable to read image pixels; using default blue tone.',
      });
    };
    img.src = imgUrl;
  });
}

function blendDark(c: number): number {
  const [r, g, b] = rgbOf(c);
  return intOf(r * 0.55, g * 0.55, b * 0.65);
}

function blendLight(c: number): number {
  const [r, g, b] = rgbOf(c);
  return intOf(Math.min(255, r * 1.15 + 24), Math.min(255, g * 1.15 + 24), Math.min(255, b * 1.15 + 32));
}

// Gentle Web Audio preview engine for built-in songs so Play drives real sound & live bars.
class SongPreviewSynth {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private oscs: OscillatorNode[] = [];
  private lfo: number | null = null;
  private data: Uint8Array<ArrayBuffer> | null = null;

  start(chordHz: number[], bpm: number) {
    this.stop();
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      filter.type = 'lowpass';
      filter.frequency.value = 680;
      master.gain.value = 0.04;

      filter.connect(master);
      master.connect(analyser);
      analyser.connect(ctx.destination);

      const oscs = chordHz.map((hz, i) => {
        const o = ctx.createOscillator();
        o.type = i === 0 ? 'triangle' : 'sine';
        o.frequency.value = hz;
        const g = ctx.createGain();
        g.gain.value = i === 0 ? 0.45 : 0.22;
        o.connect(g);
        g.connect(filter);
        o.start();
        return o;
      });

      this.ctx = ctx;
      this.gain = master;
      this.analyser = analyser;
      this.oscs = oscs;
      this.data = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

      // Gentle rhythmic filter pulse aligned with track BPM
      const beatMs = Math.max(250, Math.round(60000 / Math.max(60, bpm)));
      let high = false;
      this.lfo = window.setInterval(() => {
        if (!this.ctx) return;
        high = !high;
        const now = this.ctx.currentTime;
        filter.frequency.cancelScheduledValues(now);
        filter.frequency.setTargetAtTime(high ? 980 : 480, now, 0.14);
        master.gain.setTargetAtTime(high ? 0.052 : 0.03, now, 0.14);
      }, beatMs);
    } catch {
      // Ignore autoplay errors
    }
  }

  sample(): { bass: number; mid: number; treble: number; bars: number[] } {
    if (!this.analyser || !this.data) return { bass: 0, mid: 0, treble: 0, bars: [0.2, 0.35, 0.5, 0.3, 0.45, 0.25] };
    this.analyser.getByteFrequencyData(this.data);
    const n = this.data.length;
    const avg = (a: number, b: number) => {
      let s = 0;
      const end = Math.min(n, b);
      for (let i = a; i < end; i++) s += this.data![i];
      return end > a ? s / ((end - a) * 255) : 0;
    };
    const bass = Math.min(1, avg(0, 4) * 1.4);
    const mid = Math.min(1, avg(4, 12) * 1.8);
    const treble = Math.min(1, avg(12, 24) * 2.4);
    const bars = [
      avg(0, 2),
      avg(2, 5),
      avg(5, 8),
      avg(8, 12),
      avg(12, 16),
      avg(16, 22),
    ].map((v) => Math.max(0.14, Math.min(1, v * 1.8)));
    return { bass, mid, treble, bars };
  }

  stop() {
    if (this.lfo != null) {
      window.clearInterval(this.lfo);
      this.lfo = null;
    }
    this.oscs.forEach((o) => {
      try {
        o.stop();
      } catch {
        // Ignore already stopped
      }
    });
    this.oscs = [];
    if (this.gain) {
      this.gain.disconnect();
      this.gain = null;
    }
    if (this.ctx) {
      const c = this.ctx;
      this.ctx = null;
      this.analyser = null;
      c.close().catch(() => {});
    }
  }
}

export const songSynth = new SongPreviewSynth();
