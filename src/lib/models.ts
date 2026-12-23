import modelsRaw from '../data/models.json';

export interface AncVariantJson {
  mode: number;
  slot?: number;
}

export interface AncModeJson {
  mode: number;
  slot?: number;
  variants?: AncVariantJson[];
  decideByEarDevice?: boolean;
}

export interface RawWhiteListEntry {
  id: string;
  name: string;
  confirmed?: string[];
  knownIssues?: string[];
  codecs?: string[];
  ancModes?: AncModeJson[];
  oneButton?: number;
  bothHold?: number;
  holdMask?: number;
  sharedHold?: number;
  windMode?: number;
  bassEngine?: number;
  bassBands?: number;
  voiceBoost?: number;
  autoVolume?: number;
  gameSoundFx?: number;
  spatialToggle?: number;
  spatialModes?: number[];
  personalAnc?: number;
  hearingScan?: number;
  tripleDevice?: number;
  dualDevice?: string[];
  tapLevel?: number;
  findPhone?: number;
  noFind?: number;
  autoAnswer?: number;
  volumeEnhancer?: number;
  lostReminder?: number;
  hiRes?: number;
  eqKind?: number | null;
  customEqBands?: number[];
  customEqLimit?: number;
  gestures?: Array<{ gesture: number; options?: number; minSelected?: number }>;
  callGestures?: Array<{ gesture: number; options?: number }>;
  fastPair?: number;
}

export interface RawSoundcoreEntry {
  id: string;
  name: string;
}

export type BrandGroup = 'OnePlus' | 'OPPO' | 'realme' | 'DIZO' | 'Soundcore';

export interface ModelEntry {
  id: string;
  name: string;
  brand: BrandGroup;
  isSoundcore: boolean;
  raw?: RawWhiteListEntry;
}

export interface ModelCapabilities {
  isSoundcore: boolean;
  hasAnc: boolean;
  ancModes: boolean[]; // [off, anc, adaptive, transp]
  ancLevels: boolean[]; // [low, med, high, smart]
  hasEq: boolean;
  eqFreqs: number[];
  hasBass: boolean;
  bassThreeBands: boolean;
  hasGame: boolean;
  hasHiRes: boolean;
  hasSpatial: boolean;
  spatialModes: boolean;
  hasWind: boolean;
  hasGolden: boolean;
  hasDual: boolean;
  isTriple: boolean;
  hasWear: boolean;
  hasControls: boolean;
  oneButton: boolean;
  bothHold: boolean;
  hasFind: boolean;
  hasFit: boolean;
  hasTapLevel: boolean;
  hasPersonalAnc: boolean;
  hasAutoVolume: boolean;
  hasVoiceBoost: boolean;
  hasVolumeEnhancer: boolean;
  hasGameSoundFx: boolean;
  hasFindPhone: boolean;
  hasLostReminder: boolean;
  hasAutoAnswer: boolean;
  codecs: string[];
  bestHiResCodec: string | null;
  knownIssues: string[];
}

const data = modelsRaw as {
  soundcore: RawSoundcoreEntry[];
  whiteList: RawWhiteListEntry[];
};

function inferBrand(name: string): BrandGroup {
  const n = name.toLowerCase();
  if (n.includes('oneplus')) return 'OnePlus';
  if (n.includes('oppo')) return 'OPPO';
  if (n.includes('dizo')) return 'DIZO';
  return 'realme';
}

export const SOUNDCORE_MODELS: ModelEntry[] = data.soundcore.map((m) => ({
  id: `sc:${m.id}`,
  name: m.name,
  brand: 'Soundcore',
  isSoundcore: true,
}));

export const WHITELIST_MODELS: ModelEntry[] = data.whiteList.map((m) => ({
  id: m.id,
  name: m.name,
  brand: inferBrand(m.name),
  isSoundcore: false,
  raw: m,
}));

export const ALL_MODELS: ModelEntry[] = [...WHITELIST_MODELS, ...SOUNDCORE_MODELS];

export function getModelSections(): Array<{ brand: BrandGroup; rows: ModelEntry[] }> {
  const order: BrandGroup[] = ['OnePlus', 'OPPO', 'realme', 'DIZO'];
  return order
    .map((brand) => ({
      brand,
      rows: WHITELIST_MODELS.filter((m) => m.brand === brand),
    }))
    .filter((s) => s.rows.length > 0);
}

export const DEFAULT_MODEL_ID = '065414'; // OnePlus Buds 4

export function findModel(id: string): ModelEntry {
  if (id === 'auto' || !id) {
    return WHITELIST_MODELS.find((m) => m.id === DEFAULT_MODEL_ID) || WHITELIST_MODELS[0];
  }
  return ALL_MODELS.find((m) => m.id === id) || WHITELIST_MODELS.find((m) => m.id === DEFAULT_MODEL_ID) || WHITELIST_MODELS[0];
}

export function bestHiResCodec(codecs?: string[]): string | null {
  if (!codecs || codecs.length === 0) return null;
  if (codecs.includes('lhdc5')) return 'LHDC 5.0';
  if (codecs.includes('lhdc')) return 'LHDC';
  if (codecs.includes('ldac')) return 'LDAC';
  if (codecs.includes('aptx-hd')) return 'aptX HD';
  return null;
}

