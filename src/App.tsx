import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Toast } from './components/Toast';
import {
  ConfirmDialog,
  EarbudDetectDialog,
  EqRenameDialog,
  FindBudsDialog,
  FitTestDialog,
  KnownIssuesDialog,
  ModelPickerDialog,
  MultiPickDialog,
  PersonalizedAncDialog,
  PickDialog,
} from './components/Dialogs';
import {
  connectNativeControl,
  DetectedBluetoothDevice,
  disconnectNativeControl,
  isNativeAndroid,
  matchModelByBluetoothName,
  scanPairedEarphones,
  setNativeAncMode,
  subscribeAncChanges,
  subscribeDeviceChanges,
  subscribeProtocolLogs,
  subscribeProtocolStatus,
} from './lib/earbudScanner';
import {
  getNativeMediaStatus,
  NativeMediaTrack,
  subscribeNativeMedia,
} from './lib/nativeMedia';
import { OverviewPage } from './pages/OverviewPage';
import { EqPage } from './pages/EqPage';
import { GesturesPage } from './pages/GesturesPage';
import { EarbudSettingsPage } from './pages/EarbudSettingsPage';
import { SettingsPage } from './pages/SettingsPage';
import { UpdatePage } from './pages/UpdatePage';
import { PrivacyPage } from './pages/PrivacyPage';
import { AboutPage } from './pages/AboutPage';
import { DevToolsPage } from './pages/DevToolsPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { TestPage } from './pages/TestPage';
import { findModel, getCapabilities } from './lib/models';
import { pixelize, setDotStyle } from './lib/dotArt';
import { applyPalette, hex, resolvePalette, revealThemeChange, WALLS } from './lib/palette';
import { initialPacketLog, loadState, nowTime, randomInstallId, saveState } from './lib/state';
import {
  ANC_CONN_OPTS,
  LANGS,
  OPPO_GESTURE_ACTIONS,
  OPPO_GESTURE_ROWS,
  OPPO_PRESET_10,
  OPPO_PRESETS,
  SC_PRESETS,
} from './lib/strings';
import { AppState, PacketLogEntry, PageId } from './lib/types';

const SC_GESTURE_OPTIONS = [
  { value: 'none', label: 'No action' },
  { value: 'playPause', label: 'Play/Pause' },
  { value: 'next', label: 'Next track' },
  { value: 'previous', label: 'Previous track' },
  { value: 'volUp', label: 'Volume up' },
  { value: 'volDown', label: 'Volume down' },
  { value: 'assistant', label: 'Voice assistant' },
  { value: 'noiseMode', label: 'Ambient sound' },
  { value: 'adaptive', label: 'Adaptive' },
  { value: 'gameMode', label: 'Game mode' },
];

type ActiveDialog =
  | null
  | { type: 'model' }
  | { type: 'detect' }
  | { type: 'spatial' }
  | { type: 'lang' }
  | { type: 'ancConn' }
  | { type: 'oppoGest'; side: 'L' | 'R'; rowId: number }
  | { type: 'scGest'; side: 0 | 1; key: 'single' | 'double' | 'triple' | 'hold' }
  | { type: 'holdCycle' }
  | { type: 'scCycle' }
  | { type: 'find' }
  | { type: 'fit' }
  | { type: 'pnc' }
  | { type: 'knownIssues' }
  | { type: 'firmware' }
  | { type: 'eqRename'; slotIdx: number; initial: string }
  | { type: 'preview'; title: string; body: string };

function buildBackdropFromTrack(track: NativeMediaTrack): string {
  const c1 = hex(track.primary ?? 0x3b82f6);
  const c2 = hex(track.secondary ?? track.primary ?? 0x1d4ed8);
  const c3 = hex(track.tertiary ?? track.primary ?? 0x06b6d4);
  return `radial-gradient(circle at 16% 20%,${c1} 0,transparent 46%),radial-gradient(circle at 86% 26%,${c2} 0,transparent 42%),radial-gradient(circle at 68% 88%,${c3} 0,transparent 48%),radial-gradient(circle at 14% 84%,${c2}88 0,transparent 40%),#09090d`;
}

function batteryFromDevice(d: DetectedBluetoothDevice): { L: number | null; C: number | null; R: number | null } {
  const hasPerBud = d.batteryL != null || d.batteryR != null;
  if (hasPerBud || d.batteryC != null) {
    return {
      L: d.batteryL ?? d.battery ?? null,
      C: d.batteryC ?? null,
      R: d.batteryR ?? d.battery ?? null,
    };
  }
  return {
    L: d.battery ?? null,
    C: null,
    R: d.battery ?? null,
  };
}

