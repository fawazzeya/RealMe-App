export const APP_VERSION = '6.7.4';

export const LANGS = [
  'System default',
  'English',
  '简体中文',
  '繁體中文',
  '日本語',
  '한국어',
  'Bahasa Indonesia',
  'Bahasa Melayu',
  'Čeština',
  'Deutsch',
  'Español',
  'Filipino',
  'Français',
  'Italiano',
  'Magyar',
  'Nederlands',
  'Polski',
  'Português',
  'Română',
  'Svenska',
  'Tiếng Việt',
  'Türkçe',
  'Ελληνικά',
  'Русский',
  'Українська',
  'हिन्दी',
  'বাংলা',
  'ไทย',
];

export const CORNERS = ['Automatic', 'Top left', 'Top right', 'Bottom left', 'Bottom right'];

export const ANC_CONN_OPTS: Array<[string, string]> = [
  ['', "Keep earbuds' mode"],
  ['last', 'Restore last mode'],
  ['Off', 'Off'],
  ['Transparency', 'Transparency'],
  ['ANC-Light', 'Mild'],
  ['ANC-Medium', 'Moderate'],
  ['ANC-Deep', 'Deep'],
  ['ANC-Smart', 'Smart'],
  ['Adaptive', 'Adaptive'],
];

export const SC_COLORS: Array<{ name: string; rgb: [number, number, number] }> = [
  { name: 'Red', rgb: [255, 0, 0] },
  { name: 'Orange', rgb: [255, 128, 0] },
  { name: 'Yellow', rgb: [255, 255, 0] },
  { name: 'Green', rgb: [0, 255, 0] },
  { name: 'Cyan', rgb: [0, 255, 255] },
  { name: 'Blue', rgb: [0, 0, 255] },
  { name: 'Purple', rgb: [160, 0, 255] },
  { name: 'White', rgb: [255, 255, 255] },
];

