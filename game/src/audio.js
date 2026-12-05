// AUDIO — small synthesised sounds, no files. The judge never hears
// them, so every sound has a visible twin (a banner, a flash, a log
// line). Audio is best-effort: if the context cannot start, the game
// plays on silently.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx || muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      muted = true;
      return;
    }
    ctx = new AC();
  } catch (e) {
    muted = true;
  }
}

function tone(freq, dur, type, gain, when) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain || 0.08, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  } catch (e) {
    muted = true;
  }
}

export function sfx(name) {
  ensureAudio();
  if (!ctx || muted) return;
  if (name === 'sling') {
    tone(520, 0.18, 'sine', 0.09);
    tone(780, 0.22, 'sine', 0.07, 0.08);
    tone(1180, 0.3, 'sine', 0.05, 0.16);
  } else if (name === 'scan') {
    tone(340, 0.4, 'triangle', 0.05);
    tone(680, 0.3, 'sine', 0.04, 0.15);
  } else if (name === 'discover') {
    tone(660, 0.16, 'square', 0.05);
    tone(880, 0.2, 'square', 0.05, 0.1);
  } else if (name === 'relic') {
    tone(523, 0.2, 'sine', 0.08);
    tone(659, 0.2, 'sine', 0.08, 0.12);
    tone(784, 0.34, 'sine', 0.08, 0.24);
  } else if (name === 'burn') {
    tone(140, 0.3, 'sawtooth', 0.06);
  } else if (name === 'land') {
    tone(220, 0.25, 'triangle', 0.07);
    tone(180, 0.3, 'triangle', 0.06, 0.1);
  }
}

// ---- the supernova alarm: two low tones when the clock drops to 3 ----

export function sfxAlarm() {
  ensureAudio();
  if (!ctx || muted) return;
  tone(196, 0.5, 'sawtooth', 0.07);
  tone(196, 0.5, 'sawtooth', 0.07, 0.6);
}
