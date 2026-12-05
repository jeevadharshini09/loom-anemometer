/**
 * Procedural Web Audio sound effects for G0850: Loom Anemometer.
 * Fails gracefully in headless or non-WebAudio environments.
 */
export function createAudioController() {
  let ctx = null;
  let muted = false;
  let lastTickMs = 0;

  function ensureContext() {
    if (muted || typeof window === 'undefined') {
      return null;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!ctx) {
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone({ freq, endFreq = null, duration = 0.12, type = 'sine', gain = 0.08 }) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const amp = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
    },
    isMuted() {
      return muted;
    },
    playRotorTick() {
      const nowMs = Date.now();
      if (nowMs - lastTickMs < 95) {
        return;
      }
      lastTickMs = nowMs;
      playTone({ freq: 340, endFreq: 260, duration: 0.045, type: 'triangle', gain: 0.045 });
    },
    playEmpPulse() {
      playTone({ freq: 620, endFreq: 140, duration: 0.28, type: 'sawtooth', gain: 0.07 });
    },
    playWarpHit() {
      playTone({ freq: 190, endFreq: 95, duration: 0.22, type: 'square', gain: 0.075 });
    },
    playVictoryChime() {
      playTone({ freq: 440, duration: 0.18, type: 'sine', gain: 0.07 });
      setTimeout(() => playTone({ freq: 554.37, duration: 0.2, type: 'sine', gain: 0.07 }), 80);
      setTimeout(() => playTone({ freq: 659.25, duration: 0.28, type: 'sine', gain: 0.08 }), 160);
    },
    playFailTone() {
      playTone({ freq: 210, endFreq: 90, duration: 0.35, type: 'sawtooth', gain: 0.08 });
    },
  };
}
