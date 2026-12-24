import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './components/Icon';
import { Sidebar } from './components/Sidebar';
import { TrayPanel } from './components/TrayPanel';
import { Toast } from './components/Toast';
import { NowPlayingCard } from './components/NowPlayingCard';
import { PWAInstallButton } from './components/PWAInstallButton';
import {
  ConfirmDialog,
  EarbudDetectDialog,
  EqRenameDialog,
  FindBudsDialog,
  FitTestDialog,
  HearingTestDialog,
  KnownIssuesDialog,
  ModelPickerDialog,
  MultiPickDialog,
  PersonalizedAncDialog,
  PickDialog,
} from './components/Dialogs';
import { DetectedBluetoothDevice } from './lib/earbudScanner';
import { OverviewPage } from './pages/OverviewPage';
import { EqPage } from './pages/EqPage';
import { HearingPage } from './pages/HearingPage';
import { GesturesPage } from './pages/GesturesPage';
import { EarbudSettingsPage } from './pages/EarbudSettingsPage';
import { AppearancePage } from './pages/AppearancePage';
import { SettingsPage } from './pages/SettingsPage';
import { UpdatePage } from './pages/UpdatePage';
import { PrivacyPage } from './pages/PrivacyPage';
import { AboutPage } from './pages/AboutPage';
import { DevToolsPage } from './pages/DevToolsPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { TestPage } from './pages/TestPage';
import { findModel, getCapabilities } from './lib/models';
import { pixelize, setDotStyle } from './lib/dotArt';
import { applyPalette, blend, hex, PalettePreset, PaletteTokens, resolvePalette, revealThemeChange, WALLS } from './lib/palette';
import {
  buildSongBackdropCss,
  colorFromSpectrum,
  extractColorsFromImage,
  moodFromSpectrum,
  SAMPLE_SONGS,
  SongOverview,
  songSynth,
} from './lib/songColor';
import { initialPacketLog, loadState, nowTime, randomInstallId, saveState } from './lib/state';
import { useOnlineStatus } from './lib/usePWAInstall';
import {
  ANC_CONN_OPTS,
  CORNERS,
  LANGS,
  OPPO_GESTURE_ACTIONS,
  OPPO_GESTURE_ROWS,
  OPPO_PRESET_10,
  OPPO_PRESETS,
  SC_PRESETS,
} from './lib/strings';
import { AppState, AppStyle, BuiltinTheme, PacketLogEntry, PageId } from './lib/types';

const SC_GESTURE_OPTIONS = [
  { value: 'none', label: 'No action' },
  { value: 'playPause', label: 'Play/Pause' },
  { value: 'next', label: 'Next track' },
  { value: 'previous', label: 'Previous track' },
  { value: 'volUp', label: 'Volume up' },
  { value: 'volDown', label: 'Volume down' },
  { value: 'assistant', label: 'Voice assistant' },
  { value: 'noiseMode', label: 'Ambient sound' },
  { value: 'gameMode', label: 'Game mode' },
];

type ActiveDialog =
  | null
  | { type: 'model' }
  | { type: 'detect' }
  | { type: 'spatial' }
  | { type: 'lang' }
  | { type: 'corner' }
  | { type: 'ancConn' }
  | { type: 'oppoGest'; side: 'L' | 'R'; rowId: number }
  | { type: 'scGest'; side: 0 | 1; key: 'single' | 'double' | 'triple' | 'hold' }
  | { type: 'holdCycle' }
  | { type: 'scCycle' }
  | { type: 'find' }
  | { type: 'fit' }
  | { type: 'hearingTest' }
  | { type: 'pnc' }
  | { type: 'knownIssues' }
  | { type: 'firmware' }
  | { type: 'eqRename'; slotIdx: number; initial: string }
  | { type: 'preview'; title: string; body: string };

