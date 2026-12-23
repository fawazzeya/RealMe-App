import { I, BIG } from './icons';

const DPR = typeof window !== 'undefined' ? Math.max(1, window.devicePixelRatio || 1) : 1;
const pitchPx = (dp: number) => Math.max(2, Math.round(dp * DPR)) / DPR;

export const PITCH = pitchPx(2.6);
export const ICON_PITCH = pitchPx(1.2);
const SOLID_MIN = 90;
const MIN_ALPHA = 50;

let cv: HTMLCanvasElement | null = null;
let cx: CanvasRenderingContext2D | null = null;

function ensureCanvas(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!cv) {
    cv = document.createElement('canvas');
    cx = cv.getContext('2d', { willReadFrequently: true });
  }
  return cx;
}

function raster(cols: number, rows: number, draw: (c: CanvasRenderingContext2D) => void): Uint8ClampedArray {
  const ctx = ensureCanvas();
  if (!ctx || !cv) return new Uint8ClampedArray(cols * rows * 4);
  cv.width = cols;
  cv.height = rows;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cols, rows);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#fff';
  draw(ctx);
  return ctx.getImageData(0, 0, cols, rows).data;
}

export function dotsSvg(
  cells: Array<[number, number, string?]>,
  cols: number,
  rows: number,
  pitch: number,
  cls = ''
): string {
  let s = '';
  for (const [x, y, o] of cells) {
    s += `<circle cx="${((x + 0.5) * pitch).toFixed(2)}" cy="${((y + 0.5) * pitch).toFixed(2)}" r="${(pitch * 0.42).toFixed(2)}"${o != null ? ` class="${o}"` : ''}/>`;
  }
  const w = (cols * pitch).toFixed(2);
  const h = (rows * pitch).toFixed(2);
  return `<svg class="dz ${cls}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="currentColor" aria-hidden="true">${s}</svg>`;
}

function lit(data: Uint8ClampedArray, cols: number, rows: number, min: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (data[(y * cols + x) * 4 + 3] >= min) out.push([x, y]);
    }
  }
  return out;
}

export function boxDots(w: number, h: number, r: number): string {
  const cols = Math.floor(w / PITCH);
  const rows = Math.floor(h / PITCH);
  if (cols < 2 || rows < 2) return '';
  const rr = Math.max(0, r / PITCH);
  const d = raster(cols, rows, (c) => {
    c.beginPath();
    c.roundRect(0, 0, cols, rows, Math.min(rr, cols / 2, rows / 2));
    c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.roundRect(1, 1, cols - 2, rows - 2, Math.max(0, Math.min(rr - 1, (cols - 2) / 2, (rows - 2) / 2)));
    c.fill();
    c.globalCompositeOperation = 'source-over';
  });
  return dotsSvg(lit(d, cols, rows, SOLID_MIN), cols, rows, PITCH, '');
}

const seg = (px: number, py: number, ax: number, ay: number, bx: number, by: number, t?: number[]) => {
  const dx = bx - ax;
  const dy = by - ay;
  const u = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  if (t) t[0] = u;
  return Math.hypot(px - (ax + u * dx), py - (ay + u * dy));
};

type PatternDef = [number, number, (x: number, y: number) => boolean];

const strokes = (r: number, ...ss: Array<[number, number, number, number]>): PatternDef => [
  15,
  15,
  (x, y) => ss.some((s) => seg(x + 0.5, y + 0.5, s[0], s[1], s[2], s[3]) <= r),
];

const bm = (r: string[]): PatternDef => [r[0].length, r.length, (x, y) => r[y][x] === '#'];

