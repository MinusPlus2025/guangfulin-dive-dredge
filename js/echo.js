(function () {
  "use strict";

  const limits = { stroke: 0.24, scan: 0.65, alarm: 1.2, lamp: 0.12 };
  const sampleRate = 22050;
  const tau = 2 * Math.PI;

  function clamp(value, min = 0, max = 1) {
    return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
  }

  function buildSounds(context) {
    let seed = 71343;
    const noise = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2147483648 - 1;
    };
    const make = (duration, render) => {
      const buffer = context.createBuffer(1, Math.ceil(sampleRate * duration), sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const time = i / sampleRate;
        const edge = Math.min(1, time * 500, (duration - time) * 75);
        samples[i] = edge * render(time);
      }
      return buffer;
    };

    function spray(band, decay, attack = 0.012) {
      let history = 0;
      return (time) => {
        if (time < 0) return 0;
        const random = noise();
        history += band * (random - history);
        const envelope = Math.min(1, time / attack) * Math.exp(-time / decay);
        return envelope * (history + band * 0.25 * random);
      };
    }

    function contact(time, modes, ring) {
      if (time < 0) return 0;
      let sample = 0;
      for (let i = 0; i < modes.length; i++) {
        const [frequency, weight] = modes[i];
        sample += weight * Math.sin(tau * frequency * time) * Math.exp(-time * (i + 1) / ring);
      }
      return sample;
    }

    function bubbles(time, taps) {
      let sample = 0;
      for (const [start, frequency, level] of taps) {
        const elapsed = time - start;
        if (elapsed < 0 || elapsed > 0.16) continue;
        const phase = tau * frequency * (elapsed + 0.019 * (1 - Math.exp(-elapsed * 38)));
        sample += level * Math.sin(phase) * Math.min(1, elapsed * 360) * Math.exp(-elapsed * 27);
      }
      return sample;
    }

    function water(duration, band, shape) {
      let low = 0;
      let smooth = 0;
      return make(duration, (time) => {
        const random = noise();
        low += band * (random - low);
        smooth += 0.0025 * (low - smooth);
        const cycle = time / duration * tau;
        return (low - smooth * 0.34 + random * band * 0.14) * shape(cycle);
      });
    }

    const plunge = spray(0.34, 0.085, 0.006);
    const settle = spray(0.055, 0.27);
    const wick = spray(0.54, 0.032, 0.002);
    const paddle = spray(0.16, 0.092, 0.028);
    const scan = spray(0.17, 0.088, 0.007);
    const mud = spray(0.095, 0.16, 0.026);
    const chip = spray(0.66, 0.033, 0.002);
    const surface = spray(0.19, 0.21, 0.014);
    const breath = spray(0.067, 0.19, 0.047);
    const rush = spray(0.08, 0.20, 0.006);
    const lastBreath = spray(0.055, 0.24, 0.021);
    const ceramic = [[206, 0.37], [543, 0.26], [817, 0.16], [1361, 0.09]];
    const porcelain = [[281, 0.31], [721, 0.21], [1237, 0.16]];
    const timber = [[92, 0.40], [234, 0.24], [377, 0.16]];
    const iron = [[189, 0.31], [463, 0.22], [687, 0.08]];
    const foamTaps = [[0.02, 185, 0.18], [0.09, 266, 0.15], [0.14, 113, 0.19], [0.22, 334, 0.12], [0.32, 154, 0.11], [0.41, 231, 0.10]];
    const breathTaps = [[0.07, 117, 0.18], [0.16, 218, 0.16], [0.24, 171, 0.13], [0.33, 317, 0.10], [0.49, 255, 0.08]];
    const homeTaps = [[0.04, 149, 0.14], [0.09, 246, 0.16], [0.14, 371, 0.12], [0.18, 177, 0.13]];

    return {
      shore: water(8, 0.21, (cycle) => 0.37 + 0.25 * Math.sin(2 * cycle) + 0.10 * Math.cos(5 * cycle)),
      deep: water(9, 0.048, (cycle) => 0.72 + 0.11 * Math.cos(cycle) + 0.12 * Math.sin(3 * cycle)),
      current: water(7, 0.16, (cycle) => 0.62 + 0.16 * Math.sin(2 * cycle) + 0.20 * Math.cos(5 * cycle)),
      plunge: make(0.84, (time) => 0.73 * plunge(time) + 0.64 * settle(time - 0.04) + bubbles(time, foamTaps)),
      lamp: make(0.20, (time) => 0.56 * wick(time) + contact(time, iron, 0.032) + 0.23 * contact(time - 0.043, timber, 0.043)),
      stroke: make(0.37, (time) => 0.70 * paddle(time) + 0.59 * bubbles(time, homeTaps)),
      scan: make(0.74, (time) => 0.53 * scan(time) + contact(time, porcelain, 0.088) + 0.34 * contact(time - 0.19, ceramic, 0.072) + 0.12 * contact(time - 0.39, ceramic, 0.066)),
      found: make(0.60, (time) => 0.79 * mud(time) + contact(time - 0.039, ceramic, 0.088) + 0.34 * contact(time - 0.137, porcelain, 0.070)),
      break: make(0.57, (time) => 0.76 * chip(time) + contact(time - 0.008, porcelain, 0.046) + 0.52 * contact(time - 0.07, ceramic, 0.041) + 0.31 * contact(time - 0.16, ceramic, 0.059)),
      home: make(0.90, (time) => 0.73 * surface(time) + 0.8 * bubbles(time, homeTaps) + contact(time - 0.23, timber, 0.092)),
      bell: make(1.18, (time) => 0.78 * contact(time, iron, 0.25) + 0.13 * contact(time - 0.28, iron, 0.28)),
      alarm: make(0.66, (time) => 1.45 * rush(time) + 0.66 * contact(time, timber, 0.09) + 0.52 * contact(time - 0.22, timber, 0.07)),
      failure: make(1.18, (time) => 1.45 * lastBreath(time) + 0.95 * bubbles(time, breathTaps) + 0.39 * contact(time, timber, 0.14)),
      exhale: make(0.76, (time) => 1.35 * breath(time) + 0.74 * bubbles(time, breathTaps)),
      trace: make(0.50, (time) => 0.38 * contact(time, ceramic, 0.072) + 0.19 * contact(time - 0.17, ceramic, 0.072))
    };
  }

  function createDiveAudio() {
    let graph;
    let disposed = false;
    let enabled = false;
    let paused = false;
    let mainVolume = 0.72;
    let change = 0;
    let suspendTimer;
    let nextExhale = 0;
    let nextTrace = 0;
    let nextMix = 0;
    let state = { depth: 0, speed: 0, flow: 0, air: 1, near: 0, pan: 0, submerged: false };
    const voices = new Set();
    const previousCue = new Map();

    function setup() {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      const context = new Context({ latencyHint: "interactive" });
      try {
        const sounds = buildSounds(context);
        const master = context.createGain();
        const compressor = context.createDynamicsCompressor();
        master.gain.value = 0;
        compressor.threshold.value = -13;
        compressor.knee.value = 19;
        compressor.ratio.value = 6;
        compressor.attack.value = 0.012;
        compressor.release.value = 0.17;
        master.connect(compressor);
        compressor.connect(context.destination);

        function loop(name, type, frequency) {
          const source = context.createBufferSource();
          const filter = context.createBiquadFilter();
          const gain = context.createGain();
          source.buffer = sounds[name];
          source.loop = true;
          filter.type = type;
          filter.frequency.value = frequency;
          filter.Q.value = 0.22;
          gain.gain.value = 0;
          source.connect(filter);
          filter.connect(gain);
          gain.connect(master);
          source.start();
          return { source, filter, gain };
        }

        const position = context.createStereoPanner ? context.createStereoPanner() : context.createGain();
        position.connect(master);
        const shore = loop("shore", "bandpass", 1050);
        const deep = loop("deep", "lowpass", 440);
        const current = loop("current", "lowpass", 510);
        graph = { context, sounds, master, shore, deep, current, position };
      } catch {
        context.close().catch(() => {});
      }
    }

    function audible() {
      return enabled && !paused && mainVolume > 0 && graph?.context.state === "running";
    }

    function target(param, value, time, smoothing) {
      param.setTargetAtTime(value, time, smoothing);
    }

    function level() {
      if (!graph) return;
      const { context, master } = graph;
      target(master.gain, enabled && !paused ? mainVolume * 0.94 : 0, context.currentTime, 0.024);
    }

    function quiet() {
      clearTimeout(suspendTimer);
      level();
      if (!graph) return;
      const { context } = graph;
      if (context.state !== "running") return;
      const token = change;
      suspendTimer = setTimeout(() => {
        if (!enabled && change === token && context.state === "running") {
          context.suspend().catch(() => {});
        }
      }, 160);
    }

    function stopEffects() {
      for (const source of voices) {
        try { source.stop(); } catch {}
      }
    }

    function play(name, strength, position = false, speed = 1) {
      if (!audible() || voices.size >= 12) return;
      const { context, sounds, master } = graph;
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = sounds[name];
      source.playbackRate.value = speed;
      gain.gain.value = strength;
      source.connect(gain);
      gain.connect(position ? graph.position : master);
      voices.add(source);
      source.onended = () => {
        voices.delete(source);
        source.disconnect();
        gain.disconnect();
      };
      source.start();
    }

    function mix(time) {
      const { shore, deep, current, position } = graph;
      const { depth, speed, flow, air, near, pan, submerged } = state;
      target(shore.gain.gain, submerged ? 0.018 * (1 - depth) : 0.31, time, 0.15);
      target(deep.gain.gain, submerged ? 0.41 + depth * 0.18 : 0.018, time, 0.2);
      target(deep.filter.frequency, 620 - depth * 355, time, 0.16);
      target(current.gain.gain, submerged ? 0.027 + flow * 0.40 + speed * 0.055 : 0, time, 0.135);
      target(current.filter.frequency, 240 + flow * 650 - depth * 110, time, 0.16);
      if (position.pan) target(position.pan, pan * 0.84, time, 0.07);
      if (!submerged) return;
      if (time >= nextExhale) {
        play("exhale", 0.14 + 0.20 * (1 - air) + 0.07 * speed, false, 0.90 + speed * 0.13);
        nextExhale = time + 3.5 - speed * 0.52 - (1 - air) * 1.56;
      }
      if (near > 0.04 && air > 0.18 && time >= nextTrace) {
        play("trace", 0.10 + near * 0.39, true, 0.84 + near * 0.16);
        nextTrace = time + 3.7 - near * 2.5;
      }
    }

    async function enable(on) {
      const token = ++change;
      enabled = Boolean(on) && !disposed;
      if (!enabled) {
        stopEffects();
        quiet();
        return false;
      }
      clearTimeout(suspendTimer);
      try {
        if (!graph) setup();
        if (!graph) {
          enabled = false;
          return false;
        }
        const { context } = graph;
        if (context.state !== "running") await context.resume();
        if (change !== token || !enabled) {
          if (!enabled) quiet();
          return false;
        }
        enabled = context.state === "running";
        level();
        if (enabled) {
          nextMix = 0;
          nextExhale = context.currentTime + 0.75;
          nextTrace = context.currentTime + 0.42;
          if (audible()) mix(context.currentTime);
        }
        return enabled;
      } catch {
        if (change === token) {
          enabled = false;
          quiet();
        }
        return false;
      }
    }

    function volume(value) {
      mainVolume = clamp(value);
      level();
    }

    function update(input) {
      if (!input || disposed) return;
      const { depth, speed, flow, air, near, pan, submerged } = input;
      const wasSubmerged = state.submerged;
      state = {
        depth: clamp(depth), speed: clamp(speed), flow: clamp(flow),
        air: Number.isFinite(air) ? clamp(air) : 1, near: clamp(near),
        pan: Number.isFinite(pan) ? clamp(pan, -1, 1) : 0, submerged: Boolean(submerged)
      };
      if (!audible()) return;
      const time = graph.context.currentTime;
      if (!wasSubmerged && state.submerged) {
        nextExhale = time + 0.8;
        nextTrace = time + 1.1;
      }
      if (time < nextMix) return;
      nextMix = time + 0.035;
      mix(time);
    }

    function cue(name) {
      if (!audible() || !Object.hasOwn(graph.sounds, name)) return;
      const now = graph.context.currentTime;
      if (now - (previousCue.get(name) ?? -Infinity) < (limits[name] ?? 0.065)) return;
      previousCue.set(name, now);
      const important = name === "alarm" || name === "failure" || name === "home";
      const strength = important ? 0.78 : name === "stroke" ? 0.25 : 0.59;
      play(name, strength, name === "scan" || name === "found");
    }

    function pause(on) {
      paused = Boolean(on);
      level();
      if (paused) stopEffects();
      else if (audible()) {
        nextMix = 0;
        mix(graph.context.currentTime);
      }
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      enabled = false;
      clearTimeout(suspendTimer);
      change++;
      stopEffects();
      if (graph) {
        const { context, master, shore, deep, current } = graph;
        master.disconnect();
        shore.source.stop();
        deep.source.stop();
        current.source.stop();
        context.close().catch(() => {});
        graph = undefined;
      }
    }

    return { enable, volume, update, cue, pause, dispose };
  }

  window.createDiveAudio = createDiveAudio;
})();
