// Local Web Audio score. Nothing is initialized until sound is enabled and a player interacts.
(() => {
  'use strict';
  const Audio = window.AudioContext || window.webkitAudioContext;
  const voices = new Set();
  const last = new Map();
  let enabled = false, interacted = false;
  let ctx, output, noise, wind;

  function start(source, time, duration) {
    voices.add(source);
    source.onended = () => voices.delete(source);
    source.start(time);
    if (duration) source.stop(time + duration);
  }

  function envelope(time, attack, duration, level) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(level, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    gain.connect(output);
    return gain;
  }

  function tone(time, hz, length, level, type = 'sine', end = hz, attack = 0.008) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, time);
    if (end !== hz) osc.frequency.exponentialRampToValueAtTime(end, time + length * 0.55);
    osc.connect(envelope(time, attack, length, level));
    start(osc, time, length);
  }

  function filteredNoise(hz) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = hz;
    source.connect(filter);
    return { source, filter };
  }

  function impact(time, hz, length, level) {
    const { source, filter } = filteredNoise(hz);
    filter.connect(envelope(time, 0.003, length, level));
    start(source, time, length);
  }

  function breeze() {
    const { source, filter } = filteredNoise(540);
    wind = source;
    wind.loop = true;
    const swell = ctx.createOscillator();
    const depth = ctx.createGain();
    swell.frequency.value = 0.081;
    depth.gain.value = 275;
    swell.connect(depth).connect(filter.frequency);
    const volume = ctx.createGain();
    volume.gain.setValueAtTime(0, ctx.currentTime);
    volume.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 1.8);
    filter.connect(volume).connect(output);
    start(swell, ctx.currentTime);
    start(wind, ctx.currentTime);
  }

  function bell(time, hz, level = 0.13, length = 0.66) {
    tone(time, hz, length, level);
    tone(time, hz * 2.01, length * 0.52, level * 0.24);
    tone(time, hz * 2.76, length * 0.24, level * 0.09);
  }

  const cues = {
    tap(t) {
      tone(t, 905, 0.06, 0.125, 'triangle', 570, 0.003);
      impact(t, 3000, 0.034, 0.095);
    },
    wood(t) {
      impact(t, 2100, 0.104, 0.37);
      tone(t, 320, 0.16, 0.25, 'triangle', 143, 0.003);
      tone(t, 620, 0.076, 0.08, 'sine', 480);
      bell(t + 0.094, 740, 0.09, 0.42);
    },
    food(t) {
      tone(t, 392, 0.14, 0.18, 'sine', 659);
      bell(t + 0.08, 880, 0.11, 0.44);
    },
    coal(t) {
      [262, 415, 233, 494].forEach((hz, i) => {
        const at = t + i * 0.045;
        impact(at, 2670 - i * 330, 0.055, 0.29);
        tone(at, hz, 0.14, 0.15, 'triangle', hz * 0.92, 0.002);
      });
    },
    rifle(t) {
      impact(t, 5400, 0.072, 0.35);
      tone(t, 285, 0.12, 0.18, 'triangle', 93, 0.002);
      impact(t + 0.04, 1600, 0.094, 0.16);
    },
    shotgun(t) {
      impact(t, 4100, 0.14, 0.45);
      tone(t, 184, 0.28, 0.24, 'triangle', 56, 0.004);
      impact(t + 0.016, 2170, 0.27, 0.28);
      impact(t + 0.086, 1200, 0.33, 0.18);
    },
    grenade(t) {
      // A rounded blast followed by two softer echoes across the ice.
      impact(t, 3300, 0.26, 0.43);
      tone(t, 136, 0.82, 0.28, 'triangle', 41, 0.011);
      impact(t + 0.043, 860, 1.14, 0.43);
      for (const offset of [0.16, 0.29]) {
        tone(t + offset, 104, 0.52, 0.105, 'sine', 52, 0.022);
        impact(t + offset, 1580, 0.34, 0.16);
      }
    },
    reload(t) {
      impact(t, 3600, 0.18, 0.21);
      tone(t, 570, 0.088, 0.09, 'triangle', 810, 0.003);
      impact(t + 0.19, 5400, 0.084, 0.25);
      tone(t + 0.19, 920, 0.1, 0.11, 'triangle', 412, 0.002);
    },
    upgrade(t) {
      [294, 370, 440, 587, 880].forEach((hz, i) => bell(t + 0.085 * i, hz, 0.15, 0.86));
    },
    quest(t) {
      bell(t, 659);
      bell(t + 0.11, 880);
      bell(t + 0.24, 988, 0.12, 0.96);
    },
    horn(t) {
      // Slowly rising open fifth with a slight beating overtone.
      tone(t, 143, 2.6, 0.24, 'triangle', 147, 0.38);
      tone(t, 215, 2.3, 0.15, 'sine', 220, 0.32);
      tone(t, 288, 2.1, 0.08, 'sine', 296, 0.35);
    },
    warning(t) {
      bell(t, 440, 0.15, 0.82);
      bell(t + 0.38, 330, 0.14, 1.06);
    },
    win(t) {
      [440, 587, 740, 880, 988, 880, 1175].forEach((hz, i) =>
        bell(t + i * 0.16, hz, 0.145, i === 6 ? 1.85 : 0.7));
      [294, 370, 440, 587].forEach(hz => tone(t + 0.94, hz, 2.1, 0.076, 'triangle', hz, 0.14));
    }
  };

  function active() {
    return enabled && !document.hidden && (interacted || navigator.userActivation?.hasBeenActive);
  }

  function sync() {
    if (!active()) {
      if (!ctx || !wind) return;
      output.gain.value = 0;
      for (const voice of voices) voice.stop();
      voices.clear();
      wind = null;
      last.clear();
      ctx.suspend().then(() => { if (active()) sync(); }).catch(() => {});
      return;
    }
    if (!Audio) return;
    if (!ctx) {
      try { ctx = new Audio(); } catch { return; }
      output = ctx.createGain();
      output.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; ++i) samples[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (!wind) {
      output.gain.value = 0.64;
      breeze();
    }
  }

  function gesture(event) {
    if (!event.isTrusted) return;
    interacted = true;
    if (enabled && ctx?.state !== 'running') sync();
  }
  for (const type of ['pointerdown', 'pointerup', 'keydown', 'click']) {
    document.addEventListener(type, gesture, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', sync);
  const cooldowns = {horn:1.8, win:1.8, tap:0.05, rifle:0.065, shotgun:0.2, grenade:0.38, reload:0.35};
  window.harborAudio = {
    enable(on) { enabled = Boolean(on); sync(); },
    play(name) {
      if (!active() || !ctx || !Object.hasOwn(cues, name)) return;
      const time = ctx.currentTime;
      const cooldown = cooldowns[name] ?? 0.13;
      if (time - last.get(name) < cooldown) return;
      last.set(name, time);
      cues[name](time + 0.006);
    }
  };
})();
