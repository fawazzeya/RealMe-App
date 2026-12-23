import { PalettePreset } from './palette';

export type AppStyle = 'material' | 'quickbuds' | 'pixel' | 'glass';
export type ColorMode = 'wallpaper' | 'accent' | 'palette' | 'song';
export type BuiltinTheme = 'oled' | 'dark' | 'white';
export type ViewMode = 'window' | 'tray';
export type PageId =
  | 'overview'
  | 'eq'
  | 'hearing'
  | 'gestures'
  | 'earbud'
  | 'appearance'
  | 'settings'
  | 'update'
  | 'privacy'
  | 'about'
  | 'dev'
  | 'feedback'
  | 'test';

export type ConnStatus = 'on' | 'connecting' | 'off';

export interface DualDeviceItem {
  id: string;
  name: string;
  mac: string;
  connected: boolean;
}

export interface HearingProfileItem {
  id: string;
  name: string;
  left: number[]; // 6 values (0..10)
  right: number[]; // 6 values (0..10)
}

export interface PacketLogEntry {
  at: string;
  dir: 'TX' | 'RX' | 'NOTE';
  human: string;
  hex?: string;
}

export interface SoundcoreState {
  ancMode: 'outdoor' | 'indoor' | 'transport';
  ancLevel: number; // 0..2 or 1..5
  transparencyMode: 'full' | 'vocal';
  transparencyLevel: number; // 1..5
  adaptiveLevel: number; // 1..5
  windNoise: boolean;
  environmentDetection: boolean;
  realTimeAdaptive: boolean;
  cycle: { anc: boolean; transparency: boolean; normal: boolean };
  eqPreset: number; // 0..21 or 0xFEFE for custom
  eqBands: number[]; // 8 bands, -120..120 (tenths of dB)
  buttonsHalf: 'both' | 'alone';
  buttons: {
    both: {
      single: [string, string];
      double: [string, string];
      triple: [string, string];
      hold: [string, string];
    };
    alone: {
      single: [string, string];
      double: [string, string];
      triple: [string, string];
      hold: [string, string];
    };
  };
  switches: {
    touchTone: boolean;
    wearingTone: boolean;
    lowBattery: boolean;
    voicePrompt: boolean;
    ambientPrompt: boolean;
    wearDetection: boolean;
    surround: boolean;
    sideTone: boolean;
    touchLock: boolean;
  };
  autoOff: { on: boolean; index: number; minutes: number[] };
  volumeLimit: { on: boolean; db: number; rate: number };
  spatial: { on: boolean; effect: number; content: number };
  lights: { on: boolean; mode: number; brightness: number; color: [number, number, number]; autoOff: number };
  timer: { on: boolean; minutes: number };
  caseLanguage: number;
  pressSensitivity: number;
  volumeBalance: number;
  serial: string;
}

export interface TestFeatureRow {
  title: string;
  sub: string;
  mark: 0 | 1 | 2 | 3; // 0 unmarked, 1 works, 2 broken, 3 skip
  note: string;
}

export interface AppState {
  // Appearance & view
  view: ViewMode;
  page: PageId;
  style: AppStyle;
  theme: BuiltinTheme;
  auto: boolean;
  autoDark: 'oled' | 'dark';
  colorMode: ColorMode;
  accent: number | null;
  presets: PalettePreset[];
  activePreset: string | null;
  editTok: number;
  glassBg: string;
  wall: number;
  recentColors: number[];
  songId: string;
  songReactive: boolean;

  // Connection & device
  conn: ConnStatus;
  model: string; // 'auto' or model id from models.json (or 'sc:A3954')
  battery: { L: number | null; C: number | null; R: number | null };
  wear: { L: string; R: string };
  firmware: string;

  // Noise control
  anc: number; // 0 off, 1 anc, 2 adaptive, 3 transp
  level: number; // 0 low, 1 med, 2 high, 3 smart, -1 awaiting pick
  lvLast: number;
  ancPick: boolean;
  ancOnConnect: string;

  // Switches
  ll: boolean;
  hq: boolean;
  hqCodec: string;
  sp: boolean;
  spatialType: number; // 0 fixed, 1 head tracking, 2 concert
  wind: boolean;
  hp: boolean;
  dual: boolean;
  wearAuto: boolean;
  bass: boolean;
  bassLv: number;
  bassBands: [number, number, number];

  // EQ (OPPO)
  eqPreset: string;
  eqCustom: Array<string | null>;
  eqCustomGains: Record<string, number[]>;
  gains: number[];

  // Hearing profile
  showL: boolean;
  showR: boolean;
  hearingProfiles: HearingProfileItem[];
  activeHearingId: string | null;

  // Gestures (OPPO)
  gest: { L: string[]; R: string[] };
  holdCycle: string[]; // ['off','anc','transp']
  bothHoldGame: boolean;
  callGest: { answer: boolean; decline: boolean };

  // Earbud settings
  alertVol: number;
  tapLevel: number;
  pncOn: boolean;
  autoVolume: boolean;
  voiceBoost: boolean;
  volumeEnhancer: boolean;
  gameSoundFx: boolean;
  findPhone: boolean;
  lostReminder: boolean;
  autoAnswer: boolean;
  devices: DualDeviceItem[];
  preferredDevice: number;

  // Soundcore-specific
  sc: SoundcoreState;

  // App settings
  lang: number;
  autostart: boolean;
  qsCard: boolean;
  qsWinStyle: boolean;
  popup: boolean;
  panelCorner: number;
  hideOldBattery: boolean;
  devtools: boolean;
  count: boolean;
  updAuto: boolean;
  updBeta: boolean;
  installId: string;
  fblog: boolean;
}
