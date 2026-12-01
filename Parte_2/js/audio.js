/* ==========================================================================
   KERNEL OPS — Sintetizador Web Audio API (zero arquivos externos)
   ========================================================================== */

window.KernelOps = window.KernelOps || {};

window.KernelOps.Audio = (function () {
  let ctx = null;
  let enabled = true;

  function loadPref() {
    try {
      const saved = localStorage.getItem('kernel_ops_sfx');
      if (saved !== null) enabled = saved === '1';
    } catch (_) {
      enabled = true;
    }
  }

  function ensureCtx() {
    if (!enabled) return null;
    try {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function tone(freq, duration, type, volume, delay) {
    const audio = ensureCtx();
    if (!audio) return;
    const now = audio.currentTime + (delay || 0);
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume || 0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  loadPref();

  return {
    isEnabled: function () {
      return enabled;
    },
    toggle: function () {
      enabled = !enabled;
      try {
        localStorage.setItem('kernel_ops_sfx', enabled ? '1' : '0');
      } catch (_) {}
      if (enabled) this.click();
      return enabled;
    },
    click: function () {
      tone(540, 0.06, 'triangle', 0.05);
    },
    lock: function () {
      tone(320, 0.07, 'square', 0.045, 0);
      tone(480, 0.09, 'square', 0.045, 0.055);
    },
    unlock: function () {
      tone(520, 0.06, 'triangle', 0.05, 0);
      tone(390, 0.08, 'triangle', 0.045, 0.05);
    },
    success: function () {
      tone(523.25, 0.1, 'triangle', 0.07, 0);
      tone(659.25, 0.11, 'triangle', 0.07, 0.08);
      tone(783.99, 0.16, 'triangle', 0.07, 0.16);
    },
    error: function () {
      tone(220, 0.14, 'sawtooth', 0.06, 0);
      tone(165, 0.22, 'sawtooth', 0.06, 0.11);
    },
    victory: function () {
      tone(523.25, 0.1, 'triangle', 0.075, 0);
      tone(659.25, 0.1, 'triangle', 0.075, 0.09);
      tone(783.99, 0.1, 'triangle', 0.075, 0.18);
      tone(1046.5, 0.28, 'triangle', 0.08, 0.27);
    }
  };
})();
