import { AUDIO } from './config.js';

function clampVolume(value) {
  if (!Number.isFinite(value)) return AUDIO.DEFAULT_VOLUME;
  return Math.max(0, Math.min(1, value));
}

export function createAudioEngine({
  enabled = AUDIO.DEFAULT_ENABLED,
  volume = AUDIO.DEFAULT_VOLUME,
} = {}) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let masterGain = null;
  let isEnabled = Boolean(enabled);
  let level = clampVolume(volume);

  function ensureContext() {
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(isEnabled ? level : 0, ctx.currentTime);
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function updateMasterGain() {
    if (!ctx || !masterGain) return;
    masterGain.gain.setTargetAtTime(isEnabled ? level : 0, ctx.currentTime, 0.015);
  }

  function setEnabled(nextEnabled) {
    isEnabled = Boolean(nextEnabled);
    updateMasterGain();
  }

  function setVolume(nextVolume) {
    level = clampVolume(nextVolume);
    updateMasterGain();
  }

  function unlock() {
    ensureContext();
  }

  function playTone(audioCtx, type, freqStart, freqEnd, offsetSec, durationSec, peakGain) {
    const start = audioCtx.currentTime + offsetSec;
    const stop = start + durationSec;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, stop);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(start);
    osc.stop(stop + 0.01);
  }

  function playStandardPill() {
    if (!isEnabled || level <= 0) return;
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    playTone(audioCtx, 'triangle', 680, 920, 0, 0.055, 0.18);
  }

  function playSpecialPill() {
    if (!isEnabled || level <= 0) return;
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    playTone(audioCtx, 'sine', 520, 560, 0, 0.08, 0.22);
    playTone(audioCtx, 'sine', 700, 760, 0.055, 0.085, 0.22);
    playTone(audioCtx, 'triangle', 940, 1080, 0.11, 0.11, 0.24);
  }

  return {
    setEnabled,
    setVolume,
    unlock,
    playStandardPill,
    playSpecialPill,
  };
}