export const SC_PRESETS: Array<{ id: number; name: string; label: string; bands: number[] }> = [
  { id: 0, name: 'SoundcoreSignature', label: 'Soundcore Signature', bands: [0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 1, name: 'Acoustic', label: 'Acoustic', bands: [40, 20, 10, 0, 10, 20, 30, 15] },
  { id: 2, name: 'BassBooster', label: 'Bass Booster', bands: [55, 45, 25, 0, 0, 0, 0, 0] },
  { id: 3, name: 'BassReducer', label: 'Bass Reducer', bands: [-50, -35, -15, 0, 0, 0, 0, 0] },
  { id: 4, name: 'Classical', label: 'Classical', bands: [30, 20, 0, -10, 0, 15, 25, 20] },
  { id: 5, name: 'Podcast', label: 'Podcast', bands: [-20, 0, 25, 40, 35, 20, -10, -20] },
  { id: 6, name: 'Dance', label: 'Dance', bands: [35, 25, 10, -10, 0, 20, 35, 20] },
  { id: 7, name: 'Deep', label: 'Deep', bands: [45, 35, 15, -15, -20, 0, 15, 25] },
  { id: 8, name: 'Electronic', label: 'Electronic', bands: [40, 30, 0, -15, 10, 25, 30, 35] },
  { id: 9, name: 'Flat', label: 'Flat', bands: [0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 10, name: 'HipHop', label: 'Hip-Hop', bands: [45, 35, 10, -10, 5, 10, 25, 20] },
  { id: 11, name: 'Jazz', label: 'Jazz', bands: [25, 15, 0, 15, -10, 10, 20, 25] },
  { id: 12, name: 'Latin', label: 'Latin', bands: [30, 20, 0, -10, 0, 15, 25, 30] },
  { id: 13, name: 'Lounge', label: 'Lounge', bands: [20, 10, 0, 10, 15, 0, -10, -15] },
  { id: 14, name: 'Piano', label: 'Piano', bands: [15, 10, 20, 30, 25, 20, 15, 10] },
  { id: 15, name: 'Pop', label: 'Pop', bands: [15, 25, 20, 0, -10, 10, 25, 20] },
  { id: 16, name: 'RnB', label: 'R&B', bands: [40, 35, 10, -15, 5, 15, 20, 25] },
  { id: 17, name: 'Rock', label: 'Rock', bands: [35, 25, -10, -15, 5, 25, 35, 30] },
  { id: 18, name: 'SmallSpeakers', label: 'Small Speakers', bands: [50, 35, 15, 0, -15, -25, -35, -40] },
  { id: 19, name: 'SpokenWord', label: 'Spoken Word', bands: [-25, -15, 15, 35, 35, 20, -10, -20] },
  { id: 20, name: 'TrebleBooster', label: 'Treble Booster', bands: [0, 0, 0, 0, 10, 25, 40, 50] },
  { id: 21, name: 'TrebleReducer', label: 'Treble Reducer', bands: [0, 0, 0, 0, -15, -30, -45, -55] },
];

export const SC_EQ_HZ = [100, 200, 400, 800, 1600, 3200, 6400, 12800];

export const OPPO_PRESETS: Record<string, number[]> = {
  Balanced: [0, 0, 0, 0, 0, 0],
  'Rap / Hip-Hop': [5, 4, 0, 1, 2, 3],
  Vocals: [-2, -1, 3, 4, 2, 0],
  Indie: [1, 2, 2, 1, 3, 2],
  Rock: [4, 2, -1, 1, 3, 4],
  Bass: [5, 3, 0, -1, 0, 1],
  Pop: [2, 3, 1, 0, 2, 3],
  Acoustic: [2, 1, 1, 2, 3, 2],
  Electronic: [4, 3, 0, -1, 2, 4],
  Podcast: [-3, -1, 3, 4, 2, -2],
};

export const OPPO_PRESET_10: Record<string, number[]> = {
  Balanced: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'Rap / Hip-Hop': [6, 5, 3, 0, -1, 0, 2, 2, 3, 2],
  Vocals: [-2, -2, -1, 1, 3, 4, 3, 2, 0, -1],
  Indie: [1, 2, 2, 1, 1, 2, 3, 3, 2, 1],
  Rock: [4, 3, 2, -1, -2, 0, 2, 3, 4, 3],
  Bass: [5, 4, 3, 1, 0, -1, -1, 0, 1, 1],
  Pop: [2, 3, 2, 1, 0, 1, 2, 3, 2, 1],
  Acoustic: [2, 2, 1, 0, 1, 2, 3, 2, 2, 1],
  Electronic: [5, 4, 2, 0, -1, 0, 1, 3, 4, 3],
  Podcast: [-3, -2, -1, 1, 3, 4, 3, 1, -1, -2],
};

export const OPPO_GESTURE_ACTIONS: Record<string, string> = {
  none: 'No action',
  play: 'Play/Pause',
  prev: 'Previous track',
  next: 'Next track',
  assist: 'Voice assistant',
  switchdev: 'Switch devices',
  anc: 'ANC',
  adaptive: 'Adaptive',
  vol: 'Volume control',
  off: 'Off',
  answer: 'Answer / end call',
  decline: 'Decline call',
};

export const OPPO_GESTURE_ROWS: Array<{
  id: number;
  icon: string;
  label: string;
  options: string[];
  section: 'idle' | 'call';
  isHold?: boolean;
}> = [
  { id: 0, icon: 'tap1', label: 'Single tap', options: ['none', 'play', 'prev', 'next', 'assist', 'switchdev', 'anc', 'adaptive'], section: 'idle' },
  { id: 1, icon: 'tap2', label: 'Double tap', options: ['none', 'play', 'prev', 'next', 'assist', 'switchdev', 'anc', 'adaptive'], section: 'idle' },
  { id: 2, icon: 'tap3', label: 'Triple tap', options: ['none', 'play', 'prev', 'next', 'assist', 'switchdev', 'anc', 'adaptive'], section: 'idle' },
  { id: 3, icon: 'slide', label: 'Slide', options: ['vol', 'none'], section: 'idle' },
  { id: 4, icon: 'hold', label: 'Hold', options: ['off', 'anc', 'adaptive', 'assist'], section: 'idle', isHold: true },
  { id: 5, icon: 'tap2', label: 'Double tap', options: ['none', 'answer'], section: 'call' },
  { id: 6, icon: 'hold', label: 'Long hold', options: ['none', 'decline'], section: 'call' },
];

export const FEEDBACK_CATS = ['UI issue', 'Lag / freeze', 'Connection', 'Missing feature', 'Battery', 'Other'];

export const ABOUT_TAGLINE =
  'Control OnePlus, OPPO, realme and Soundcore earbuds directly over Bluetooth. An alternative to HeyMelody and realme Link.';

export const ABOUT_LICENSE_BODY =
  'QuickBuds is free software under the GNU General Public License v3.0. It builds on the open reverse-engineering work of OppoPodsManager, OppoPods and Pods-Protocol-Reverse-Engineering; the full credits are on GitHub.';

export const PRIVACY_BODY =
  'Once a day QuickBuds sends its platform, its version number (for example "Web 6.7.4") and a random install ID to count active users. The ID ties to no device, account or address, and the app sends no earbud data. Reports carry the same ID and are sent only when you send them.';