export function parseAncTree(ancModes?: AncModeJson[]): {
  modes: boolean[];
  levels: boolean[];
} {
  if (!ancModes || ancModes.length === 0) {
    return { modes: [false, false, false, false], levels: [false, false, false, false] };
  }
  let off = false;
  let anc = false;
  let adaptive = false;
  let transp = false;
  let low = false;
  let med = false;
  let high = false;
  let smart = false;

  for (const m of ancModes) {
    if (m.mode === 1) off = true;
    if (m.mode === 2) transp = true;
    if (m.mode === 10) adaptive = true;
    if (m.mode === 5 || m.mode === 3 || m.mode === 4 || m.mode === 7 || m.mode === 8) {
      anc = true;
      if (m.variants && m.variants.length > 0) {
        for (const v of m.variants) {
          if (v.mode === 3) low = true;
          if (v.mode === 8) med = true;
          if (v.mode === 4) high = true;
          if (v.mode === 7) smart = true;
        }
      } else {
        if (m.mode === 3) low = true;
        if (m.mode === 8) med = true;
        if (m.mode === 4) high = true;
        if (m.mode === 7) smart = true;
      }
    }
  }

  return {
    modes: [off, anc, adaptive, transp],
    levels: [low, med, high, smart],
  };
}

export function getCapabilities(model: ModelEntry): ModelCapabilities {
  if (model.isSoundcore) {
    return {
      isSoundcore: true,
      hasAnc: true,
      ancModes: [true, true, false, true],
      ancLevels: [true, true, true, false],
      hasEq: true,
      eqFreqs: [100, 200, 400, 800, 1600, 3200, 6400, 12800],
      hasBass: false,
      bassThreeBands: false,
      hasGame: true,
      hasHiRes: true,
      hasSpatial: false,
      spatialModes: false,
      hasWind: true,
      hasGolden: false,
      hasDual: true,
      isTriple: false,
      hasWear: false,
      hasControls: true,
      oneButton: false,
      bothHold: false,
      hasFind: true,
      hasFit: false,
      hasTapLevel: false,
      hasPersonalAnc: false,
      hasAutoVolume: false,
      hasVoiceBoost: false,
      hasVolumeEnhancer: false,
      hasGameSoundFx: false,
      hasFindPhone: false,
      hasLostReminder: false,
      hasAutoAnswer: false,
      codecs: ['LDAC', 'AAC', 'SBC'],
      bestHiResCodec: 'LDAC',
      knownIssues: [],
    };
  }

  const r = model.raw!;
  const conf = new Set(r.confirmed || []);
  const anc = parseAncTree(r.ancModes);
  const codecs = r.codecs || [];
  const hiResCodec = bestHiResCodec(codecs);
  const hasEq = r.eqKind !== null && (r.eqKind !== undefined || conf.has('eq'));
  const hasSpatial = !!(r.spatialToggle || (r.spatialModes && r.spatialModes.length > 0) || conf.has('spatial'));
  const hasHiRes = !!(r.hiRes || hiResCodec || conf.has('hires'));
  const hasGolden = !!(r.hearingScan || conf.has('golden'));
  const hasDual = !!(r.dualDevice?.length || r.tripleDevice || conf.has('dual'));
  const hasWear = !r.oneButton && (conf.has('wear') || !r.name.toLowerCase().includes('speaker'));
  const hasControls = !!(r.gestures?.length || conf.has('gestures'));
  const hasFind = !r.noFind && !r.name.toLowerCase().includes('speaker');
  const hasFit = hasFind && !r.oneButton && !r.name.toLowerCase().includes('clip');
  const eqFreqs = r.customEqBands && r.customEqBands.length > 0 ? r.customEqBands : [62, 250, 1000, 4000, 8000, 16000];

  return {
    isSoundcore: false,
    hasAnc: anc.modes.some(Boolean),
    ancModes: anc.modes,
    ancLevels: anc.levels,
    hasEq,
    eqFreqs,
    hasBass: !!(r.bassEngine || r.bassBands),
    bassThreeBands: r.bassBands === 3,
    hasGame: conf.has('game') || !r.name.toLowerCase().includes('speaker'),
    hasHiRes,
    hasSpatial,
    spatialModes: !!(r.spatialModes && r.spatialModes.length > 0),
    hasWind: !!(r.windMode || conf.has('wind')),
    hasGolden,
    hasDual,
    isTriple: !!r.tripleDevice,
    hasWear,
    hasControls,
    oneButton: !!r.oneButton,
    bothHold: !!r.bothHold,
    hasFind,
    hasFit,
    hasTapLevel: !!r.tapLevel,
    hasPersonalAnc: !!r.personalAnc,
    hasAutoVolume: !!r.autoVolume,
    hasVoiceBoost: !!r.voiceBoost,
    hasVolumeEnhancer: !!r.volumeEnhancer,
    hasGameSoundFx: !!r.gameSoundFx,
    hasFindPhone: !!r.findPhone,
    hasLostReminder: !!r.lostReminder,
    hasAutoAnswer: !!r.autoAnswer,
    codecs,
    bestHiResCodec: hiResCodec,
    knownIssues: r.knownIssues || [],
  };
}

export const formatHzShort = (f: number) => (f >= 1000 ? `${f / 1000}k` : String(f));