const HAND: Record<string, PatternDef> = {
  battery: bm(['.........', '.........', '########.', '#......#.', '#.####.##', '#.####.##', '#......#.', '########.', '.........']),
  palette: bm(['..#####..', '.#.....#.', '#..#....#', '#......#.', '#.#.....#', '#.....#.#', '.#.....#.', '..#####..', '.........']),
  off: bm(['..#####..', '.#.....#.', '#.#.....#', '#..#....#', '#...#...#', '#....#..#', '#.....#.#', '.#.....#.', '..#####..']),
  anc: bm(['..#####..', '.#.....#.', '#..###..#', '#.#...#.#', '#.#.#.#.#', '#.#...#.#', '#..###..#', '.#.....#.', '..#####..']),
  adaptive: bm(['....#....', '....#....', '...#.#...', '..#...#..', '###...###', '..#...#..', '...#.#...', '....#....', '....#....']),
  transp: bm(['....#....', '....#....', '..#.#.#..', '..#.#.#..', '#.#.#.#.#', '..#.#.#..', '..#.#.#..', '....#....', '....#....']),
  low: bm(['.........', '.........', '..#####..', '..#...#..', '..#.#.#..', '..#...#..', '..#####..', '.........', '.........']),
  high: bm(['..#####..', '.#######.', '##.....##', '##.###.##', '##.###.##', '##.###.##', '##.....##', '.#######.', '..#####..']),
  smart: bm(['..#####.#', '.#.....#.', '#..###..#', '#.#...#.#', '#.#.#.#.#', '#.#...#.#', '#..###..#', '.#.....#.', '..#####..']),
  bolt: bm(['....###..', '...##....', '..##.....', '.#####...', '...##....', '..##.....', '.##......', '..#......', '.........']),
  hires: bm(['.........', '######..#', '........#', '####....#', '........#', '##......#', '........#', '........#', '.........']),
  spatial: bm(['.#######.', '#.......#', '...###...', '..#...#..', '.........', '....#....', '...###...', '...#.#...', '...#.#...']),
  hearing: bm(['..####...', '.#....#..', '#..##..#.', '#.#..#.#.', '#.#..#.#.', '#..#.#.#.', '.....##..', '...#.....', '...##....']),
  eq: bm(['.........', '.........', '....#....', '....#....', '..#.#.#..', '..#.#.#..', '#.#.#.#.#', '#.#.#.#.#', '#.#.#.#.#']),
  devices: bm(['#######..', '#.....#..', '#.....###', '#.....#.#', '#######.#', '..###...#', '..###..##', '..###....', '.........']),
  gesture: bm(['...##....', '...##....', '...##....', '...##.##.', '...######', '#..######', '.########', '.#######.', '..#####..']),
  earbud: bm(['..####...', '.######..', '.######..', '.######..', '..####...', '...###...', '...###...', '...###...', '....##...']),
  find: bm(['..#####..', '.#######.', '##.###.##', '##.###.##', '.#######.', '..#####..', '...###...', '....#....', '.........']),
  power: bm(['....#....', '..#.#.#..', '.#..#..#.', '#...#...#', '#.......#', '#.......#', '.#.....#.', '..#####..', '.........']),
  dev: bm(['.........', '#........', '.#.......', '..#......', '.#.......', '#........', '.....####', '.........', '.........']),
  info: bm(['..#####..', '.#.....#.', '#...#...#', '#.......#', '#...#...#', '#...#...#', '#...#...#', '.#.....#.', '..#####..']),
  chev: bm(['.........', '..#......', '...#.....', '....#....', '.....#...', '....#....', '...#.....', '..#......', '.........']),
  back: bm(['.........', '....#....', '...#.....', '..#......', '.#######.', '..#......', '...#.....', '....#....', '.........']),
  plus: bm(['.........', '....#....', '....#....', '....#....', '.#######.', '....#....', '....#....', '....#....', '.........']),
  update: bm(['....#....', '....#....', '....#....', '..#.#.#..', '...###...', '....#....', '.........', '#########', '.........']),
  language: bm(['..#####..', '.#..#..#.', '#...#...#', '#########', '#...#...#', '#...#...#', '.#..#..#.', '..#####..', '.........']),
  chat: bm(['.........', '#########', '#.......#', '#.......#', '#.......#', '#########', '..#......', '.#.......', '.........']),
  warn: bm(['....#....', '...#.#...', '...#.#...', '..#.#.#..', '..#.#.#..', '.#..#..#.', '.#.....#.', '#########', '.........']),
  volume: bm(['.........', '...#.....', '..##..#..', '.###...#.', '####...#.', '.###...#.', '..##..#..', '...#.....', '.........']),
  shield: bm(['.#######.', '#.......#', '#.......#', '#.......#', '.#.....#.', '.#.....#.', '..#...#..', '...#.#...', '....#....']),
  connectMode: bm(['....###..', '.......#.', '.#......#', '..#.....#', '####....#', '..#.....#', '.#......#', '.......#.', '....###..']),
  popup: bm(['.........', '.#######.', '#.......#', '#.#####.#', '#.......#', '#.###...#', '#.......#', '.#######.', '.........']),
  beta: bm(['..#####..', '...#.#...', '...#.#...', '..#...#..', '.#.....#.', '#.......#', '#.#####.#', '#.......#', '.#######.']),
  reset: bm(['..#####..', '.#.....#.', '#.....###', '#......#.', '#........', '#.......#', '#.......#', '.#.....#.', '..#####..']),
  eye: bm(['.........', '.........', '..#####..', '.#.....#.', '#..###..#', '.#.....#.', '..#####..', '.........', '.........']),
  eyeOff: bm(['.........', '.#.......', '..#####..', '.#.#...#.', '#...#...#', '.#...#.#.', '..#####..', '.......#.', '.........']),
  test: bm(['.........', '...#.....', '...#.....', '..#.#....', '##..#..##', '....#.#..', '.....#...', '.....#...', '.........']),
};

