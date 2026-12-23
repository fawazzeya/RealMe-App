// Web Audio API tone generator matching SoundcoreFindSheet / SC_FIND in desktop-tauri/ui/app.js.
// 3 beeps of 120 ms every 200 ms each second at 2400 Hz, stepping up volume each second.

const SC_FIND_HZ = 2400;
const SC_FIND_STEPS = [0.15, 0.25, 0.4, 0.6, 0.8, 1.0];

class FindAudioEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private side = -1;

  get activeSide() {
    return this.side;
  }

  play(side: 0 | 1 | 2) {
    this.stop();
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const merger = ctx.createChannelMerger(2);
    merger.connect(ctx.destination);
    this.ctx = ctx;
    this.side = side;

    const chans = side === 2 ? [0, 1] : [side];
    const t0 = ctx.currentTime + 0.05;
    let next = 0;

    const beep = (at: number, level: number) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = SC_FIND_HZ;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.35 * level, at + 0.005);
      g.gain.setValueAtTime(0.35 * level, at + 0.115);
      g.gain.linearRampToValueAtTime(0, at + 0.12);
      o.connect(g);
      chans.forEach((c) => g.connect(merger, 0, c));
      o.start(at);
      o.stop(at + 0.12);
    };

    const sched = () => {
      if (this.ctx !== ctx) return;
      while (t0 + next < ctx.currentTime + 2) {
        const level = SC_FIND_STEPS[Math.min(next, SC_FIND_STEPS.length - 1)];
        for (let b = 0; b < 3; b++) {
          beep(t0 + next + b * 0.2, level);
        }
        next++;
      }
    };

    sched();
    this.timer = window.setInterval(sched, 250);
  }

  stop() {
    if (this.timer != null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.side = -1;
    if (this.ctx) {
      const c = this.ctx;
      this.ctx = null;
      c.close().catch(() => {});
    }
  }
}

export const findAudio = new FindAudioEngine();

export function playPreviewTone(freqHz: number, stopIdx: number, side: 'L' | 'R') {
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const pan = ctx.createStereoPanner();
    osc.frequency.value = freqHz;
    pan.pan.value = side === 'L' ? -0.85 : 0.85;
    const vol = Math.max(0.005, Math.min(0.25, ((stopIdx + 1) / 25) ** 2 * 0.25));
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.03);
    gain.gain.setValueAtTime(vol, t + 0.28);
    gain.gain.linearRampToValueAtTime(0, t + 0.35);
    osc.connect(gain);
    gain.connect(pan);
    pan.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.36);
    window.setTimeout(() => ctx.close().catch(() => {}), 500);
  } catch {
    // Ignore audio context errors when autoplay is blocked.
  }
}