export const App: React.FC = () => {
  const native = useMemo(() => isNativeAndroid(), []);
  const [state, setState] = useState<AppState>(() => {
    const loaded = loadState();
    if (isNativeAndroid()) {
      return {
        ...loaded,
        conn: 'off',
        battery: { L: null, C: null, R: null },
      };
    }
    return loaded;
  });
  const [sysLight, setSysLight] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: light)').matches
      : false
  );
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const appRef = useRef<HTMLDivElement>(null);
  const [dialog, setDialog] = useState<ActiveDialog>(null);
  const [activeDeviceMac, setActiveDeviceMac] = useState<string | null>(null);
  const pendingAncRef = useRef<number | null>(null);
  const protocolConnectedRef = useRef(false);

  // Native Android active media session (Spotify, YouTube Music, etc.)
  const [mediaPermission, setMediaPermission] = useState(false);
  const [nativeTrack, setNativeTrack] = useState<NativeMediaTrack | null>(null);

  const model = useMemo(() => findModel(state.model), [state.model]);
  const caps = useMemo(() => getCapabilities(model), [model]);

  const [logs, setLogs] = useState<PacketLogEntry[]>(() =>
    initialPacketLog(model.name, model.isSoundcore)
  );

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current != null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const addLog = useCallback((dir: 'TX' | 'RX' | 'NOTE', human: string, hexCode?: string) => {
    setLogs((prev) => [...prev.slice(-199), { at: nowTime(), dir, human, hex: hexCode }]);
  }, []);

  const update = useCallback(
    (patch: Partial<AppState>, logMsg?: string, hexCode?: string) => {
      setState((prev) => ({ ...prev, ...patch }));
      if (logMsg) addLog('TX', logMsg, hexCode);
    },
    [addLog]
  );

  const updateSc = useCallback(
    (patch: Partial<AppState['sc']>, logMsg?: string, hexCode?: string) => {
      setState((prev) => ({ ...prev, sc: { ...prev.sc, ...patch } }));
      if (logMsg) addLog('TX', logMsg, hexCode);
    },
    [addLog]
  );

  // Persist to localStorage
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Follow system light/dark
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = (e: MediaQueryListEvent) => setSysLight(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const applyDetectedDevice = useCallback(
    (device: DetectedBluetoothDevice, matchedModelId: string | null, silent = false) => {
      const nextModelId = matchedModelId || state.model;
      const nextModel = findModel(nextModelId);
      const nextCaps = getCapabilities(nextModel);
      const bat = batteryFromDevice(device);
      setActiveDeviceMac(device.mac || null);
      setState((prev) => ({
        ...prev,
        model: nextModelId,
        conn: device.connected ? 'on' : 'off',
        anc: nextCaps.ancModes[prev.anc] ? prev.anc : Math.max(0, nextCaps.ancModes.indexOf(true)),
        battery: device.connected || !prev.hideOldBattery ? bat : { L: null, C: null, R: null },
        page: nextModel.isSoundcore && prev.page === 'test' ? 'overview' : prev.page,
      }));
      const batParts: string[] = [];
      if (bat.L != null) batParts.push(`L:${bat.L}%`);
      if (bat.C != null) batParts.push(`C:${bat.C}%`);
      if (bat.R != null) batParts.push(`R:${bat.R}%`);
      addLog(
        'RX',
        `Bluetooth ${device.name} (${device.mac}) · ${device.connected ? 'connected' : 'paired'}${batParts.length ? ` · ${batParts.join(' ')}` : ' · battery N/A'}`
      );
      if (!silent) {
        const matchNote = matchedModelId ? ` (${nextModel.name})` : '';
        notify(`${device.name}${matchNote}${batParts.length ? ` · ${batParts.join(' ')}` : ''}`);
      }
    },
    [state.model, addLog, notify]
  );

  // Sync real paired Android Bluetooth battery & active native media session
  const syncNativeState = useCallback(async () => {
    if (!native) return;
    try {
      const scan = await scanPairedEarphones();
      if (scan.native && scan.enabled && !scan.permissionDenied && scan.devices.length > 0) {
        const target =
          (activeDeviceMac && scan.devices.find((d) => d.mac === activeDeviceMac)) ||
          scan.devices.find((d) => d.connected && d.isAudio) ||
          scan.devices.find((d) => d.connected) ||
          null;
        if (target) {
          const matched = matchModelByBluetoothName(target.name);
          applyDetectedDevice(target, matched ? matched.id : null, true);
          if (target.connected && !protocolConnectedRef.current) {
            connectNativeControl(target.mac).catch(() => {});
          }
        }
      }
    } catch {
      // Ignore transient scan failures on resume
    }
    try {
      const ms = await getNativeMediaStatus();
      setMediaPermission(ms.hasPermission);
      setNativeTrack(ms.active);
    } catch {
      // Ignore transient media query errors
    }
  }, [native, activeDeviceMac, applyDetectedDevice]);

  useEffect(() => {
    if (!native) return;
    syncNativeState();

    let removeDeviceListener: (() => void) | null = null;
    let removeMediaListener: (() => void) | null = null;
    let removeAncListener: (() => void) | null = null;
    let removeProtoListener: (() => void) | null = null;
    let removeLogListener: (() => void) | null = null;

    subscribeDeviceChanges((dev) => {
      if (activeDeviceMac && dev.mac !== activeDeviceMac && !dev.isAudio) return;
      if (!activeDeviceMac && !dev.isAudio) return;
      const matched = matchModelByBluetoothName(dev.name);
      applyDetectedDevice(dev, matched ? matched.id : null, true);
      if (dev.connected && !protocolConnectedRef.current) {
        connectNativeControl(dev.mac).catch(() => {});
      }
    }).then((unsub) => {
      removeDeviceListener = unsub;
    });

    subscribeAncChanges((ev) => {
      const names = ['Off', 'ANC', 'Adaptive', 'Transparency'];
      setState((prev) => ({ ...prev, anc: ev.mode }));
      addLog('RX', `Earbuds ANC state: ${names[ev.mode] || ev.mode}`, ev.raw);
    }).then((unsub) => {
      removeAncListener = unsub;
    });

    subscribeProtocolStatus((ev) => {
      protocolConnectedRef.current = ev.connected;
      if (ev.connected) {
        addLog('NOTE', `RFCOMM control channel ready (${ev.mac})`);
        const queued = pendingAncRef.current;
        if (queued != null) {
          pendingAncRef.current = null;
          window.setTimeout(() => {
            setNativeAncMode(queued, ev.mac || undefined).catch(() => {});
          }, 450);
        }
      } else if (ev.error) {
        addLog('NOTE', `RFCOMM: ${ev.error}`);
      }
    }).then((unsub) => {
      removeProtoListener = unsub;
    });

    subscribeProtocolLogs((ev) => {
      addLog(ev.dir, `OPO frame`, ev.hex);
    }).then((unsub) => {
      removeLogListener = unsub;
    });

    subscribeNativeMedia((track) => {
      setNativeTrack(track);
      if (track && track.primary != null) {
        setMediaPermission(true);
      }
    }).then((unsub) => {
      removeMediaListener = unsub;
    });

    const onVis = () => {
      if (document.visibilityState === 'visible') {
        syncNativeState();
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      removeDeviceListener?.();
      removeMediaListener?.();
      removeAncListener?.();
      removeProtoListener?.();
      removeLogListener?.();
    };
  }, [native, activeDeviceMac, applyDetectedDevice, syncNativeState, addLog]);

  const songSeed = nativeTrack?.primary ?? undefined;

  const palette = useMemo(
    () =>
      resolvePalette({
        colorMode: state.colorMode === 'song' && songSeed == null ? 'accent' : state.colorMode,
        theme: 'white',
        auto: false,
        autoDark: 'dark',
        sysLight,
        accent: state.accent,
        presets: state.presets,
        activePreset: state.activePreset,
        wall: state.wall,
        songSeed,
      }),
    [
      state.colorMode,
      sysLight,
      state.accent,
      state.presets,
      state.activePreset,
      state.wall,
      songSeed,
    ]
  );

  useEffect(() => {
    applyPalette(palette, 'material', state.glassBg, model.isSoundcore ? 'soundcore' : 'oppo');
    setDotStyle('material');
    document.documentElement.classList.toggle('off', state.conn !== 'on');
    document.documentElement.classList.toggle('cing', state.conn === 'connecting');
  }, [palette, state.glassBg, model.isSoundcore, state.conn]);

  useEffect(() => {
    if (state.style !== 'pixel' || !appRef.current) return;
    const raf = requestAnimationFrame(() => pixelize(appRef.current, state.style));
    const t = window.setTimeout(() => pixelize(appRef.current, state.style), 80);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [state.style, state.page, state.anc, state.conn, state.model, state.sc.buttonsHalf, state.colorMode]);

  useEffect(() => {
    if (model.isSoundcore && state.page === 'test') {
      setState((prev) => ({ ...prev, page: 'overview' }));
    }
  }, [model.isSoundcore, state.page]);

  const handleToggleConnect = useCallback(async () => {
    if (native) {
      if (state.conn === 'on') {
        disconnectNativeControl().catch(() => {});
        setState((prev) => ({
          ...prev,
          conn: 'off',
          battery: prev.hideOldBattery ? { L: null, C: null, R: null } : prev.battery,
        }));
        notify('Disconnected view');
        return;
      }
      setState((prev) => ({ ...prev, conn: 'connecting' }));
      try {
        const scan = await scanPairedEarphones();
        const target =
          (activeDeviceMac && scan.devices.find((d) => d.mac === activeDeviceMac)) ||
          scan.devices.find((d) => d.connected && d.isAudio) ||
          scan.devices.find((d) => d.connected);
        if (target) {
          const matched = matchModelByBluetoothName(target.name);
          applyDetectedDevice(target, matched ? matched.id : null, false);
          connectNativeControl(target.mac).catch(() => {});
        } else {
          setState((prev) => ({ ...prev, conn: 'off', battery: { L: null, C: null, R: null } }));
          setDialog({ type: 'detect' });
        }
      } catch {
        setState((prev) => ({ ...prev, conn: 'off' }));
        setDialog({ type: 'detect' });
      }
      return;
    }

    if (state.conn === 'on') {
      addLog('TX', 'Disconnect RFCOMM session', 'AA 06 00 00 01 00 00');
      setState((prev) => ({
        ...prev,
        conn: 'off',
        battery: prev.hideOldBattery ? { L: null, C: null, R: null } : prev.battery,
      }));
      notify('Disconnected');
    } else if (state.conn === 'off') {
      addLog('NOTE', `Connecting to ${model.name}...`);
      setState((prev) => ({ ...prev, conn: 'connecting' }));
      window.setTimeout(() => {
        setState((prev) => ({
          ...prev,
          conn: 'on',
          battery: prev.battery.L == null ? { L: 82, C: 60, R: 79 } : prev.battery,
        }));
        addLog('RX', `Connected · ${model.name} ready`, model.isSoundcore ? '09 FF 00 00 01 01 01 4A' : 'AA 0C 00 00 81 05 00 03 52 4F 3C');
        notify(`Connected to ${model.name}`);
      }, 550);
    }
  }, [native, activeDeviceMac, applyDetectedDevice, state.conn, model.name, model.isSoundcore, addLog, notify]);

  const handleSelectModel = useCallback(
    (modelId: string) => {
      const next = findModel(modelId);
      const nextCaps = getCapabilities(next);
      setState((prev) => ({
        ...prev,
        model: modelId,
        conn: native ? prev.conn : 'on',
        anc: nextCaps.ancModes[prev.anc] ? prev.anc : Math.max(0, nextCaps.ancModes.indexOf(true)),
        page: next.isSoundcore && prev.page === 'test' ? 'overview' : prev.page,
      }));
      setLogs(initialPacketLog(next.name, next.isSoundcore));
      notify(`Switched to ${next.name}`);
    },
    [native, notify]
  );

  const handleSetAnc = useCallback(
    (mode: number) => {
      const names = ['Off', 'ANC', 'Adaptive', 'Transparency'];
      setState((prev) => ({
        ...prev,
        anc: mode,
        level: mode === 1 && prev.ancPick ? -1 : mode === 1 ? (prev.level >= 0 ? prev.level : prev.lvLast) : prev.level,
      }));
      addLog(
        'TX',
        `Set noise control: ${names[mode] || mode}`,
        model.isSoundcore
          ? `08 EE 00 00 00 06 81 0E 00 0${mode}`
          : `AA 0A 00 00 04 04 01 03 00 01 01 0${mode === 0 ? 1 : mode === 1 ? 2 : mode === 2 ? 8 : 4}`
      );
      if (native) {
        setNativeAncMode(mode, activeDeviceMac || undefined).then((res) => {
          if (!res.ok) {
            if (res.connecting) {
              pendingAncRef.current = mode;
            }
            notify(res.reason || 'Could not reach earbuds control channel');
          }
        });
      }
    },
    [addLog, model.isSoundcore, native, activeDeviceMac, notify]
  );

  const handleSetLevel = useCallback(
    (lv: number) => {
      const names = ['Mild', 'Moderate', 'Deep', 'Smart'];
      setState((prev) => ({ ...prev, level: lv, lvLast: lv }));
      addLog('TX', `Set ANC strength: ${names[lv] || lv}`, `AA 08 00 00 04 04 00 01 0${lv + 3}`);
    },
    [addLog]
  );

  const handleToggleSwitch = useCallback(
    (key: 'll' | 'hq' | 'sp' | 'wind' | 'hp' | 'dual' | 'wearAuto' | 'bass') => {
      setState((prev) => {
        const nextVal = !prev[key];
        const patch: Partial<AppState> = { [key]: nextVal };
        if (!model.isSoundcore && key === 'hq' && nextVal && prev.sp) {
          patch.sp = false;
          notify('Turned off 3D audio (runs exclusively with Hi-Res)');
        } else if (!model.isSoundcore && key === 'sp' && nextVal && prev.hq) {
          patch.hq = false;
          notify('Turned off Hi-Res audio (runs exclusively with 3D audio)');
        }
        addLog('TX', `Toggle ${key}: ${nextVal ? 'ON' : 'OFF'}`, `AA 08 00 00 02 10 00 01 ${nextVal ? '01' : '00'}`);
        return { ...prev, ...patch };
      });
    },
    [addLog, model.isSoundcore, notify]
  );

  const handleSelectOppoPreset = (name: string) => {
    const isTen = caps.eqFreqs.length >= 10;
    const base = isTen ? OPPO_PRESET_10 : OPPO_PRESETS;
    const gains = base[name] || state.eqCustomGains[name] || caps.eqFreqs.map(() => 0);
    setState((prev) => ({ ...prev, eqPreset: name, gains: [...gains] }));
    addLog('TX', `Apply EQ preset: ${name}`, `AA 0C 00 00 04 12 00 06 ${gains.slice(0, 6).map((g) => ((g + 10) & 0xff).toString(16).padStart(2, '0')).join(' ')}`);
  };

  const handleUpdateOppoGain = (index: number, value: number) => {
    setState((prev) => {
      const gains = [...prev.gains];
      while (gains.length < caps.eqFreqs.length) gains.push(0);
      gains[index] = value;
      const eqCustomGains = { ...prev.eqCustomGains };
      const isNamedCustom = prev.eqCustom.includes(prev.eqPreset);
      const nextPreset = isNamedCustom ? prev.eqPreset : 'Custom';
      if (isNamedCustom) {
        eqCustomGains[prev.eqPreset] = gains;
      }
      return { ...prev, eqPreset: nextPreset, gains, eqCustomGains };
    });
  };

  const handleSaveCustomEq = (slotIdx: number, name: string) => {
    setState((prev) => {
      const eqCustom = [...prev.eqCustom];
      const oldName = eqCustom[slotIdx];
      const eqCustomGains = { ...prev.eqCustomGains };
      const curve = oldName ? eqCustomGains[oldName] || [...prev.gains] : [...prev.gains];
      if (oldName && oldName !== name) delete eqCustomGains[oldName];
      eqCustom[slotIdx] = name;
      eqCustomGains[name] = curve;
      return { ...prev, eqCustom, eqCustomGains, eqPreset: name };
    });
    notify(`Saved preset "${name}"`);
  };

  const handleDeleteCustomEq = (slotIdx: number) => {
    setState((prev) => {
      const eqCustom = [...prev.eqCustom];
      const removed = eqCustom[slotIdx];
      eqCustom[slotIdx] = null;
      const eqCustomGains = { ...prev.eqCustomGains };
      if (removed) delete eqCustomGains[removed];
      return {
        ...prev,
        eqCustom,
        eqCustomGains,
        eqPreset: prev.eqPreset === removed ? 'Balanced' : prev.eqPreset,
        gains: prev.eqPreset === removed ? caps.eqFreqs.map(() => 0) : prev.gains,
      };
    });
  };

  const handleMouseMoveGlass = (e: React.MouseEvent<HTMLDivElement>) => {
    if (state.style !== 'glass') return;
    const target = (e.target as HTMLElement).closest('.card, .group > .row') as HTMLElement | null;
    if (!target) return;
    const r = target.getBoundingClientRect();
    target.style.setProperty('--mx', `${e.clientX - r.left}px`);
    target.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  const wallCss =
    state.colorMode === 'song' && nativeTrack && nativeTrack.primary != null
      ? buildBackdropFromTrack(nativeTrack)
      : state.style === 'glass'
        ? WALLS[state.wall]?.css || WALLS[0].css
        : 'var(--bg)';

  const batteryNote =
    native && state.conn === 'on' && state.battery.C == null
      ? state.battery.L == null
        ? 'Battery level is not exposed by Android for this headset.'
        : 'Case battery % is not exposed by Android for this model (shows combined OS %). '
      : null;

  const navigate = (page: PageId) => setState((prev) => ({ ...prev, page }));

  return (
    <div
      className="shell"
      style={{ background: wallCss }}
      onMouseMove={handleMouseMoveGlass}
    >
      <div ref={appRef} className="win app">
        <Sidebar
          page={state.page}
          onNavigate={navigate}
          isSoundcore={model.isSoundcore}
          devtools={state.devtools}
          conn={state.conn}
          modelName={model.name}
          onToggleConnect={handleToggleConnect}
          styleKey={`${state.style}-${state.theme}-${state.glassBg}`}
        />

        <main className="main">
          {state.page === 'overview' && (
            <OverviewPage
              state={state}
              model={model}
              caps={caps}
              batteryNote={batteryNote}
              nativeSong={
                nativeTrack && nativeTrack.title
                  ? {
                      title: nativeTrack.title,
                      artist: nativeTrack.artist,
                      color: nativeTrack.primary != null ? hex(nativeTrack.primary) : null,
                    }
                  : null
              }
              onOpenModelPicker={() => setDialog({ type: 'model' })}
              onDetectEarphones={() => setDialog({ type: 'detect' })}
              onToggleConnect={handleToggleConnect}
              onSetAnc={handleSetAnc}
              onSetLevel={handleSetLevel}
              onToggleSwitch={handleToggleSwitch}
              onOpenSpatialPicker={() => setDialog({ type: 'spatial' })}
              onNavigate={navigate}
              onUpdateSc={(patch) => updateSc(patch, 'Updated Soundcore ANC setting')}
            />
          )}

          {state.page === 'eq' && (
            <EqPage
              state={state}
              caps={caps}
              onSelectOppoPreset={handleSelectOppoPreset}
              onUpdateOppoGain={handleUpdateOppoGain}
              onOpenRenameCustom={(slotIdx, name) =>
                setDialog({ type: 'eqRename', slotIdx, initial: name || '' })
              }
              onDeleteCustom={handleDeleteCustomEq}
              onSelectScPreset={(id) => {
                const pr = SC_PRESETS.find((p) => p.id === id);
                updateSc(
                  { eqPreset: id, eqBands: pr ? [...pr.bands] : [0, 0, 0, 0, 0, 0, 0, 0] },
                  `Soundcore EQ preset: ${pr?.label || id}`,
                  `08 EE 00 00 00 02 81 10 00 0${id}`
                );
              }}
              onUpdateScBand={(idx, val) => {
                setState((prev) => {
                  const eqBands = [...prev.sc.eqBands];
                  eqBands[idx] = val;
                  return { ...prev, sc: { ...prev.sc, eqPreset: 0xfefe, eqBands } };
                });
              }}
              onToggleBass={() => handleToggleSwitch('bass')}
              onSetBassLevel={(lv) => update({ bassLv: lv }, `BassWave level: ${lv}`)}
              onSetBassBand={(bi, val) => {
                setState((prev) => {
                  const next: [number, number, number] = [...prev.bassBands] as [number, number, number];
                  next[bi] = val;
                  return { ...prev, bassBands: next };
                });
              }}
            />
          )}

          {state.page === 'gestures' && (
            <GesturesPage
              state={state}
              caps={caps}
              onPickOppoGesture={(side, rowId) => setDialog({ type: 'oppoGest', side, rowId })}
              onOpenHoldCycle={() => setDialog({ type: 'holdCycle' })}
              onToggleBothHoldGame={() =>
                update({ bothHoldGame: !state.bothHoldGame }, `Hold both game mode: ${!state.bothHoldGame ? 'on' : 'off'}`)
              }
              onUpdateScButtonsHalf={(buttonsHalf) => updateSc({ buttonsHalf })}
              onPickScGesture={(side, key) => setDialog({ type: 'scGest', side, key })}
              onResetScGestures={() => {
                updateSc(
                  {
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
                  },
                  'Reset Soundcore button mappings'
                );
                notify('Gestures reset to defaults');
              }}
            />
          )}

          {state.page === 'earbud' && (
            <EarbudSettingsPage
              state={state}
              model={model}
              caps={caps}
              onBack={() => navigate('overview')}
              onSetAnc={handleSetAnc}
              onToggleSwitch={handleToggleSwitch}
              onToggleConnect={handleToggleConnect}
              onDetectEarphones={() => setDialog({ type: 'detect' })}
              onOpenModelPicker={() => setDialog({ type: 'model' })}
              onOpenFind={() => setDialog({ type: 'find' })}
              onOpenFit={() => setDialog({ type: 'fit' })}
              onOpenPnc={() => setDialog({ type: 'pnc' })}
              onOpenScCycle={() => setDialog({ type: 'scCycle' })}
              onOpenFirmware={() => setDialog({ type: 'firmware' })}
              onUpdate={update}
              onUpdateSc={updateSc}
              onToggleDeviceConn={(id) => {
                setState((prev) => ({
                  ...prev,
                  devices: prev.devices.map((d) => (d.id === id ? { ...d, connected: !d.connected } : d)),
                }));
                addLog('TX', `Toggle multipoint device ${id}`);
              }}
              onForgetDevice={(id) => {
                setState((prev) => ({
                  ...prev,
                  devices: prev.devices.filter((d) => d.id !== id),
                }));
                notify('Device removed');
              }}
              onAddDevice={(name) => {
                const mac = Array.from({ length: 6 }, () =>
                  Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, '0')
                ).join(':');
                setState((prev) => ({
                  ...prev,
                  devices: [...prev.devices, { id: `d-${Date.now()}`, name, mac, connected: false }],
                }));
                notify(`Added ${name}`);
              }}
            />
          )}

          {state.page === 'settings' && (
            <SettingsPage
              state={state}
              nativeMedia={{
                native,
                hasPermission: mediaPermission,
                title: nativeTrack?.title || '',
                artist: nativeTrack?.artist || '',
              }}
              onUpdate={update}
              onNavigate={navigate}
              onToggleSongColors={() => {
                revealThemeChange(null, () =>
                  setState((prev) => ({
                    ...prev,
                    colorMode: prev.colorMode === 'song' ? 'accent' : 'song',
                  }))
                );
              }}
              onOpenLangPicker={() => setDialog({ type: 'lang' })}
              onOpenAncConnPicker={() => setDialog({ type: 'ancConn' })}
              onOpenKnownIssues={() => setDialog({ type: 'knownIssues' })}
            />
          )}

          {state.page === 'update' && <UpdatePage state={state} onUpdate={update} />}

          {state.page === 'privacy' && (
            <PrivacyPage
              state={state}
              onUpdate={update}
              onDisableAllOnline={() => {
                update({ count: false, updAuto: false, updBeta: false });
                notify('All online preferences disabled');
              }}
              onResetInstallId={() => {
                const installId = randomInstallId();
                update({ installId });
                notify('Install ID reset');
              }}
            />
          )}

          {state.page === 'about' && <AboutPage />}

          {state.page === 'dev' && (
            <DevToolsPage
              logs={logs}
              onReconnect={() => {
                setState((prev) => ({ ...prev, conn: 'off' }));
                window.setTimeout(handleToggleConnect, 150);
              }}
              onDisconnect={() => {
                update({ conn: 'off' }, 'Force disconnect', 'AA 06 00 00 01 00 00');
                notify('Disconnected');
              }}
              onClearLogs={() => setLogs([])}
              onCopyLogs={() => {
                const text = logs
                  .map((l) => `[${l.at}] ${l.dir} ${l.human}${l.hex ? ` | ${l.hex}` : ''}`)
                  .join('\n');
                navigator.clipboard?.writeText(text).then(
                  () => notify('Packet log copied'),
                  () => notify('Clipboard unavailable')
                );
              }}
            />
          )}

          {state.page === 'feedback' && (
            <FeedbackPage
              state={state}
              modelName={model.name}
              logs={logs}
              onToggleLog={() => update({ fblog: !state.fblog })}
              onPreview={(body) => setDialog({ type: 'preview', title: 'Report preview', body })}
              onNotify={notify}
            />
          )}

          {state.page === 'test' && !model.isSoundcore && (
            <TestPage
              model={model}
              caps={caps}
              onPreview={(body) => setDialog({ type: 'preview', title: 'Test summary preview', body })}
              onNotify={notify}
            />
          )}
        </main>

        <ModelPickerDialog
          open={dialog?.type === 'model'}
          styleMode={state.style}
          currentModelId={state.model}
          onClose={() => setDialog(null)}
          onSelect={handleSelectModel}
        />

        <EarbudDetectDialog
          open={dialog?.type === 'detect'}
          styleMode={state.style}
          onClose={() => setDialog(null)}
          onOpenManualPicker={() => setDialog({ type: 'model' })}
          onSelectDetected={(device: DetectedBluetoothDevice, matchedModelId: string | null) => {
            applyDetectedDevice(device, matchedModelId, false);
          }}
        />

        <PickDialog<number>
          open={dialog?.type === 'spatial'}
          styleMode={state.style}
          title="Spatial audio mode"
          scroll={false}
          value={state.spatialType}
          options={[
            { value: 0, label: 'Fixed', sub: 'Static 3D soundstage' },
            { value: 1, label: 'Head tracking', sub: 'Follows head movement' },
            { value: 2, label: 'Concert', sub: 'Wider room reverb' },
          ]}
          onClose={() => setDialog(null)}
          onSelect={(spatialType) => update({ spatialType }, `Spatial mode: ${spatialType}`)}
        />

        <PickDialog<number>
          open={dialog?.type === 'lang'}
          styleMode={state.style}
          title="Language"
          layout="grid"
          value={state.lang}
          options={LANGS.map((l, idx) => ({ value: idx, label: l }))}
          onClose={() => setDialog(null)}
          onSelect={(lang) => {
            update({ lang });
            notify(`Language preference saved: ${LANGS[lang]}`);
          }}
        />

        <PickDialog<string>
          open={dialog?.type === 'ancConn'}
          styleMode={state.style}
          title="Noise control on connect"
          value={state.ancOnConnect}
          options={ANC_CONN_OPTS.map(([k, label]) => ({ value: k, label }))}
          onClose={() => setDialog(null)}
          onSelect={(ancOnConnect) => update({ ancOnConnect })}
        />

        {dialog?.type === 'oppoGest' && (() => {
          const row = OPPO_GESTURE_ROWS.find((r) => r.id === dialog.rowId)!;
          return (
            <PickDialog<string>
              open
              styleMode={state.style}
              title={`${dialog.side === 'L' ? 'Left' : 'Right'} · ${row.label}`}
              value={state.gest[dialog.side][dialog.rowId]}
              options={row.options.map((k) => ({ value: k, label: OPPO_GESTURE_ACTIONS[k] || k }))}
              onClose={() => setDialog(null)}
              onSelect={(val) => {
                setState((prev) => {
                  const next = [...prev.gest[dialog.side]];
                  next[dialog.rowId] = val;
                  return { ...prev, gest: { ...prev.gest, [dialog.side]: next } };
                });
                addLog('TX', `Gesture ${dialog.side} ${row.label}: ${OPPO_GESTURE_ACTIONS[val] || val}`);
              }}
            />
          );
        })()}

        {dialog?.type === 'scGest' && (
          <PickDialog<string>
            open
            styleMode={state.style}
            title={`${dialog.side === 0 ? 'Left' : 'Right'} · ${dialog.key}`}
            value={state.sc.buttons[state.sc.buttonsHalf][dialog.key][dialog.side]}
            options={SC_GESTURE_OPTIONS}
            onClose={() => setDialog(null)}
            onSelect={(val) => {
              setState((prev) => {
                const half = prev.sc.buttonsHalf;
                const pair: [string, string] = [...prev.sc.buttons[half][dialog.key]] as [string, string];
                pair[dialog.side] = val;
                return {
                  ...prev,
                  sc: {
                    ...prev.sc,
                    buttons: {
                      ...prev.sc.buttons,
                      [half]: { ...prev.sc.buttons[half], [dialog.key]: pair },
                    },
                  },
                };
              });
              addLog('TX', `Soundcore button ${dialog.side === 0 ? 'L' : 'R'} ${dialog.key}: ${val}`);
            }}
          />
        )}

        <MultiPickDialog
          open={dialog?.type === 'holdCycle'}
          styleMode={state.style}
          title="Press and hold cycle"
          subtitle="Choose at least 2 modes to cycle between"
          minSelected={2}
          selected={state.holdCycle}
          options={[
            { value: 'off', label: 'Off' },
            { value: 'anc', label: 'Noise cancellation' },
            { value: 'adaptive', label: 'Adaptive' },
            { value: 'transp', label: 'Transparency' },
          ]}
          onClose={() => setDialog(null)}
          onSave={(holdCycle) => update({ holdCycle }, `Hold cycle: ${holdCycle.join('/')}`)}
        />

        <MultiPickDialog
          open={dialog?.type === 'scCycle'}
          styleMode={state.style}
          title="Noise mode cycle"
          subtitle="Select at least 2 modes for Soundcore hold cycling"
          minSelected={2}
          selected={[
            state.sc.cycle.anc ? 'anc' : '',
            state.sc.cycle.adaptive ? 'adaptive' : '',
            state.sc.cycle.transparency ? 'transparency' : '',
            state.sc.cycle.normal ? 'normal' : '',
          ].filter(Boolean)}
          options={[
            { value: 'anc', label: 'Noise cancellation' },
            { value: 'adaptive', label: 'Adaptive' },
            { value: 'transparency', label: 'Transparency' },
            { value: 'normal', label: 'Normal' },
          ]}
          onClose={() => setDialog(null)}
          onSave={(vals) =>
            updateSc(
              {
                cycle: {
                  anc: vals.includes('anc'),
                  adaptive: vals.includes('adaptive'),
                  transparency: vals.includes('transparency'),
                  normal: vals.includes('normal'),
                },
              },
              `Soundcore cycle: ${vals.join('/')}`
            )
          }
        />

        <FindBudsDialog
          open={dialog?.type === 'find'}
          styleMode={state.style}
          isSoundcore={model.isSoundcore}
          wornL={state.wear.L === 'In ear'}
          wornR={state.wear.R === 'In ear'}
          onClose={() => setDialog(null)}
          onLog={(msg, hexCode) => addLog('TX', msg, hexCode)}
        />

        <FitTestDialog
          open={dialog?.type === 'fit'}
          styleMode={state.style}
          wornL={state.wear.L === 'In ear'}
          wornR={state.wear.R === 'In ear'}
          onClose={() => setDialog(null)}
          onLog={(msg, hexCode) => addLog('TX', msg, hexCode)}
        />

        <PersonalizedAncDialog
          open={dialog?.type === 'pnc'}
          styleMode={state.style}
          pncOn={state.pncOn}
          onClose={() => setDialog(null)}
          onComplete={() => update({ pncOn: true }, 'Personalized ANC calibration stored')}
        />

        <KnownIssuesDialog
          open={dialog?.type === 'knownIssues'}
          styleMode={state.style}
          model={model}
          caps={caps}
          onClose={() => setDialog(null)}
        />

        <ConfirmDialog
          open={dialog?.type === 'firmware'}
          styleMode={state.style}
          title="Firmware & device info"
          infoOnly
          body={[
            `Model: ${model.name}`,
            `Model ID: ${model.id}`,
            `Brand: ${model.brand}`,
            `Firmware: ${state.firmware}`,
            model.isSoundcore ? `Serial: ${state.sc.serial}` : `Codecs: ${caps.codecs.join(', ') || 'SBC, AAC'}`,
            '',
            native
              ? 'Native Android mode: reads paired devices, OS battery metadata, and active music app artwork colors. Vendor RFCOMM ANC/EQ commands remain simulated.'
              : 'Mode: Browser simulator (real RFCOMM/SPP and native media sessions unavailable in browsers).',
          ].join('\n')}
          onClose={() => setDialog(null)}
        />

        {dialog?.type === 'eqRename' && (
          <EqRenameDialog
            open
            styleMode={state.style}
            title={dialog.initial ? 'Rename preset' : 'Save custom preset'}
            initial={dialog.initial}
            onClose={() => setDialog(null)}
            onSave={(name) => handleSaveCustomEq(dialog.slotIdx, name)}
          />
        )}

        {dialog?.type === 'preview' && (
          <ConfirmDialog
            open
            styleMode={state.style}
            title={dialog.title}
            infoOnly
            body={dialog.body}
            onClose={() => setDialog(null)}
          />
        )}

        <Toast message={toast} />
      </div>
    </div>
  );
};
