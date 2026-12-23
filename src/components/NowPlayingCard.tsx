import React, { useRef } from 'react';
import { Icon } from './Icon';
import { Switch } from './Switch';
import { hex } from '../lib/palette';
import { buildCoverGradient, formatTimeSec, SongOverview } from '../lib/songColor';

interface NowPlayingCardProps {
  song: SongOverview;
  songs: SongOverview[];
  playing: boolean;
  progress: number; // seconds
  bars: number[]; // 6 values 0..1
  syncColors: boolean;
  reactive: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onSelectSong: (id: string) => void;
  onToggleSyncColors: () => void;
  onToggleReactive: () => void;
  onUploadFile: (file: File) => void;
}

export const NowPlayingCard: React.FC<NowPlayingCardProps> = ({
  song,
  songs,
  playing,
  progress,
  bars,
  syncColors,
  reactive,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onSelectSong,
  onToggleSyncColors,
  onToggleReactive,
  onUploadFile,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const pct = song.duration > 0 ? Math.min(100, (progress / song.duration) * 100) : 0;

  return (
    <div className="card npcard" style={{ '--i': 1 } as React.CSSProperties}>
      <div className="nptop">
        <div
          className="npcov"
          style={{ background: song.coverUrl ? undefined : buildCoverGradient(song) }}
          aria-hidden="true"
        >
          {song.coverUrl && <img src={song.coverUrl} alt="" />}
          <div className="npbars">
            {bars.map((b, i) => (
              <i key={i} style={{ height: `${Math.max(3, Math.round((playing ? b : 0.22 + (i % 3) * 0.12) * 18))}px` }} />
            ))}
          </div>
        </div>

        <div className="npinfo">
          <div className="nptitle">{song.title}</div>
          <div className="npartist">{song.artist}</div>
          <div className="npmeta">
            <span>{song.genre}</span>
            <span>·</span>
            <span>{song.mood}</span>
            <span>·</span>
            <span>{song.bpm > 0 ? `${song.bpm} BPM` : 'Live audio'}</span>
            <span className="npswatch" title="Extracted song palette">
              <i style={{ background: hex(song.primary) }} />
              <i style={{ background: hex(song.secondary) }} />
              <i style={{ background: hex(song.tertiary) }} />
            </span>
          </div>
        </div>

        <div className="npctrls">
          <button type="button" className="btn icon press" aria-label="Previous song" onClick={onPrev}>
            <Icon name="back" />
          </button>
          <button
            type="button"
            className={`btn press ${playing ? 'pri' : ''}`}
            aria-label={playing ? 'Pause song' : 'Play song'}
            onClick={onTogglePlay}
          >
            {playing ? 'Pause' : 'Play'}
          </button>
          <button type="button" className="btn icon press" aria-label="Next song" onClick={onNext}>
            <Icon name="chev" />
          </button>
        </div>
      </div>

      <div className="npprog">
        <span>{formatTimeSec(progress)}</span>
        <input
          type="range"
          className="range"
          min={0}
          max={Math.max(1, Math.floor(song.duration))}
          value={Math.min(Math.floor(song.duration), Math.floor(progress))}
          style={{ '--p': `${pct}%` } as React.CSSProperties}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Song progress"
        />
        <span>{formatTimeSec(song.duration)}</span>
      </div>

      <div className="npsummary">{song.summary}</div>

      <div className="npfoot">
        <div className="npchips">
          {songs.map((s) => (
            <button
              key={s.id}
              type="button"
              className="chip press"
              style={{ height: 24, padding: '0 8px', fontSize: 11 }}
              aria-pressed={s.id === song.id}
              onClick={() => onSelectSong(s.id)}
            >
              <span className="npdot" style={{ background: hex(s.primary) }} />
              <span>{s.title}</span>
            </button>
          ))}
          <input
            ref={fileRef}
            type="file"
            accept="audio/*,image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadFile(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className="btn press"
            style={{ height: 24, padding: '0 9px', fontSize: 11 }}
            onClick={() => fileRef.current?.click()}
            title="Load your own audio file or album cover image"
          >
            <Icon name="plus" />
            <span>Audio / cover</span>
          </button>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span className="s" style={{ margin: 0 }}>Match song</span>
            <Switch checked={syncColors} onChange={onToggleSyncColors} label="Match app color to song" />
          </div>
          {syncColors && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span className="s" style={{ margin: 0 }}>Live pulse</span>
              <Switch checked={reactive} onChange={onToggleReactive} label="Live frequency color shift" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