export const PATTERNS: Record<string, PatternDef> = {
  tap1: [5, 5, (x, y) => { const dx = (x % 6) - 2, dy = y - 2; return x % 6 < 5 && dx * dx + dy * dy <= 6; }],
  tap2: [11, 5, (x, y) => { const dx = (x % 6) - 2, dy = y - 2; return x % 6 < 5 && dx * dx + dy * dy <= 6; }],
  tap3: [17, 5, (x, y) => { const dx = (x % 6) - 2, dy = y - 2; return x % 6 < 5 && dx * dx + dy * dy <= 6; }],
  hold: [15, 15, (x, y) => { const d = Math.hypot(x - 7, y - 7); return d <= 2.3 || (d >= 5.6 && d <= 7.2); }],
  close: strokes(1.0, [2.5, 2.5, 12.5, 12.5], [12.5, 2.5, 2.5, 12.5]),
  check: strokes(0.8, [2.5, 8, 6, 11.5], [6, 11.5, 12.5, 4]),
  pencil: [15, 15, (x, y) => { const t = [0]; const d = seg(x + 0.5, y + 0.5, 2.5, 12.5, 12, 3, t); return d <= 0.5 + 1.4 * t[0]; }],
  del: [15, 15, (x, y) => (y === 1 ? x >= 5 && x <= 9 : y === 2 ? x === 5 || x === 9 : y === 3 || y === 4 ? x >= 1 && x <= 13 : y >= 6 && y <= 13 ? x >= 2 && x <= 12 : false)],
  cog: [17, 17, (x, y) => { const dx = x - 8, dy = y - 8, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + Math.PI / 2, off = Math.abs(a - Math.round(a / (Math.PI / 3)) * (Math.PI / 3)); return (d >= 3.6 && d <= 5.9) || (d >= 5.5 && d <= 8.4 && off <= 0.27); }],
  x: strokes(1.0, [2.5, 2.5, 12.5, 12.5], [12.5, 2.5, 2.5, 12.5]),
  min: [15, 15, (x, y) => y === 7 && x >= 3 && x <= 11],
  max: [15, 15, (x, y) => x >= 3 && x <= 11 && y >= 3 && y <= 11 && (x === 3 || x === 11 || y === 3 || y === 11)],
  expand: [9, 9, (x, y) => ['.....####', '.......##', '......#.#', '.....#..#', '.........', '#..#.....', '#.#......', '##.......', '####.....'][y][x] === '#'],
  ...HAND,
};

