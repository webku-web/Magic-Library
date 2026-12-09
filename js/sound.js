/**
 * Web Audio API Retro 8-bit / 16-bit Sound Engine + Looping HTML5 BGM Manager
 * Zero external SFX files needed; BGM loads from ./assets/audio/bgm-library.mp3
 * Works offline (file://) and deployed on GitHub Pages (https://).
 */

(function (global) {
  const ML = (global.MagicLibrary = global.MagicLibrary || {});
  const SOUND_STORAGE_KEY = 'magic_library_sfx_enabled';
  const BGM_STORAGE_KEY = 'magic_library_bgm_enabled';
  const BGM_SRC = './assets/audio/bgm-library.mp3';
  const BGM_DEFAULT_VOLUME = 0.25;

  // ==========================================================================
  // WEB AUDIO RETRO SFX
  // ==========================================================================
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
        scheduleTone(ctx, 660, 0.0, 0.055, 'square', 0.06);
        scheduleTone(ctx, 880, 0.03, 0.045, 'square', 0.04);
        break;

      case 'correct':
        scheduleTone(ctx, 523.25, 0.0, 0.11, 'triangle', 0.14);
        scheduleTone(ctx, 659.25, 0.08, 0.11, 'triangle', 0.14);
        scheduleTone(ctx, 783.99, 0.16, 0.13, 'triangle', 0.14);
        scheduleTone(ctx, 1046.5, 0.24, 0.22, 'square', 0.08);
        break;

      case 'wrong':
        scheduleTone(ctx, 210, 0.0, 0.14, 'sawtooth', 0.08);
        scheduleTone(ctx, 155, 0.13, 0.22, 'sawtooth', 0.08);
        break;

      case 'levelup':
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
    try {
      localStorage.setItem(SOUND_STORAGE_KEY, String(sfxEnabled));
    } catch (_) {}
    if (sfxEnabled) {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      playSound('click');
    }
    return sfxEnabled;
  }

  // ==========================================================================
  // SEAMLESS LOOPING BACKGROUND MUSIC (HTML5 Audio)
  // ==========================================================================
  let bgmEnabled = localStorage.getItem(BGM_STORAGE_KEY) !== 'false';
  let bgmAudio = null;
  let fadeInterval = null;
  let unlockListenersAttached = false;

  function ensureBgmAudio() {
    if (!bgmAudio) {
      bgmAudio = new Audio(BGM_SRC);
      bgmAudio.loop = true;
      bgmAudio.preload = 'auto';
      bgmAudio.volume = BGM_DEFAULT_VOLUME;
    }
    return bgmAudio;
  }

  function fadeInBgm(audio, targetVolume = BGM_DEFAULT_VOLUME) {
    if (fadeInterval) {
      clearInterval(fadeInterval);
      fadeInterval = null;
    }
    audio.volume = 0.02;
    const step = targetVolume / 12;
    fadeInterval = setInterval(() => {
      if (!bgmEnabled || audio.paused) {
        clearInterval(fadeInterval);
        fadeInterval = null;
        return;
      }
      const next = Math.min(targetVolume, audio.volume + step);
      audio.volume = next;
      if (next >= targetVolume) {
        clearInterval(fadeInterval);
        fadeInterval = null;
      }
    }, 50);
  }

  function startBgmIfAllowed(useFade = true) {
    if (!bgmEnabled) return Promise.resolve(false);
    const audio = ensureBgmAudio();
    if (!audio.paused) return Promise.resolve(true);

    try {
      if (useFade) {
        audio.volume = 0.02;
      } else {
        audio.volume = BGM_DEFAULT_VOLUME;
      }
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        return playPromise
          .then(() => {
            if (useFade) fadeInBgm(audio, BGM_DEFAULT_VOLUME);
            return true;
          })
          .catch(() => false);
      }
      if (useFade) fadeInBgm(audio, BGM_DEFAULT_VOLUME);
      return Promise.resolve(true);
    } catch (_) {
      return Promise.resolve(false);
    }
  }

  function pauseBgm() {
    if (fadeInterval) {
      clearInterval(fadeInterval);
      fadeInterval = null;
    }
    if (bgmAudio && !bgmAudio.paused) {
      bgmAudio.pause();
    }
  }

  function isBgmEnabled() {
    return bgmEnabled;
  }

  function toggleBgm() {
    bgmEnabled = !bgmEnabled;
    try {
      localStorage.setItem(BGM_STORAGE_KEY, String(bgmEnabled));
    } catch (_) {}

    if (bgmEnabled) {
      startBgmIfAllowed(true);
      playSound('click');
    } else {
      pauseBgm();
      playSound('click');
    }
    return bgmEnabled;
  }

  /**
   * Handles browser autoplay policies by starting BGM smoothly on the user's
   * very first click, tap, or keypress anywhere on the page.
   */
  function initBgmAutoplayUnlock() {
    ensureBgmAudio();
    if (unlockListenersAttached) return;
    unlockListenersAttached = true;

    const handleFirstInteraction = (event) => {
      // If the user directly clicked the BGM toggle button, let toggleBgm() handle it
      const target = event && event.target;
      if (target && target.closest && target.closest('#btn-bgm-toggle')) {
        cleanup();
        return;
      }

      if (!bgmEnabled) {
        cleanup();
        return;
      }

      startBgmIfAllowed(true).then((started) => {
        if (started) {
          cleanup();
        }
      });
    };

    const cleanup = () => {
      document.removeEventListener('pointerdown', handleFirstInteraction, true);
      document.removeEventListener('click', handleFirstInteraction, true);
      document.removeEventListener('keydown', handleFirstInteraction, true);
    };

    document.addEventListener('pointerdown', handleFirstInteraction, true);
    document.addEventListener('click', handleFirstInteraction, true);
    document.addEventListener('keydown', handleFirstInteraction, true);
  }

  // Export on MagicLibrary namespace and window.playSound
  global.playSound = playSound;
  ML.sound = {
    playSound,
    isSfxEnabled,
    toggleSfx,
    isBgmEnabled,
    toggleBgm,
    startBgmIfAllowed,
    initBgmAutoplayUnlock
  };
})(window);
