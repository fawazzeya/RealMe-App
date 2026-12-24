import { PluginListenerHandle, registerPlugin } from '@capacitor/core';
import { isNativeAndroid } from './earbudScanner';

export interface NativeMediaTrack {
  title: string;
  artist: string;
  packageName: string;
  playing: boolean;
  primary: number | null;
  secondary: number | null;
  tertiary: number | null;
}

export interface NativeMediaStatus {
  native: boolean;
  supported: boolean;
  hasPermission: boolean;
  active: NativeMediaTrack | null;
}

interface MediaColorNative {
  getStatus(): Promise<{
    supported: boolean;
    hasPermission: boolean;
    active: NativeMediaTrack | null;
  }>;
  openNotificationAccessSettings(): Promise<void>;
  addListener(
    eventName: 'mediaChanged',
    listenerFunc: (track: NativeMediaTrack) => void
  ): Promise<PluginListenerHandle>;
}

const MediaColor = registerPlugin<MediaColorNative>('MediaColor');

export async function getNativeMediaStatus(): Promise<NativeMediaStatus> {
  if (!isNativeAndroid()) {
    return {
      native: false,
      supported: false,
      hasPermission: false,
      active: null,
    };
  }
  const res = await MediaColor.getStatus();
  return {
    native: true,
    supported: !!res.supported,
    hasPermission: !!res.hasPermission,
    active: res.active && res.active.title ? res.active : null,
  };
}

export async function openNotificationAccessSettings(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await MediaColor.openNotificationAccessSettings();
  } catch {
    // Ignore if unavailable
  }
}

export async function subscribeNativeMedia(
  onUpdate: (track: NativeMediaTrack | null) => void
): Promise<(() => void) | null> {
  if (!isNativeAndroid()) return null;
  try {
    const handle = await MediaColor.addListener('mediaChanged', (track) => {
      onUpdate(track && track.title ? track : null);
    });
    return () => {
      handle.remove().catch(() => {});
    };
  } catch {
    return null;
  }
}
