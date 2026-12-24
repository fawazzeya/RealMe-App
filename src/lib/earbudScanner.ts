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

export interface ProtocolStatusEvent {
  connected: boolean;
  mac: string;
  error?: string;
}

export interface AncChangedEvent {
  mode: number;
  raw: string;
}

export interface ProtocolLogEvent {
  dir: 'TX' | 'RX';
  hex: string;
}

interface EarbudScannerNative {
  getPairedDevices(): Promise<{
    supported: boolean;
    enabled: boolean;
    permissionDenied?: boolean;
    devices: DetectedBluetoothDevice[];
  }>;
  openBluetoothSettings(): Promise<void>;
  connectControl(opts?: { mac?: string }): Promise<{ ok: boolean; mac?: string; reason?: string }>;
  connectAudio(opts?: { mac?: string }): Promise<{ ok: boolean; mac?: string; name?: string; reason?: string }>;
  disconnectControl(opts?: { mac?: string }): Promise<{ ok: boolean; audioRequested?: boolean }>;
  queryAnc(): Promise<{ ok: boolean }>;
  setAncMode(opts: { mode: number; mac?: string }): Promise<{ ok: boolean; connecting?: boolean; reason?: string }>;
  addListener(
    eventName: 'deviceChanged',
    listenerFunc: (device: DetectedBluetoothDevice) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'protocolStatus',
    listenerFunc: (ev: ProtocolStatusEvent) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'ancChanged',
    listenerFunc: (ev: AncChangedEvent) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'protocolLog',
    listenerFunc: (ev: ProtocolLogEvent) => void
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

export async function connectNativeControl(mac?: string): Promise<{ ok: boolean; reason?: string }> {
  if (!isNativeAndroid()) return { ok: false };
  try {
    return await EarbudScanner.connectControl(mac ? { mac } : undefined);
  } catch {
    return { ok: false, reason: 'Failed to open Bluetooth control channel' };
  }
}

export async function connectNativeEarbuds(
  mac?: string
): Promise<{ ok: boolean; mac?: string; name?: string; reason?: string }> {
  if (!isNativeAndroid()) return { ok: false };
  try {
    return await EarbudScanner.connectAudio(mac ? { mac } : undefined);
  } catch {
    return { ok: false, reason: 'Failed to reconnect earbuds' };
  }
}

export async function disconnectNativeControl(mac?: string): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await EarbudScanner.disconnectControl(mac ? { mac } : undefined);
  } catch {
    // Ignore close errors
  }
}

export async function setNativeAncMode(
  mode: number,
  mac?: string
): Promise<{ ok: boolean; connecting?: boolean; reason?: string }> {
  if (!isNativeAndroid()) return { ok: true };
  try {
    return await EarbudScanner.setAncMode(mac ? { mode, mac } : { mode });
  } catch {
    return { ok: false, reason: 'Could not send ANC command' };
  }
}

export async function queryNativeAncMode(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await EarbudScanner.queryAnc();
  } catch {
    // Ignore query errors
  }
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

export async function subscribeProtocolStatus(
  onStatus: (ev: ProtocolStatusEvent) => void
): Promise<(() => void) | null> {
  if (!isNativeAndroid()) return null;
  try {
    const handle = await EarbudScanner.addListener('protocolStatus', onStatus);
    return () => {
      handle.remove().catch(() => {});
    };
  } catch {
    return null;
  }
}

export async function subscribeAncChanges(
  onAnc: (ev: AncChangedEvent) => void
): Promise<(() => void) | null> {
  if (!isNativeAndroid()) return null;
  try {
    const handle = await EarbudScanner.addListener('ancChanged', onAnc);
    return () => {
      handle.remove().catch(() => {});
    };
  } catch {
    return null;
  }
}

export async function subscribeProtocolLogs(
  onLog: (ev: ProtocolLogEvent) => void
): Promise<(() => void) | null> {
  if (!isNativeAndroid()) return null;
  try {
    const handle = await EarbudScanner.addListener('protocolLog', onLog);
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
