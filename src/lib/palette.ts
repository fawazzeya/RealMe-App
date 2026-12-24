import { knobDataUri } from './dotArt';

export interface PaletteTokens {
  bg: number;
  card: number;
  accent: number;
  text: number;
  text2: number;
  outline: number;
}

export interface PalettePreset extends PaletteTokens {
  id: string;
  name: string;
}

export interface ActivePalette extends PaletteTokens {
  id: string;
  isLight: boolean;
}

export const rgbOf = (c: number): [number, number, number] => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
export const intOf = (r: number, g: number, b: number) =>
  ((Math.round(r) & 255) << 16) | ((Math.round(g) & 255) << 8) | (Math.round(b) & 255);
export const hex = (c: number) => '#' + (c >>> 0).toString(16).padStart(6, '0').slice(-6);
export const blend = (a: number, b: number, t: number) => {
  const A = rgbOf(a);
  const B = rgbOf(b);
  return intOf(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
};
export const rgba = (c: number, a: number) => {
  const [r, g, b] = rgbOf(c);
  return `rgba(${r},${g},${b},${a})`;
};
export const lum = (c: number) =>
  rgbOf(c)
    .map((v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    })
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contrast = (a: number, b: number) => {
  const x = lum(a);
  const y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

const toLin = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const toSrgb = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);

export function rgbToOklch(c: number): [number, number, number] {
  const [r, g, b] = rgbOf(c).map((v) => toLin(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

function oklchToRgb(L: number, C: number, h: number): [number, number, number] {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function tone(T: number, h: number, c: number): number {
  const Y = T > 8 ? ((T + 16) / 116) ** 3 : T / 903.3;
  const L = Math.cbrt(Y);
  let rgb: [number, number, number] = [0, 0, 0];
  for (let k = c; k >= 0; k -= 0.004) {
    rgb = oklchToRgb(L, k, h);
    if (rgb.every((v) => v >= -0.0005 && v <= 1.0005)) break;
  }
  return intOf(...(rgb.map((v) => Math.min(1, Math.max(0, toSrgb(v))) * 255) as [number, number, number]));
}

const SHADE: Record<number, number> = { 10: 99, 50: 95, 100: 90, 200: 80, 500: 50, 600: 40, 700: 30, 800: 20, 900: 10 };

export function tonal(seed: number) {
  const [, C, h] = rgbToOklch(seed);
  const a1 = Math.min(0.13, Math.max(0.02, C));
  const n1 = Math.min(0.012, C * 0.12);
  const n2 = Math.min(0.024, C * 0.24);
  const f = (c: number) => (s: number) => tone(SHADE[s], h, c);
  return { a1: f(a1), n1: f(n1), n2: f(n2) };
}

export const BUILTIN: Record<'oled' | 'dark' | 'white', { name: string } & PaletteTokens> = {
  oled: { name: 'OLED Black', bg: 0x000000, card: 0x141416, accent: 0xffc915, text: 0xffffff, text2: 0x9b9ba3, outline: 0x26262a },
  dark: { name: 'Classic Dark', bg: 0x121214, card: 0x1c1c20, accent: 0xffc915, text: 0xffffff, text2: 0xa0a0a8, outline: 0x2d2d34 },
  white: { name: 'Light', bg: 0xf6f7f9, card: 0xffffff, accent: 0xffc915, text: 0x141414, text2: 0x6b7280, outline: 0xe5e7eb },
};

export function wallpaperTokens(id: 'oled' | 'dark' | 'white', seed: number): PaletteTokens {
  const { a1, n1, n2 } = tonal(seed);
  if (id === 'white') return { bg: n2(50), card: n1(10), accent: a1(600), text: n1(900), text2: n2(700), outline: n2(200) };
  if (id === 'dark') return { bg: n1(900), card: n1(800), accent: a1(200), text: n1(50), text2: n2(200), outline: n2(700) };
  return { bg: 0, card: 0, accent: a1(200), text: n1(50), text2: n2(200), outline: n2(800) };
}

export const GLASS_BGS: Array<{ id: string; name: string; blobs: number[] | null }> = [
  { id: 'midnight', name: 'Midnight', blobs: [0x4a6dff, 0xc27bff, 0xff9d6b, 0x27d0c4] },
  { id: 'aurora', name: 'Aurora', blobs: [0x2bd99b, 0x3b82f6, 0x8b5cf6, 0x22d3ee] },
  { id: 'sunset', name: 'Sunset', blobs: [0xff6b6b, 0xffa94d, 0xc2410c, 0xec4899] },
  { id: 'ocean', name: 'Ocean', blobs: [0x0ea5e9, 0x1d4ed8, 0x14b8a6, 0x38bdf8] },
  { id: 'accent', name: 'Accent', blobs: null },
  { id: 'black', name: 'Black', blobs: null },
  { id: 'none', name: 'None', blobs: null },
];

export const QUICK_COLORS = [0xffc915, 0xd71920, 0x10b981, 0x0a84ff, 0xbf5af2];

export const WALLS = [
  {
    name: 'Bloom',
    seed: 0x4a5fd8,
    css: 'radial-gradient(circle at 18% 22%,#3b4fd8 0,transparent 42%),radial-gradient(circle at 85% 30%,#c2410c 0,transparent 38%),radial-gradient(circle at 70% 85%,#7c3aed 0,transparent 45%),radial-gradient(circle at 15% 80%,#0f766e 0,transparent 40%),#0b0d14',
  },
  {
    name: 'Fjord',
    seed: 0x0e7490,
    css: 'radial-gradient(circle at 80% 15%,#0e7490 0,transparent 45%),radial-gradient(circle at 15% 60%,#1d4ed8 0,transparent 45%),radial-gradient(circle at 60% 95%,#155e75 0,transparent 45%),#06121a',
  },
  {
    name: 'Ember',
    seed: 0xc2410c,
    css: 'radial-gradient(circle at 25% 30%,#c2410c 0,transparent 45%),radial-gradient(circle at 80% 70%,#9f1239 0,transparent 45%),radial-gradient(circle at 60% 10%,#b45309 0,transparent 35%),#120806',
  },
  {
    name: 'Grove',
    seed: 0x3f8f3a,
    css: 'radial-gradient(circle at 20% 70%,#15803d 0,transparent 45%),radial-gradient(circle at 80% 25%,#65a30d 0,transparent 40%),radial-gradient(circle at 55% 95%,#0f766e 0,transparent 40%),#07110a',
  },
  {
    name: 'Stone',
    seed: 0x6b6b73,
    css: 'radial-gradient(circle at 30% 30%,#52525b 0,transparent 45%),radial-gradient(circle at 75% 75%,#3f3f46 0,transparent 45%),#0c0c0e',
  },
];

export function hsvOf(c: number): [number, number, number] {
  const [r, g, b] = rgbOf(c).map((v) => v / 255);
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const d = mx - mn;
  let h = 0;
  if (d) {
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, mx ? d / mx : 0, mx];
}

export function fromHsv(h: number, s: number, v: number): number {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return intOf(f(5) * 255, f(3) * 255, f(1) * 255);
}

export const TOKEN_META: Array<[keyof PaletteTokens, string]> = [
  ['bg', 'Background'],
  ['card', 'Card'],
  ['accent', 'Accent'],
  ['text', 'Text'],
  ['text2', 'Secondary text'],
  ['outline', 'Outline'],
];

export function resolvePalette(opts: {
  colorMode: 'wallpaper' | 'accent' | 'palette' | 'song';
  theme: 'oled' | 'dark' | 'white';
  auto: boolean;
  autoDark: 'oled' | 'dark';
  sysLight: boolean;
  accent: number | null;
  presets: PalettePreset[];
  activePreset: string | null;
  wall: number;
  songSeed?: number | null;
}): ActivePalette {
  const id: 'oled' | 'dark' | 'white' = opts.auto ? (opts.sysLight ? 'white' : opts.autoDark) : opts.theme;
  const seed =
    opts.colorMode === 'song' && opts.songSeed != null
      ? opts.songSeed
      : (WALLS[opts.wall]?.seed ?? WALLS[0].seed);
  const pr = opts.colorMode === 'palette' ? opts.presets.find((x) => x.id === opts.activePreset) : null;
  let p: PaletteTokens;
  let finalId: string = id;
  if (pr) {
    p = { bg: pr.bg, card: pr.card, accent: pr.accent, text: pr.text, text2: pr.text2, outline: pr.outline };
    finalId = lum(p.bg) > 0.5 ? 'white' : 'oled';
  } else if (opts.colorMode === 'wallpaper' || opts.colorMode === 'song') {
    p = wallpaperTokens(id, seed);
    if (opts.colorMode === 'song' && opts.songSeed != null) {
      // Keep the song's vivid hue as accent while preserving contrast
      const baseAccent = opts.songSeed;
      p.accent = id === 'white' ? blend(baseAccent, 0x000000, 0.18) : blend(baseAccent, 0xffffff, 0.1);
    }
  } else {
    p = { ...BUILTIN[id] };
    if (opts.accent != null) p.accent = opts.accent;
  }
  return { ...p, id: finalId, isLight: lum(p.bg) > 0.5 };
}

export function applyPalette(
  p: ActivePalette,
  style: 'material' | 'quickbuds' | 'pixel' | 'glass',
  glassBg: string,
  brand: 'oppo' | 'soundcore'
) {
  const root = document.documentElement;
  const st = root.style;
  const set = (k: string, v: string) => st.setProperty(k, v);
  const light = p.isLight;
  const glass = style === 'glass';
  const [lt, dk] = lum(p.text) > lum(p.bg) ? [p.text, p.bg] : [p.bg, p.text];
  const onAccent = contrast(lt, p.accent) >= 3 || contrast(lt, p.accent) >= contrast(dk, p.accent) ? lt : dk;
  const track = light ? blend(p.outline, p.text, 0.14) : blend(p.outline, p.text, 0.06);
  const container =
    style === 'material'
      ? p.card
      : blend(
          blend(p.card, p.text, !light && lum(p.card) < 0.005 ? 0.09 : 0),
          p.accent,
          light ? 0.05 : 0.08
        );

  set('--knob', knobDataUri(hex(p.accent)));
  set('--bg', hex(p.bg));
  set('--card', hex(p.card));
  set('--accent', hex(p.accent));
  set('--track', hex(track));
  set('--thumb-off', light ? hex(p.card) : rgba(p.text, 0.9));
  set('--container', hex(container));
  set('--tray-bg', light ? '#ECEEEF' : '#1E1E22');
  set('--tonal', hex(blend(container, p.accent, light ? 0.22 : 0.24)));
  set('--art-case-top', light ? '#FFFFFF' : '#323238');
  set('--art-case-bot', light ? '#E6E8EC' : '#1A1A1E');
  set('--art-bud-top', light ? '#FFFFFF' : '#F4F4F5');
  set('--art-bud-bot', light ? '#D7DBE2' : '#A1A1AA');
  set('--art-stroke', light ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.12)');
  set('--card-shadow', light ? '0 10px 30px -10px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.03)' : '0 12px 32px -12px rgba(0,0,0,0.45)');

  if (glass) {
    set('--text', light ? '#14152b' : '#ffffff');
    set('--ink', light ? '#14152b' : '#ffffff');
    set('--text2', light ? 'rgba(20,21,43,.7)' : 'rgba(255,255,255,.72)');
    set('--outline', light ? 'rgba(20,21,43,.16)' : 'rgba(255,255,255,.3)');
    const k = glassBg === 'none' ? 0.45 : 0.7;
    set('--g-from', light ? 'rgba(255,255,255,.7)' : `rgba(255,255,255,${((0.15 * k) / 0.7).toFixed(3)})`);
    set('--g-to', light ? 'rgba(255,255,255,.45)' : `rgba(255,255,255,${((0.04 * k) / 0.7 + 0.01).toFixed(3)})`);
    set('--g-rim', light ? 'rgba(20,21,43,.1)' : 'rgba(255,255,255,.3)');
    set('--g-lit', light ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.4)');
    set('--g-sel-from', rgba(p.accent, light ? 0.55 : 0.5));
    set('--g-sel-to', rgba(p.accent, light ? 0.38 : 0.3));
    set('--g-sel-rim', rgba(p.accent, 0.85));
    set('--g-track', light ? 'rgba(20,21,43,.12)' : 'rgba(255,255,255,.18)');
    set('--on-accent', contrast(0xffffff, p.accent) >= 3 ? '#ffffff' : '#14152b');
    const oled = p.id === 'oled';
    const base = light ? 0xf1f3fa : oled ? 0x050509 : 0x1b1d2b;
    const a = light ? [0.34, 0.28, 0.24, 0.26] : oled ? [0.2, 0.14, 0.11, 0.12] : [0.26, 0.19, 0.15, 0.17];
    const bs = hex(base);
    const ch = GLASS_BGS.find((g) => g.id === glassBg) || GLASS_BGS[0];
    let gb: string;
    if (ch.id === 'none') {
      gb = light ? 'rgba(241,243,250,.42)' : oled ? 'rgba(5,5,9,.38)' : 'rgba(27,29,43,.45)';
    } else if (ch.id === 'black') {
      gb = hex(light ? 0xf4f5fa : oled ? 0x000000 : 0x1b1d26);
    } else {
      const c = ch.blobs || [
        p.accent,
        blend(p.accent, 0x4a6dff, 0.5),
        blend(p.accent, 0xff9d6b, 0.5),
        blend(p.accent, 0xffffff, 0.35),
      ];
      const pos = ['12% 18%', '88% 12%', '78% 92%', '8% 95%'];
      gb = c.map((col, i) => `radial-gradient(circle at ${pos[i]},${rgba(col, a[i])} 0,${rgba(col, 0)} 55%)`).join(',') + ',' + bs;
    }
    set('--glass-bg', gb);
    set('--dlg-bg', `linear-gradient(${rgba(base, 0.4)},${rgba(base, 0.4)}),${gb}`);
  } else {
    set('--text', hex(p.text));
    set('--ink', hex(p.text));
    set('--text2', hex(p.text2));
    set('--outline', hex(p.outline));
    set('--on-accent', hex(onAccent));
  }

  root.dataset.style = style;
  root.dataset.glassbg = glassBg;
  root.dataset.light = light ? '1' : '0';
  root.dataset.brand = brand;
}

export function revealThemeChange(ev: { clientX?: number; clientY?: number } | null | undefined, fn: () => void) {
  const reduce = (() => {
    try {
      return matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  })();
  if (reduce || !(document as any).startViewTransition) {
    fn();
    return;
  }
  const x = ev?.clientX ?? window.innerWidth / 2;
  const y = ev?.clientY ?? window.innerHeight / 2;
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const vt = (document as any).startViewTransition(fn);
  vt.ready
    .then(() => {
      const sp = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--speed')) || 1;
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 420 * sp, easing: 'cubic-bezier(.2,0,0,1)', pseudoElement: '::view-transition-new(root)' }
      );
    })
    .catch(() => {});
}