export function patternDots(key: string, size: number): string {
  const def = PATTERNS[key];
  if (!def) return '';
  const [cols, rows, f] = def;
  const cells: Array<[number, number]> = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (f(x, y)) cells.push([x, y]);
    }
  }
  const p = HAND[key]
    ? Math.max(2, Math.round((size / Math.max(cols, rows)) * DPR)) / DPR
    : Math.min(ICON_PITCH * Math.max(1, size / 24), (size / Math.max(cols, rows)) * 1.15);
  return dotsSvg(cells, cols, rows, p);
}

const iconCache = new Map<string, Promise<string>>();

export function iconDots(key: string, w: number, h: number): Promise<string> {
  const id = `${key}|${w}x${h}`;
  const cached = iconCache.get(id);
  if (cached) return cached;
  const pr = new Promise<string>((res) => {
    const big = BIG[key];
    const vb = big ? big[0] : '0 0 24 24';
    const body = big ? big[1] : I[key];
    if (!body) {
      res('');
      return;
    }
    const scale = Math.max(1, h / 24);
    const pitch = ICON_PITCH * scale;
    const cols = Math.max(1, Math.round(w / pitch));
    const rows = Math.max(1, Math.round(h / pitch));
    const img = new Image();
    img.onload = () => {
      const d = raster(cols, rows, (c) => c.drawImage(img, 0, 0, cols, rows));
      res(dotsSvg(lit(d, cols, rows, SOLID_MIN), cols, rows, pitch));
    };
    img.onerror = () => res('');
    img.src =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${cols}" height="${rows}" preserveAspectRatio="xMidYMid meet">${body}</svg>`);
  });
  iconCache.set(id, pr);
  return pr;
}

export function ringDots(size: number, pct: number): string {
  const cols = Math.floor(size / PITCH);
  if (cols < 4) return '';
  const c0 = cols / 2;
  const R = c0 - 1.6;
  const lw = 2.6;
  const tr = raster(cols, cols, (c) => {
    c.lineWidth = lw;
    c.beginPath();
    c.arc(c0, c0, R, 0, Math.PI * 2);
    c.stroke();
  });
  const trl = lit(tr, cols, cols, MIN_ALPHA * 2);
  const fl = raster(cols, cols, (c) => {
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(c0, c0, R, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * pct) / 100);
    c.stroke();
  });
  const on = new Set(lit(fl, cols, cols, MIN_ALPHA * 2).map(([x, y]) => `${x},${y}`));
  return dotsSvg(
    trl.map(([x, y]) => [x, y, on.has(`${x},${y}`) ? undefined : 'tr']),
    cols,
    cols,
    PITCH
  );
}

export function swDots(w: number, h: number): { track: string; knob: string; kx: number } {
  const cols = Math.floor(w / PITCH);
  const rows = Math.floor(h / PITCH);
  const t = raster(cols, rows, (c) => {
    c.beginPath();
    c.roundRect(0, 0, cols, rows, rows / 2);
    c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.roundRect(1, 1, cols - 2, rows - 2, (rows - 2) / 2);
    c.fill();
    c.globalCompositeOperation = 'source-over';
  });
  const n = Math.max(1, rows - 2);
  const m = (n - 1) / 2;
  const disc: Array<[number, number]> = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if ((x - m) ** 2 + (y - m) ** 2 <= (n * n) / 4) disc.push([x + 1, y + 1]);
    }
  }
  return {
    track: dotsSvg(lit(t, cols, rows, SOLID_MIN), cols, rows, PITCH, 'trk'),
    knob: dotsSvg(disc, n + 2, n + 2, PITCH, 'knb'),
    kx: (cols - n - 2) * PITCH,
  };
}