export const App: React.FC = () => {
  const [state, setState] = useState<AppState>(() => loadState());
  const [sysLight, setSysLight] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: light)').matches
      : false
  );
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const appRef = useRef<HTMLDivElement>(null);
  const [dialog, setDialog] = useState<ActiveDialog>(null);
  const isOnline = useOnlineStatus();

  // Song color & playback state
  const [songs, setSongs] = useState<SongOverview[]>(() => SAMPLE_SONGS);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [bars, setBars] = useState<number[]>([0.24, 0.42, 0.65, 0.38, 0.54, 0.28]);
  const [liveSeed, setLiveSeed] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioAnalyserRef = useRef<AnalyserNode | null>(null);
  const audioDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const audioSrcRef = useRef<MediaElementAudioSourceNode | null>(null);

  const activeSong = useMemo(
    () => songs.find((s) => s.id === state.songId) || songs[0],
    [songs, state.songId]
  );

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

  const addLog = useCallback((dir: 'TX' | 'RX' | 'NOTE', human: string, hex?: string) => {
    setLogs((prev) => [...prev.slice(-199), { at: nowTime(), dir, human, hex }]);
  }, []);

  const update = useCallback(
    (patch: Partial<AppState>, logMsg?: string, hex?: string) => {
      setState((prev) => ({ ...prev, ...patch }));
      if (logMsg) addLog('TX', logMsg, hex);
    },
    [addLog]
  );

  const updateSc = useCallback(
    (patch: Partial<AppState['sc']>, logMsg?: string, hex?: string) => {
      setState((prev) => ({ ...prev, sc: { ...prev.sc, ...patch } }));
      if (logMsg) addLog('TX', logMsg, hex);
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

  const songSeed = useMemo(
    () => (state.songReactive && playing && liveSeed != null ? liveSeed : activeSong.primary),
    [state.songReactive, playing, liveSeed, activeSong.primary]
  );

  // Audio playback engine for built-in chords and uploaded audio files
  useEffect(() => {
    const el = audioRef.current;
    if (!playing) {
      songSynth.stop();
      if (el) el.pause();
      setLiveSeed(null);
      return;
    }

    if (activeSong.audioUrl && el) {
      songSynth.stop();
      if (el.src !== activeSong.audioUrl) {
        el.src = activeSong.audioUrl;
        el.currentTime = progress;
      }
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          const src = ctx.createMediaElementSource(el);
          src.connect(analyser);
          analyser.connect(ctx.destination);
          audioCtxRef.current = ctx;
          audioAnalyserRef.current = analyser;
          audioSrcRef.current = src;
          audioDataRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        }
      }
      audioCtxRef.current?.resume().catch(() => {});
      el.play().catch(() => {});
    } else if (activeSong.chordHz) {
      if (el) el.pause();
      songSynth.start(activeSong.chordHz, activeSong.bpm);
    }

    const tick = window.setInterval(() => {
      if (activeSong.audioUrl && el) {
        if (!Number.isNaN(el.currentTime)) setProgress(el.currentTime);
        const analyser = audioAnalyserRef.current;
        const data = audioDataRef.current;
        if (analyser && data) {
          analyser.getByteFrequencyData(data);
          const n = data.length;
          const avg = (a: number, b: number) => {
            let s = 0;
            const end = Math.min(n, b);
            for (let i = a; i < end; i++) s += data[i];
            return end > a ? s / ((end - a) * 255) : 0;
          };
          const bass = Math.min(1, avg(0, 4) * 1.4);
          const mid = Math.min(1, avg(4, 12) * 1.7);
          const treble = Math.min(1, avg(12, 24) * 2.2);
          setBars([avg(0, 2), avg(2, 5), avg(5, 8), avg(8, 12), avg(12, 16), avg(16, 22)].map((v) => Math.max(0.14, Math.min(1, v * 1.6))));
          if (state.songReactive) {
            const specColor = colorFromSpectrum(bass, mid, treble, activeSong.primary);
            setLiveSeed(blend(activeSong.primary, specColor, 0.35));
          }
          const mInfo = moodFromSpectrum(bass, mid, treble);
          setSongs((prev) =>
            prev.map((s) => (s.id === activeSong.id ? { ...s, mood: mInfo.mood, energy: mInfo.energy, summary: mInfo.summary } : s))
          );
        }
      } else {
        setProgress((p) => (p + 0.16 >= activeSong.duration ? 0 : p + 0.16));
        const sp = songSynth.sample();
        setBars(sp.bars);
        if (state.songReactive) {
          const specColor = colorFromSpectrum(sp.bass, sp.mid, sp.treble, activeSong.primary);
          setLiveSeed(blend(activeSong.primary, specColor, 0.28));
        }
      }
    }, 160);

    return () => {
      window.clearInterval(tick);
      songSynth.stop();
    };
  }, [playing, activeSong.id, activeSong.audioUrl, state.songReactive]);

  useEffect(() => () => {
    songSynth.stop();
    audioCtxRef.current?.close().catch(() => {});
  }, []);

  const handleSelectSong = useCallback(
    (id: string) => {
      const target = songs.find((s) => s.id === id);
      if (!target) return;
      revealThemeChange(null, () => {
        setState((prev) => ({ ...prev, songId: id, colorMode: 'song' }));
        setProgress(0);
        setLiveSeed(null);
      });
      addLog('NOTE', `Song palette synced: ${target.title} (${hex(target.primary)})`);
      notify(`Colors matched to ${target.title}`);
    },
    [songs, addLog, notify]
  );

  const handleStepSong = useCallback(
    (dir: -1 | 1) => {
      const idx = songs.findIndex((s) => s.id === activeSong.id);
      const next = songs[(idx + dir + songs.length) % songs.length];
      if (next) handleSelectSong(next.id);
    },
    [songs, activeSong.id, handleSelectSong]
  );

  const handleUploadSongOrCover = useCallback(
    async (file: File) => {
      const url = URL.createObjectURL(file);
      if (file.type.startsWith('image/')) {
        const extracted = await extractColorsFromImage(url);
        setSongs((prev) =>
          prev.map((s) =>
            s.id === activeSong.id
              ? { ...s, coverUrl: url, primary: extracted.primary, secondary: extracted.secondary, tertiary: extracted.tertiary, mood: extracted.mood, summary: extracted.summary }
              : s
          )
        );
        revealThemeChange(null, () => {
          setState((prev) => ({ ...prev, colorMode: 'song' }));
          setLiveSeed(null);
        });
        notify(`Extracted colors from cover (${extracted.mood})`);
      } else if (file.type.startsWith('audio/')) {
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
        const tempAudio = new Audio(url);
        const dur = await new Promise<number>((res) => {
          tempAudio.addEventListener('loadedmetadata', () => res(Number.isFinite(tempAudio.duration) ? tempAudio.duration : 180), { once: true });
          tempAudio.addEventListener('error', () => res(180), { once: true });
        });
        const id = `local-${Date.now()}`;
        const newSong: SongOverview = {
          id,
          title: cleanTitle,
          artist: 'Local audio file',
          genre: 'Live analysis',
          mood: 'Analyzing',
          summary: 'Playing your local audio file and shifting app colors in real time from bass, mid, and treble energy.',
          bpm: 0,
          energy: 0.5,
          valence: 0.5,
          duration: dur,
          primary: activeSong.primary,
          secondary: activeSong.secondary,
          tertiary: activeSong.tertiary,
          audioUrl: url,
          isCustom: true,
        };
        setSongs((prev) => [...prev, newSong]);
        setState((prev) => ({ ...prev, songId: id, colorMode: 'song', songReactive: true }));
        setProgress(0);
        setPlaying(true);
        notify(`Playing "${cleanTitle}" — matching colors live`);
      }
    },
    [activeSong, notify]
  );

  const palette = useMemo(
    () =>
      resolvePalette({
        colorMode: state.colorMode,
        theme: state.theme,
        auto: state.auto,
        autoDark: state.autoDark,
        sysLight,
        accent: state.accent,
        presets: state.presets,
        activePreset: state.activePreset,
        wall: state.wall,
        songSeed,
      }),
    [
      state.colorMode,
      state.theme,
      state.auto,
      state.autoDark,
      sysLight,
      state.accent,
      state.presets,
      state.activePreset,
      state.wall,
      songSeed,
    ]
  );

  // Apply palette, dot art style, and connection class
  useEffect(() => {
    applyPalette(palette, state.style, state.glassBg, model.isSoundcore ? 'soundcore' : 'oppo');
    setDotStyle(state.style);
    document.documentElement.classList.toggle('off', state.conn !== 'on');
    document.documentElement.classList.toggle('cing', state.conn === 'connecting');
  }, [palette, state.style, state.glassBg, model.isSoundcore, state.conn]);

  useEffect(() => {
    if (state.style !== 'pixel' || !appRef.current) return;
    const raf = requestAnimationFrame(() => pixelize(appRef.current, state.style));
    const t = window.setTimeout(() => pixelize(appRef.current, state.style), 80);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [state.style, state.page, state.view, state.anc, state.conn, state.model, state.sc.buttonsHalf, state.colorMode]);

  // Redirect off hidden pages when switching to Soundcore
  useEffect(() => {
    if (model.isSoundcore && (state.page === 'hearing' || state.page === 'test')) {
      setState((prev) => ({ ...prev, page: 'overview' }));
    }
  }, [model.isSoundcore, state.page]);

  const handleToggleConnect = useCallback(() => {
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
      }, 650);
    }
  }, [state.conn, model.name, model.isSoundcore, addLog, notify]);

  const handleSelectModel = useCallback(
    (modelId: string) => {
      const next = findModel(modelId);
      const nextCaps = getCapabilities(next);
      setState((prev) => ({
        ...prev,
        model: modelId,
        conn: 'on',
        anc: nextCaps.ancModes[prev.anc] ? prev.anc : Math.max(0, nextCaps.ancModes.indexOf(true)),
        page: next.isSoundcore && (prev.page === 'hearing' || prev.page === 'test') ? 'overview' : prev.page,
      }));
      setLogs(initialPacketLog(next.name, next.isSoundcore));
      notify(`Switched to ${next.name}`);
    },
    [notify]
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
        model.isSoundcore ? `08 EE 00 00 00 06 81 0E 00 0${mode}` : `AA 08 00 00 04 04 00 01 0${mode}`
      );
    },
    [addLog, model.isSoundcore]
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
        // Mutual exclusion matching real earbuds (KnownIssues: hires_spatial)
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

  const handleChangeStyle = (style: AppStyle, ev: React.MouseEvent<HTMLButtonElement>) => {
    revealThemeChange(ev, () => setState((prev) => ({ ...prev, style })));
  };

  const handleChangeTheme = (theme: BuiltinTheme, ev: React.MouseEvent<HTMLButtonElement>) => {
    revealThemeChange(ev, () =>
      setState((prev) => ({
        ...prev,
        theme,
        auto: false,
        autoDark: theme === 'white' ? prev.autoDark : theme,
      }))
    );
  };

  const handlePickAccent = (color: number) => {
    setState((prev) => ({
      ...prev,
      accent: color,
      recentColors: [color, ...prev.recentColors.filter((x) => x !== color)].slice(0, 6),
    }));
  };

  const handleCreatePreset = () => {
    const id = `p-${Date.now()}`;
    const nextPreset: PalettePreset = {
      id,
      name: `Palette ${state.presets.length + 1}`,
      bg: palette.bg,
      card: palette.card,
      accent: palette.accent,
      text: palette.text,
      text2: palette.text2,
      outline: palette.outline,
    };
    setState((prev) => ({
      ...prev,
      presets: [...prev.presets, nextPreset].slice(0, 3),
      activePreset: id,
    }));
  };

  const handleUpdatePresetToken = (key: keyof PaletteTokens, color: number) => {
    setState((prev) => ({
      ...prev,
      presets: prev.presets.map((pr) => (pr.id === prev.activePreset ? { ...pr, [key]: color } : pr)),
    }));
  };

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
      if (prev.eqCustom.includes(prev.eqPreset)) {
        eqCustomGains[prev.eqPreset] = gains;
      }
      return { ...prev, gains, eqCustomGains };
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
    state.colorMode === 'song'
      ? buildSongBackdropCss({ ...activeSong, primary: songSeed })
      : WALLS[state.wall]?.css || WALLS[0].css;
  const navigate = (page: PageId) => setState((prev) => ({ ...prev, page }));

  return (
    <div className="wrap">
      <audio
        ref={audioRef}
        hidden
        onEnded={() => handleStepSong(1)}
      />
      <div className="pbar">
        <div className="ptitle">
          <Icon name="budR" />
          <span>QuickBuds</span>
        </div>

        <div className="pgrp" role="group" aria-label="View mode">
          <button
            type="button"
            className="pbtn"
            aria-pressed={state.view === 'window'}
            onClick={() => update({ view: 'window' })}
          >
            Window
          </button>
          <button
            type="button"
            className="pbtn"
            aria-pressed={state.view === 'tray'}
            onClick={() => update({ view: 'tray' })}
          >
            Tray panel
          </button>
        </div>

        <div className="pgrp" role="group" aria-label="Wallpaper">
          {WALLS.map((w, idx) => (
            <button
              key={w.name}
              type="button"
              className="wdot"
              title={w.name}
              aria-label={`Wallpaper ${w.name}`}
              aria-pressed={state.wall === idx}
              style={{ background: w.css }}
              onClick={() => update({ wall: idx })}
            />
          ))}
        </div>

        <button
          type="button"
          className="pbtn songpill"
          style={{ border: '1px solid var(--page-line)' }}
          title="Cycle song overview palette"
          onClick={() => handleStepSong(1)}
        >
          <span className="npdot" style={{ background: hex(songSeed) }} />
          <span>{activeSong.title}</span>
        </button>

        <button
          type="button"
          className="pbtn"
          style={{ border: '1px solid var(--page-line)' }}
          onClick={() => setDialog({ type: 'model' })}
        >
          {model.name}
        </button>

        <PWAInstallButton styleMode={state.style} variant="bar" />

        <span className="simnote">
          {isOnline ? 'Simulated Bluetooth mode' : 'Offline · using cached app'}
        </span>
      </div>

      <div
        className={`desk ${state.view === 'tray' ? 'tray-view' : ''}`}
        style={{ background: wallCss }}
        onMouseMove={handleMouseMoveGlass}
      >
        {state.view === 'tray' ? (
          <div ref={appRef} style={{ position: 'relative' }}>
            <TrayPanel
              state={state}
              model={model}
              caps={caps}
              onExpand={() => update({ view: 'window' })}
              onOpenModelPicker={() => setDialog({ type: 'model' })}
              onSetAnc={handleSetAnc}
              onSetLevel={handleSetLevel}
              onToggleSwitch={handleToggleSwitch}
              onToggleConnect={handleToggleConnect}
            />
            <Toast message={toast} />
          </div>
        ) : (
          <div ref={appRef} className="win app">
            <div className="caps">
              <button
                type="button"
                className="cap"
                title="Tray panel"
                aria-label="Switch to tray panel"
                onClick={() => update({ view: 'tray' })}
              >
                <Icon name="tray" />
              </button>
            </div>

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
                  nowPlayingNode={
                    <NowPlayingCard
                      song={activeSong}
                      songs={songs}
                      playing={playing}
                      progress={progress}
                      bars={bars}
                      syncColors={state.colorMode === 'song'}
                      reactive={state.songReactive}
                      onTogglePlay={() => setPlaying((p) => !p)}
                      onPrev={() => handleStepSong(-1)}
                      onNext={() => handleStepSong(1)}
                      onSeek={(sec) => {
                        setProgress(sec);
                        if (activeSong.audioUrl && audioRef.current) {
                          audioRef.current.currentTime = sec;
                        }
                      }}
                      onSelectSong={handleSelectSong}
                      onToggleSyncColors={() =>
                        revealThemeChange(null, () =>
                          setState((prev) => ({
                            ...prev,
                            colorMode: prev.colorMode === 'song' ? 'wallpaper' : 'song',
                          }))
                        )
                      }
                      onToggleReactive={() => update({ songReactive: !state.songReactive })}
                      onUploadFile={handleUploadSongOrCover}
                    />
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

              {state.page === 'hearing' && !model.isSoundcore && (
                <HearingPage
                  state={state}
                  onToggleGolden={() => handleToggleSwitch('hp')}
                  onToggleSide={(side) =>
                    update(side === 'L' ? { showL: !state.showL } : { showR: !state.showR })
                  }
                  onSelectProfile={(id) => {
                    update({ activeHearingId: id }, `Applied hearing profile: ${id}`);
                    notify('Hearing profile applied');
                  }}
                  onDeleteProfile={(id) => {
                    setState((prev) => {
                      const next = prev.hearingProfiles.filter((p) => p.id !== id);
                      return {
                        ...prev,
                        hearingProfiles: next,
                        activeHearingId: prev.activeHearingId === id ? next[0]?.id ?? null : prev.activeHearingId,
                      };
                    });
                  }}
                  onOpenTest={() => setDialog({ type: 'hearingTest' })}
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

              {state.page === 'appearance' && (
                <AppearancePage
                  state={state}
                  palette={palette}
                  songs={songs}
                  activeSong={activeSong}
                  onSelectSong={handleSelectSong}
                  onToggleSongReactive={() => update({ songReactive: !state.songReactive })}
                  onChangeStyle={handleChangeStyle}
                  onChangeTheme={handleChangeTheme}
                  onToggleAuto={() => update({ auto: !state.auto })}
                  onChangeColorMode={(colorMode) => update({ colorMode })}
                  onPickAccent={handlePickAccent}
                  onPickGlassBg={(glassBg) => update({ glassBg })}
                  onPickWall={(wall) => update({ wall })}
                  onCreatePreset={handleCreatePreset}
                  onSelectPreset={(activePreset) => update({ activePreset })}
                  onDeletePreset={(id) =>
                    setState((prev) => {
                      const presets = prev.presets.filter((p) => p.id !== id);
                      return {
                        ...prev,
                        presets,
                        activePreset: prev.activePreset === id ? presets[0]?.id ?? null : prev.activePreset,
                      };
                    })
                  }
                  onUpdatePresetToken={handleUpdatePresetToken}
                  onChangeEditTok={(editTok) => update({ editTok })}
                />
              )}

              {state.page === 'settings' && (
                <SettingsPage
                  state={state}
                  onUpdate={update}
                  onNavigate={navigate}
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
                const nextModelId = matchedModelId || state.model;
                const nextModel = findModel(nextModelId);
                const nextCaps = getCapabilities(nextModel);
                setState((prev) => ({
                  ...prev,
                  model: nextModelId,
                  conn: device.connected ? 'on' : 'off',
                  anc: nextCaps.ancModes[prev.anc] ? prev.anc : Math.max(0, nextCaps.ancModes.indexOf(true)),
                  battery:
                    device.battery != null
                      ? { L: device.battery, C: prev.battery.C, R: device.battery }
                      : prev.battery,
                  page:
                    nextModel.isSoundcore && (prev.page === 'hearing' || prev.page === 'test')
                      ? 'overview'
                      : prev.page,
                }));
                addLog(
                  'RX',
                  `Detected ${device.name} (${device.mac}) · ${device.connected ? 'connected' : 'paired'}${device.battery != null ? ` · OS battery ${device.battery}%` : ''}`
                );
                const batNote = device.battery != null ? ` · ${device.battery}%` : '';
                const matchNote = matchedModelId ? ` (matched ${nextModel.name})` : '';
                notify(
                  `${device.name}${batNote}${matchNote} — ANC/EQ controls remain simulated`
                );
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

            <PickDialog<number>
              open={dialog?.type === 'corner'}
              styleMode={state.style}
              title="Panel corner"
              scroll={false}
              value={state.panelCorner}
              options={CORNERS.map((c, idx) => ({ value: idx, label: c }))}
              onClose={() => setDialog(null)}
              onSelect={(panelCorner) => update({ panelCorner })}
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
                state.sc.cycle.transparency ? 'transparency' : '',
                state.sc.cycle.normal ? 'normal' : '',
              ].filter(Boolean)}
              options={[
                { value: 'anc', label: 'Noise cancellation' },
                { value: 'transparency', label: 'Transparency' },
                { value: 'normal', label: 'Normal' },
              ]}
              onClose={() => setDialog(null)}
              onSave={(vals) =>
                updateSc({
                  cycle: {
                    anc: vals.includes('anc'),
                    transparency: vals.includes('transparency'),
                    normal: vals.includes('normal'),
                  },
                }, `Soundcore cycle: ${vals.join('/')}`)
              }
            />

            <FindBudsDialog
              open={dialog?.type === 'find'}
              styleMode={state.style}
              isSoundcore={model.isSoundcore}
              wornL={state.wear.L === 'In ear'}
              wornR={state.wear.R === 'In ear'}
              onClose={() => setDialog(null)}
              onLog={(msg, hex) => addLog('TX', msg, hex)}
            />

            <FitTestDialog
              open={dialog?.type === 'fit'}
              styleMode={state.style}
              wornL={state.wear.L === 'In ear'}
              wornR={state.wear.R === 'In ear'}
              onClose={() => setDialog(null)}
              onLog={(msg, hex) => addLog('TX', msg, hex)}
            />

            <HearingTestDialog
              open={dialog?.type === 'hearingTest'}
              styleMode={state.style}
              onClose={() => setDialog(null)}
              onSaveProfile={(name, left, right) => {
                const id = `hp-${Date.now()}`;
                setState((prev) => ({
                  ...prev,
                  hearingProfiles: [...prev.hearingProfiles, { id, name, left, right }].slice(0, 10),
                  activeHearingId: id,
                  hp: true,
                }));
                notify(`Saved hearing profile "${name}"`);
              }}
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
                'Mode: Browser simulator (real RFCOMM/SPP transport unavailable in browsers).',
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
        )}
      </div>
    </div>
  );
};
