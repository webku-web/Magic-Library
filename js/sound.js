/**
 * Web Audio API Retro 8-bit / 16-bit Sound Engine
 * Zero external audio files needed — works offline (file://) and on GitHub Pages.
 */

(function (global) {
  const ML = (global.MagicLibrary = global.MagicLibrary || {});
  const SOUND_STORAGE_KEY = 'magic_library_sfx_enabled';

  let audioCtx = null;
  let sfxEnabled = localStorage.getItem(SOUND_STORAGE_KEY) !== 'false';

  function getAudioContext() {
    if (!audioCtx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (AudioCtx) {
        audioCtx = new AudioCtx();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function scheduleTone(ctx, freq, startOffset, duration, waveType, peakGain) {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = waveType || 'square';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /**
   * Plays a retro 8-bit synth sound effect.
   * Supported types: 'click', 'correct', 'wrong', 'levelup'
   */
  function playSound(type) {
    if (!sfxEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    switch (type) {
      case 'click':
        // Crisp 8-bit button blip
        scheduleTone(ctx, 660, 0.0, 0.055, 'square', 0.06);
        scheduleTone(ctx, 880, 0.03, 0.045, 'square', 0.04);
        break;

      case 'correct':
        // Magical ascending chime (C5 -> E5 -> G5 -> C6)
        scheduleTone(ctx, 523.25, 0.0, 0.11, 'triangle', 0.14);
        scheduleTone(ctx, 659.25, 0.08, 0.11, 'triangle', 0.14);
        scheduleTone(ctx, 783.99, 0.16, 0.13, 'triangle', 0.14);
        scheduleTone(ctx, 1046.5, 0.24, 0.22, 'square', 0.08);
        break;

      case 'wrong':
        // Distinct low retro buzz
        scheduleTone(ctx, 210, 0.0, 0.14, 'sawtooth', 0.08);
        scheduleTone(ctx, 155, 0.13, 0.22, 'sawtooth', 0.08);
        break;

      case 'levelup':
        // Victory arpeggio fanfare
        scheduleTone(ctx, 523.25, 0.0, 0.11, 'square', 0.07);
        scheduleTone(ctx, 659.25, 0.1, 0.11, 'square', 0.07);
        scheduleTone(ctx, 783.99, 0.2, 0.11, 'square', 0.07);
        scheduleTone(ctx, 1046.5, 0.3, 0.2, 'square', 0.08);
        scheduleTone(ctx, 783.99, 0.5, 0.11, 'triangle', 0.11);
        scheduleTone(ctx, 1046.5, 0.62, 0.35, 'triangle', 0.13);
        break;

      default:
        scheduleTone(ctx, 600, 0.0, 0.06, 'square', 0.05);
    }
  }

  function isSfxEnabled() {
    return sfxEnabled;
  }

  function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    localStorage.setItem(SOUND_STORAGE_KEY, String(sfxEnabled));
    if (sfxEnabled) {
      // Immediately resume AudioContext and play retro confirmation beep
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      playSound('click');
    }
    return sfxEnabled;
  }

  // Export on MagicLibrary namespace and window.playSound
  global.playSound = playSound;
  ML.sound = {
    playSound,
    isSfxEnabled,
    toggleSfx
  };
})(window);
