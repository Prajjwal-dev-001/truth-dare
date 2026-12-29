// Subtle Web Audio API synthesizer for VelvetDare sound effects (zero external assets)

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playTurnChime(muted: boolean) {
  if (muted) return;
  playTone(523.25, 0.22, 'sine', 0.06, 0);
  playTone(659.25, 0.25, 'sine', 0.06, 0.09);
  playTone(783.99, 0.35, 'triangle', 0.05, 0.18);
}

export function playCardFlip(muted: boolean) {
  if (muted) return;
  playTone(220, 0.09, 'triangle', 0.05, 0);
  playTone(440, 0.16, 'sine', 0.06, 0.06);
  playTone(660, 0.18, 'sine', 0.04, 0.11);
}

export function playChatPop(muted: boolean) {
  if (muted) return;
  playTone(620, 0.07, 'sine', 0.04, 0);
  playTone(880, 0.09, 'sine', 0.03, 0.04);
}

export function playReactionPop(muted: boolean) {
  if (muted) return;
  playTone(480, 0.08, 'sine', 0.04, 0);
  playTone(720, 0.11, 'triangle', 0.04, 0.05);
}
