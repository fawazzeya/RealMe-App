import { AppState, PacketLogEntry, SoundcoreState } from './types';

export const STORAGE_KEY = 'qb-web-state-v1';

export function randomInstallId(): string {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export const DEFAULT_SOUNDCORE: SoundcoreState = {
  ancMode: 'outdoor',
  ancLevel: 2,
  transparencyMode: 'full',
  transparencyLevel: 4,
  adaptiveLevel: 3,
  windNoise: true,
  environmentDetection: true,
  realTimeAdaptive: true,
  cycle: { anc: true, transparency: true, normal: true },
  eqPreset: 0,
  eqBands: [0, 0, 0, 0, 0, 0, 0, 0],
  buttonsHalf: 'both',
  buttons: {
    both: {
      single: ['none', 'none'],
      double: ['playPause', 'next'],
      triple: ['previous', 'assistant'],
      hold: ['noiseMode', 'noiseMode'],
    },
    alone: {
      single: ['none', 'none'],
      double: ['playPause', 'playPause'],
      triple: ['next', 'next'],
      hold: ['noiseMode', 'noiseMode'],
    },
  },
  switches: {
    touchTone: true,
    wearingTone: true,
    lowBattery: true,
    voicePrompt: false,
    ambientPrompt: true,
    wearDetection: true,
    surround: false,
    sideTone: false,
    touchLock: false,
  },
  autoOff: { on: true, index: 1, minutes: [10, 30, 60, 120] },
  volumeLimit: { on: false, db: 85, rate: 0 },
  spatial: { on: false, effect: 0, content: 0 },
  lights: { on: true, mode: 1, brightness: 3, color: [0, 255, 255], autoOff: 10 },
  timer: { on: false, minutes: 30 },
  caseLanguage: 1,
  pressSensitivity: 1,
  volumeBalance: 100,
  serial: 'A3954G2604019823',
};

export function createDefaultState(): AppState {
  return {
    view: 'window',
    page: 'overview',
    style: 'glass',
    theme: 'oled',
    auto: true,
    autoDark: 'oled',
    colorMode: 'song',
    accent: null,
    presets: [],
    activePreset: null,
    editTok: 2,
    glassBg: 'none',
    wall: 0,
    recentColors: [],
    songId: 'midnight-drift',
    songReactive: true,

    conn: 'on',
    model: '065414', // OnePlus Buds 4
    battery: { L: 82, C: 60, R: 79 },
    wear: { L: 'In ear', R: 'In ear' },
    firmware: '132.132.044',

    anc: 1,
    level: 2,
    lvLast: 2,
    ancPick: false,
    ancOnConnect: '',

    ll: false,
    hq: true,
    hqCodec: 'LHDC 5.0',
    sp: false,
    spatialType: 0,
    wind: false,
    hp: true,
    dual: true,
    wearAuto: true,
    bass: true,
    bassLv: 2,
    bassBands: [2, 0, 1],

    eqPreset: 'GoodEQ',
    eqCustom: ['GoodEQ', null, null],
    eqCustomGains: { GoodEQ: [-1, -1, 1, 3, 2, 6] },
    gains: [-1, -1, 1, 3, 2, 6],

    showL: true,
    showR: true,
    hearingProfiles: [
      {
        id: 'hp-default',
        name: 'Default scan',
        left: [8.5, 9.0, 8.0, 8.5, 4.5, 8.0],
        right: [7.8, 7.2, 7.0, 8.8, 6.2, 7.0],
      },
    ],
    activeHearingId: 'hp-default',

    gest: {
      L: ['none', 'play', 'prev', 'vol', 'anc', 'answer', 'decline'],
      R: ['none', 'play', 'next', 'vol', 'anc', 'answer', 'decline'],
    },
    holdCycle: ['off', 'anc', 'transp'],
    bothHoldGame: false,
    callGest: { answer: true, decline: true },

    alertVol: 6,
    tapLevel: 3,
    pncOn: false,
    autoVolume: false,
    voiceBoost: false,
    volumeEnhancer: false,
    gameSoundFx: false,
    findPhone: false,
    lostReminder: true,
    autoAnswer: false,
    devices: [
      { id: 'd1', name: 'Work Laptop', mac: '4C:23:1A:88:91:04', connected: true },
      { id: 'd2', name: 'Pixel 9 Pro', mac: '90:B6:85:12:4F:E1', connected: true },
      { id: 'd3', name: 'iPad Air', mac: 'A4:5E:60:7B:21:3C', connected: false },
    ],
    preferredDevice: 0,

    sc: JSON.parse(JSON.stringify(DEFAULT_SOUNDCORE)),

    lang: 1,
    autostart: false,
    qsCard: true,
    qsWinStyle: true,
    popup: false,
    panelCorner: 0,
    hideOldBattery: false,
    devtools: false,
    count: true,
    updAuto: true,
    updBeta: false,
    installId: randomInstallId(),
    fblog: true,
  };
}

export function loadState(): AppState {
  const def = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const saved = JSON.parse(raw) as Partial<AppState>;
    return {
      ...def,
      ...saved,
      battery: { ...def.battery, ...(saved.battery || {}) },
      wear: { ...def.wear, ...(saved.wear || {}) },
      gest: { ...def.gest, ...(saved.gest || {}) },
      callGest: { ...def.callGest, ...(saved.callGest || {}) },
      sc: {
        ...def.sc,
        ...(saved.sc || {}),
        cycle: { ...def.sc.cycle, ...(saved.sc?.cycle || {}) },
        switches: { ...def.sc.switches, ...(saved.sc?.switches || {}) },
        autoOff: { ...def.sc.autoOff, ...(saved.sc?.autoOff || {}) },
        volumeLimit: { ...def.sc.volumeLimit, ...(saved.sc?.volumeLimit || {}) },
        spatial: { ...def.sc.spatial, ...(saved.sc?.spatial || {}) },
        lights: { ...def.sc.lights, ...(saved.sc?.lights || {}) },
        timer: { ...def.sc.timer, ...(saved.sc?.timer || {}) },
        buttons: {
          both: { ...def.sc.buttons.both, ...(saved.sc?.buttons?.both || {}) },
          alone: { ...def.sc.buttons.alone, ...(saved.sc?.buttons?.alone || {}) },
        },
      },
      view: 'window',
    };
  } catch {
    return def;
  }
}

