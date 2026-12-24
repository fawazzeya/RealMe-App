import { Capacitor, PluginListenerHandle, registerPlugin } from '@capacitor/core';
import { ALL_MODELS, ModelEntry } from './models';

export interface DetectedBluetoothDevice {
  name: string;
  mac: string;
  isAudio: boolean;
  connected: boolean;
  battery: number | null;
  batteryL: number | null;
  batteryR: number | null;
  batteryC: number | null;
}

export interface ScanResult {
  native: boolean;
  supported: boolean;
  enabled: boolean;
  permissionDenied?: boolean;
  devices: DetectedBluetoothDevice[];
}

interface EarbudScannerNative {
  getPairedDevices(): Promise<{
    supported: boolean;
    enabled: boolean;
    permissionDenied?: boolean;
    devices: DetectedBluetoothDevice[];
  }>;
  openBluetoothSettings(): Promise<void>;
  addListener(
    eventName: 'deviceChanged',
    listenerFunc: (device: DetectedBluetoothDevice) => void
  ): Promise<PluginListenerHandle>;
}

const EarbudScanner = registerPlugin<EarbudScannerNative>('EarbudScanner');

export function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export async function scanPairedEarphones(): Promise<ScanResult> {
  if (!isNativeAndroid()) {
    return {
      native: false,
      supported: false,
      enabled: false,
      devices: [],
    };
  }
  const res = await EarbudScanner.getPairedDevices();
  return {
    native: true,
    supported: res.supported,
    enabled: res.enabled,
    permissionDenied: res.permissionDenied,
    devices: (res.devices || []).sort((a, b) => {
      if (a.connected !== b.connected) return a.connected ? -1 : 1;
      if (a.isAudio !== b.isAudio) return a.isAudio ? -1 : 1;
      return a.name.localeCompare(b.name);
    }),
  };
}

export async function subscribeDeviceChanges(
  onChange: (device: DetectedBluetoothDevice) => void
): Promise<(() => void) | null> {
  if (!isNativeAndroid()) return null;
  try {
    const handle = await EarbudScanner.addListener('deviceChanged', onChange);
    return () => {
      handle.remove().catch(() => {});
    };
  } catch {
    return null;
  }
}

export async function openSystemBluetoothSettings(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await EarbudScanner.openBluetoothSettings();
  } catch {
    // Ignore if platform doesn't support launching settings
  }
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function matchModelByBluetoothName(btName: string): ModelEntry | null {
  const n = normalize(btName);
  if (!n) return null;

  const exact = ALL_MODELS.find((m) => normalize(m.name) === n);
  if (exact) return exact;

  const contains = ALL_MODELS.filter((m) => {
    const mn = normalize(m.name);
    return mn.length >= 5 && (n.includes(mn) || mn.includes(n));
  }).sort((a, b) => b.name.length - a.name.length);
  if (contains[0]) return contains[0];

  const tokens = new Set(n.split(' ').filter((t) => t.length >= 2));
  let best: { model: ModelEntry; score: number } | null = null;
  for (const m of ALL_MODELS) {
    const mt = normalize(m.name).split(' ').filter((t) => t.length >= 2);
    let hits = 0;
    for (const tok of mt) {
      if (tokens.has(tok)) hits++;
    }
    const score = mt.length > 0 ? hits / mt.length : 0;
    if (hits >= 2 && score >= 0.6 && (!best || score > best.score)) {
      best = { model: m, score };
    }
  }
  return best ? best.model : null;
}