export function knobDataUri(color: string): string {
  const ring = ['..#####..', '.#.....#.', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '.#.....#.', '..#####..'];
  const cells: Array<[number, number]> = [];
  ring.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') cells.push([x, y]); }));
  const svg = dotsSvg(cells, 9, 9, 3)
    .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
    .replace('fill="currentColor"', `fill="${color}"`);
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

const BOXSEL = '.card,.group,.btn,.chip,.qt,.seg .ind,.dlg,.lg,.lang,.tok,.navind,.optind';

let ro: ResizeObserver | null = null;
let currentStyle = 'glass';

function drawBox(el: HTMLElement) {
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  if (!w || !h) return;
  const key = `${w}x${h}`;
  if ((el as any)._dzk === key) return;
  (el as any)._dzk = key;
  const r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
  let o = el.querySelector(':scope > .dzb') as HTMLElement | null;
  if (!o) {
    o = document.createElement('span');
    o.className = 'dzb';
    el.prepend(o);
  }
  o.innerHTML = boxDots(w, h, r);
  const sv = o.firstChild as HTMLElement | null;
  if (sv) {
    o.style.width = `${w}px`;
    o.style.height = `${h}px`;
    sv.classList.add('dzb-s');
  }
}

export function setDotStyle(style: string) {
  currentStyle = style;
  document.documentElement.style.setProperty('--dp', `${PITCH}px`);
  document.documentElement.style.setProperty('--dr', `${(PITCH * 0.42).toFixed(2)}px`);
}

export function pixelize(root: ParentNode | null, style: string) {
  currentStyle = style;
  if (!root || style !== 'pixel') return;
  if (!ro && typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver((es) => {
      if (currentStyle !== 'pixel') return;
      for (const e of es) drawBox(e.target as HTMLElement);
    });
  }
  root.querySelectorAll(BOXSEL).forEach((node) => {
    const el = node as HTMLElement;
    if (ro && !(el as any)._ro) {
      ro.observe(el);
      (el as any)._ro = 1;
    }
    (el as any)._dzk = null;
    drawBox(el);
  });
  root.querySelectorAll('.ic[data-ic]').forEach((node) => {
    const el = node as HTMLElement;
    const k = el.dataset.ic;
    if (!k) return;
    const w = el.clientWidth || 20;
    const h = el.clientHeight || 20;
    if (!w) return;
    const id = `${k}${w}x${h}`;
    if ((el as any)._dz === id) return;
    (el as any)._dz = id;
    const put = (svg: string) => {
      if (!svg) return;
      el.querySelector(':scope > .dz')?.remove();
      el.insertAdjacentHTML('beforeend', svg);
      el.classList.add('dotted');
    };
    if (PATTERNS[k] && (!HAND[k] || Math.min(w, h) >= 24)) {
      put(patternDots(k, Math.min(w, h)));
    } else if (!PATTERNS[k] && Math.min(w, h) >= 40) {
      iconDots(k, w, h).then(put);
    }
  });
  root.querySelectorAll('.ring').forEach((node) => {
    const el = node as HTMLElement;
    const s = el.clientWidth;
    const pct = Number(el.dataset.pct || 0);
    const g = el.dataset.g || 'budL';
    const id = `${s}:${pct}:${g}`;
    if (!s || (el as any)._dz === id) return;
    (el as any)._dz = id;
    el.querySelector(':scope > .dz')?.remove();
    el.insertAdjacentHTML('beforeend', ringDots(s, pct));
    const gw = s * (g === 'case' ? 0.48 : g === 'neck' ? 0.52 : 0.3);
    const gh = s * (g === 'case' ? 0.39 : g === 'neck' ? 0.49 : 0.46);
    iconDots(g, Math.round(gw), Math.round(gh)).then((svg) => {
      if (!svg) return;
      const box = document.createElement('span');
      box.className = `ic glyph ${g === 'case' || g === 'neck' ? 'case' : ''}`;
      box.style.cssText = `position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:${gw}px;height:${gh}px`;
      box.innerHTML = svg;
      el.querySelector(':scope > .ic.glyph')?.remove();
      el.appendChild(box);
    });
  });
  root.querySelectorAll('.sw').forEach((node) => {
    const el = node as HTMLElement;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const id = `${w}x${h}`;
    if (!w || (el as any)._dz === id) return;
    (el as any)._dz = id;
    el.querySelectorAll(':scope > .dz').forEach((x) => x.remove());
    const d = swDots(w, h);
    el.insertAdjacentHTML('beforeend', d.track + d.knob);
    el.style.setProperty('--kx', `${d.kx}px`);
  });
}
