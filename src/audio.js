import { AUDIO } from './config.js';

const MUSIC_NOTES_HZ = [220, 261.63, 329.63, 392, 329.63, 261.63, 293.66, 246.94];
const MUSIC_STEP_MS = 220;

function clampVolume(value, fallback = AUDIO.DEFAULT_VOLUME) {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

export function createAudioEngine({
  enabled = AUDIO.DEFAULT_ENABLED,
  volume = AUDIO.DEFAULT_VOLUME,
  musicEnabled = AUDIO.DEFAULT_MUSIC_ENABLED,
  musicVolume = AUDIO.DEFAULT_MUSIC_VOLUME,
} = {}) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let sfxGain = null;
  let musicGain = null;
  let isEnabled = Boolean(enabled);
  let level = clampVolume(volume, AUDIO.DEFAULT_VOLUME);
  let isMusicEnabled = Boolean(musicEnabled);
  let musicLevel = clampVolume(musicVolume, AUDIO.DEFAULT_MUSIC_VOLUME);
  let isMusicActive = false;
  let musicTimerId = null;
  let musicStepIndex = 0;

  function handleContextStateChange() {
    if (!ctx) return;
    if (ctx.state === 'running') {
      updateSfxGain();
      updateMusicGain();
      syncMusicLoop();
    } else if (ctx.state === 'closed') {
      stopMusicLoop();
      ctx.removeEventListener?.('statechange', handleContextStateChange);
      ctx = null;
      sfxGain = null;
      musicGain = null;
    }
  }

  function ensureContext() {
    if (!AudioCtx) return null;
    if (ctx && ctx.state === 'closed') {
      ctx.removeEventListener?.('statechange', handleContextStateChange);
      ctx = null;
      sfxGain = null;
      musicGain = null;
    }
    if (!ctx) {
      try {
        ctx = new AudioCtx();
        sfxGain = ctx.createGain();
        sfxGain.gain.setValueAtTime(isEnabled ? level : 0, ctx.currentTime);
        sfxGain.connect(ctx.destination);

        musicGain = ctx.createGain();
        musicGain.gain.setValueAtTime(isMusicEnabled ? musicLevel : 0, ctx.currentTime);
        musicGain.connect(ctx.destination);
        ctx.addEventListener?.('statechange', handleContextStateChange);
      } catch {
        ctx = null;
        sfxGain = null;
        musicGain = null;
        return null;
      }
    }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function updateSfxGain() {
    if (!ctx || !sfxGain) return;
    sfxGain.gain.setTargetAtTime(isEnabled ? level : 0, ctx.currentTime, 0.015);
  }

  function updateMusicGain() {
    if (!ctx || !musicGain) return;
    musicGain.gain.setTargetAtTime(isMusicEnabled ? musicLevel : 0, ctx.currentTime, 0.03);
  }

  function playTone(audioCtx, destination, type, freqStart, freqEnd, offsetSec, durationSec, peakGain) {
    if (!audioCtx || !destination || audioCtx.state !== 'running') return;
    try {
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
      gain.connect(destination);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // Ignore disconnect errors on already-released nodes
        }
      };

      osc.start(start);
      osc.stop(stop + 0.01);
    } catch {
      // Ignore transient Web Audio scheduling errors
    }
  }

  function stopMusicLoop() {
    if (musicTimerId !== null) {
      window.clearInterval(musicTimerId);
      musicTimerId = null;
    }
  }

  function tickMusicLoop() {
    if (!isMusicActive || !isMusicEnabled || musicLevel <= 0 || !ctx || ctx.state !== 'running') {
      return;
    }
    const freq = MUSIC_NOTES_HZ[musicStepIndex % MUSIC_NOTES_HZ.length];
    musicStepIndex += 1;
    playTone(ctx, musicGain, 'triangle', freq, freq, 0, 0.16, 0.09);
  }

  function syncMusicLoop() {
    if (isMusicActive && isMusicEnabled && musicLevel > 0) {
      if (musicTimerId === null && ctx) {
        musicTimerId = window.setInterval(tickMusicLoop, MUSIC_STEP_MS);
      }
    } else {
      stopMusicLoop();
    }
  }

  function setEnabled(nextEnabled) {
    isEnabled = Boolean(nextEnabled);
    updateSfxGain();
  }

  function setVolume(nextVolume) {
    level = clampVolume(nextVolume, AUDIO.DEFAULT_VOLUME);
    updateSfxGain();
  }

  function setMusicEnabled(nextEnabled) {
    isMusicEnabled = Boolean(nextEnabled);
    updateMusicGain();
    syncMusicLoop();
  }

  function setMusicVolume(nextVolume) {
    musicLevel = clampVolume(nextVolume, AUDIO.DEFAULT_MUSIC_VOLUME);
    updateMusicGain();
    syncMusicLoop();
  }

  function setMusicPlaying(shouldPlay) {
    isMusicActive = Boolean(shouldPlay);
    if (isMusicActive && isMusicEnabled && musicLevel > 0) {
      ensureContext();
    }
    syncMusicLoop();
  }

  function unlock() {
    ensureContext();
    syncMusicLoop();
  }

  function suspend() {
    stopMusicLoop();
    if (ctx && ctx.state === 'running') {
      ctx.suspend().catch(() => {});
    }
  }

  function resume() {
    if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
      ctx.resume().catch(() => {});
    }
    syncMusicLoop();
  }

  function playStandardPill() {
    if (!isEnabled || level <= 0) return;
    const audioCtx = ensureContext();
    if (!audioCtx || audioCtx.state !== 'running') return;
    playTone(audioCtx, sfxGain, 'triangle', 680, 920, 0, 0.055, 0.18);
  }

  function playSpecialPill() {
    if (!isEnabled || level <= 0) return;
    const audioCtx = ensureContext();
    if (!audioCtx || audioCtx.state !== 'running') return;
    playTone(audioCtx, sfxGain, 'sine', 520, 560, 0, 0.08, 0.22);
    playTone(audioCtx, sfxGain, 'sine', 700, 760, 0.055, 0.085, 0.22);
    playTone(audioCtx, sfxGain, 'triangle', 940, 1080, 0.11, 0.11, 0.24);
  }

  function destroy() {
    isMusicActive = false;
    stopMusicLoop();
    if (ctx) {
      ctx.removeEventListener?.('statechange', handleContextStateChange);
      if (ctx.state !== 'closed') {
        ctx.close().catch(() => {});
      }
      ctx = null;
      sfxGain = null;
      musicGain = null;
    }
  }

  return {
    setEnabled,
    setVolume,
    setMusicEnabled,
    setMusicVolume,
    setMusicPlaying,
    unlock,
    suspend,
    resume,
    playStandardPill,
    playSpecialPill,
    destroy,
  };
}