export function saveState(state: AppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues.
  }
}

export function nowTime(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8) + '.' + String(d.getMilliseconds()).padStart(3, '0');
}

export function initialPacketLog(modelName: string, isSoundcore: boolean): PacketLogEntry[] {
  const t = nowTime();
  if (isSoundcore) {
    return [
      { at: t, dir: 'NOTE', human: `Simulator ready · Soundcore (${modelName}) — browser mode (no RFCOMM/SPP)` },
      { at: t, dir: 'TX', human: 'Query device state', hex: '08 EE 00 00 00 01 01 0A 00 02' },
      { at: t, dir: 'RX', human: 'State report · L:82% R:79% C:60% · ANC ON', hex: '09 FF 00 00 01 01 01 4A 00 52 4F 3C 00 01 02' },
    ];
  }
  return [
    { at: t, dir: 'NOTE', human: `Simulator ready · ${modelName} — browser mode (no RFCOMM/SPP)` },
    { at: t, dir: 'TX', human: 'Get firmware version (0x010D)', hex: 'AA 07 00 00 01 0D 00 00' },
    { at: t, dir: 'RX', human: 'Firmware 132.132.044 · model verified', hex: 'AA 0F 00 00 81 0D 00 08 84 84 2C' },
    { at: t, dir: 'TX', human: 'Get device status (0x0105)', hex: 'AA 09 00 00 01 05 00 02 05 04' },
    { at: t, dir: 'RX', human: 'Battery L:82% C:60% R:79% · Wear L:in R:in · ANC:Deep', hex: 'AA 16 00 00 81 05 00 0D 01 52 02 4F 03 3C 04 02 02' },
  ];
}
