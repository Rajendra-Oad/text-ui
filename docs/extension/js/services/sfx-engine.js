(function (global) {
  "use strict";

  var TM = (global.TM = global.TM || {});
  var RATE = 48000;
  var DEFAULTS = {
    gainDb: -6,
    pan: 0,
    speed: 1,
    pitchSemitones: 0,
    reverse: false,
    trimStart: 0,
    trimEnd: 0,
    fadeIn: 0.005,
    fadeOut: 0.05,
    highPass: 20,
    lowPass: 20000,
    reverb: 0
  };

  var PRESET_SOUND_LINKS = {
    "pop-in": "pop",
    "pop-and-drop": "pop",
    "bounce-stack": "pop",
    "box-pop": "pop",
    "callout-pop": "pop",
    "stretch-snap": "pop",
    "hormozi-pop": "pop",
    "podcast-pop": "pop",
    "snap-zoom": "impact",
    "slam-and-shake": "impact",
    "slam-bounce": "impact",
    "impact-slam": "impact",
    "side-slam": "impact",
    "stomp": "impact",
    "stomp-slam": "impact",
    "whip-swipe": "whoosh",
    "bullet-train": "whoosh",
    "zoom-through": "whoosh",
    "speed-slide": "whoosh",
    "power-up": "riser",
    "zoom-burst": "riser",
    "flicker-on-off": "click",
    "flicker-flash": "click",
    "typewriter-erase": "click",
    "reverse-typewriter": "click",
    "scramble-decode": "click"
  };

  // Built-in sounds are generated from code, so no audio licences are needed.
  var SYNTH = {
    pop:    { label: "Pop",    dur: 0.12, f: function (t)    { return Math.sin(2 * Math.PI * (600 * t - 1800 * t * t)) * Math.exp(-t * 35); } },
    click:  { label: "Click",  dur: 0.04, f: function (t)    { return (Math.random() * 2 - 1) * Math.exp(-t * 180); } },
    impact: { label: "Impact", dur: 0.60, f: function (t)    { return Math.sin(2 * Math.PI * (90 * t - 40 * t * t)) * Math.exp(-t * 7); } },
    whoosh: { label: "Whoosh", dur: 0.50, f: function (t, d) { return (Math.random() * 2 - 1) * Math.pow(Math.sin(Math.PI * t / d), 2) * 0.6; } },
    riser:  { label: "Riser",  dur: 1.00, f: function (t, d) { return Math.sin(2 * Math.PI * (200 * t + 400 * t * t)) * (t / d) * 0.6; } }
  };

  function getRequire() {
    if (typeof require === "function") return require;
    if (global && typeof global.require === "function") return global.require;
    return null;
  }

  function mergeParams(params) {
    var out = {}, k;
    for (k in DEFAULTS) {
      if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) out[k] = DEFAULTS[k];
    }
    if (params && typeof params === "object") {
      for (k in params) {
        if (Object.prototype.hasOwnProperty.call(params, k) && params[k] !== undefined && params[k] !== null) {
          out[k] = params[k];
        }
      }
    }
    out.gainDb = Math.max(-24, Math.min(6, Number(out.gainDb)));
    if (!isFinite(out.gainDb)) out.gainDb = DEFAULTS.gainDb;
    out.pan = Math.max(-1, Math.min(1, Number(out.pan)));
    if (!isFinite(out.pan)) out.pan = 0;
    out.speed = Math.max(0.5, Math.min(2, Number(out.speed)));
    if (!isFinite(out.speed)) out.speed = 1;
    out.pitchSemitones = Math.max(-12, Math.min(12, Number(out.pitchSemitones) || 0));
    if (!isFinite(out.pitchSemitones)) out.pitchSemitones = 0;
    out.reverse = !!out.reverse;
    out.trimStart = Math.max(0, Number(out.trimStart) || 0);
    out.trimEnd = Math.max(0, Number(out.trimEnd) || 0);
    out.fadeIn = Math.max(0, Math.min(2, Number(out.fadeIn)));
    if (!isFinite(out.fadeIn)) out.fadeIn = DEFAULTS.fadeIn;
    out.fadeOut = Math.max(0, Math.min(2, Number(out.fadeOut)));
    if (!isFinite(out.fadeOut)) out.fadeOut = DEFAULTS.fadeOut;
    out.highPass = Math.max(20, Math.min(4000, Number(out.highPass)));
    if (!isFinite(out.highPass)) out.highPass = DEFAULTS.highPass;
    out.lowPass = Math.max(500, Math.min(20000, Number(out.lowPass)));
    if (!isFinite(out.lowPass)) out.lowPass = DEFAULTS.lowPass;
    out.reverb = Math.max(0, Math.min(1, Number(out.reverb)));
    if (!isFinite(out.reverb)) out.reverb = 0;
    return out;
  }

  function synth(ctx, name) {
    var s = SYNTH[name] || SYNTH.pop;
    var sr = ctx ? ctx.sampleRate : RATE;
    var n = Math.max(1, Math.round(s.dur * sr));
    var buf = ctx.createBuffer(1, n, sr);
    var data = buf.getChannelData(0);
    for (var i = 0; i < n; i++) {
      data[i] = s.f(i / sr, s.dur);
    }
    return buf;
  }

  // Deterministic preview peaks for built-in synth sounds (zero AudioContext needed)
  function getSynthSamples(name, numSamples) {
    var s = SYNTH[name] || SYNTH.pop;
    var n = Math.max(16, numSamples || 256);
    var arr = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var t = (i / n) * s.dur;
      var v;
      if (name === "click") {
        v = Math.sin(i * 19.7) * Math.exp(-t * 180);
      } else if (name === "whoosh") {
        v = (0.45 + 0.55 * Math.abs(Math.sin(i * 12.3))) * Math.pow(Math.sin(Math.PI * t / s.dur), 2) * 0.6;
      } else {
        v = s.f(t, s.dur);
      }
      arr[i] = Math.max(-1, Math.min(1, v));
    }
    return { duration: s.dur, samples: arr };
  }

  // Duration-preserving Hann-windowed overlap-add pitch shifter (pure JS, zero dependencies).
  function pitchShiftChannel(input, pitchRatio) {
    var len = input.length;
    if (!len || !isFinite(pitchRatio) || Math.abs(pitchRatio - 1) < 0.005) {
      return Float32Array.from(input);
    }
    var grainSize = Math.min(2048, len < 256 ? 64 : (len < 1024 ? 256 : (len < 4096 ? 1024 : 2048)));
    var hop = Math.max(16, Math.floor(grainSize / 4));
    var out = new Float32Array(len);
    var norm = new Float32Array(len);
    var win = new Float32Array(grainSize);
    for (var wi = 0; wi < grainSize; wi++) {
      win[wi] = 0.5 * (1 - Math.cos((2 * Math.PI * wi) / (grainSize - 1)));
    }
    for (var pos = 0; pos < len; pos += hop) {
      for (var i = 0; i < grainSize; i++) {
        var dst = pos + i;
        if (dst >= len) break;
        var srcPos = pos + i * pitchRatio;
        var idx = Math.floor(srcPos);
        var frac = srcPos - idx;
        var s0 = idx >= 0 && idx < len ? input[idx] : 0;
        var s1 = idx + 1 >= 0 && idx + 1 < len ? input[idx + 1] : s0;
        var w = win[i];
        out[dst] += (s0 + (s1 - s0) * frac) * w;
        norm[dst] += w * w;
      }
    }
    for (var j = 0; j < len; j++) {
      out[j] = norm[j] > 1e-4 ? Math.max(-1, Math.min(1, out[j] / Math.sqrt(norm[j]))) : input[j];
    }
    return out;
  }

  function slice(ctx, src, p) {
    var sr = src.sampleRate;
    var maxStart = Math.max(0, src.length - 1);
    var a = Math.max(0, Math.min(maxStart, Math.floor(p.trimStart * sr)));
    var b = Math.max(a + 1, Math.min(src.length, src.length - Math.floor(p.trimEnd * sr)));
    var n = Math.max(1, b - a);
    var pitchRatio = Math.pow(2, (Number(p.pitchSemitones) || 0) / 12);
    var out = ctx.createBuffer(src.numberOfChannels, n, sr);
    for (var c = 0; c < src.numberOfChannels; c++) {
      var seg = Float32Array.from(src.getChannelData(c).subarray(a, a + n));
      if (p.reverse) seg.reverse();
      if (Math.abs(pitchRatio - 1) >= 0.005) {
        seg = pitchShiftChannel(seg, pitchRatio);
      }
      out.getChannelData(c).set(seg);
    }
    return out;
  }

  function impulse(ctx, seconds) {
    var n = Math.max(1, Math.round(seconds * ctx.sampleRate));
    var buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < n; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3) * 0.2;
      }
    }
    return buf;
  }

  function getOfflineCtor() {
    return global.OfflineAudioContext || global.webkitOfflineAudioContext || null;
  }

  function getDuration(source) {
    if (typeof source === "string") {
      return (SYNTH[source] || SYNTH.pop).dur;
    }
    return source && isFinite(source.duration) ? source.duration : 0;
  }

  function computePeaks(source, numBars) {
    var bars = Math.max(16, numBars || 96);
    var peaks = [];
    var i, j, start, end, maxAbs, v;
    if (typeof source === "string") {
      var syn = getSynthSamples(source, bars * 6);
      var sd = syn.samples;
      var stepS = sd.length / bars;
      for (i = 0; i < bars; i++) {
        start = Math.floor(i * stepS);
        end = Math.min(sd.length, Math.max(start + 1, Math.floor((i + 1) * stepS)));
        maxAbs = 0;
        for (j = start; j < end; j++) {
          v = Math.abs(sd[j]);
          if (v > maxAbs) maxAbs = v;
        }
        peaks.push(maxAbs);
      }
      return peaks;
    }
    if (source && typeof source.getChannelData === "function" && source.length > 0) {
      var ch0 = source.getChannelData(0);
      var stepB = ch0.length / bars;
      for (i = 0; i < bars; i++) {
        start = Math.floor(i * stepB);
        end = Math.min(ch0.length, Math.max(start + 1, Math.floor((i + 1) * stepB)));
        maxAbs = 0;
        for (j = start; j < end; j++) {
          v = Math.abs(ch0[j]);
          if (v > maxAbs) maxAbs = v;
        }
        peaks.push(Math.min(1, maxAbs));
      }
      return peaks;
    }
    for (i = 0; i < bars; i++) peaks.push(0.05);
    return peaks;
  }

  // source: a synth name or a decoded AudioBuffer. hits: start times in seconds.
  function render(source, params, hits) {
    var OfflineCtor = getOfflineCtor();
    if (!OfflineCtor) {
      return Promise.reject(new Error("Web Audio OfflineAudioContext is unavailable in this environment."));
    }
    var p = mergeParams(params);
    var safeHits = [];
    if (hits && hits.length) {
      for (var hi = 0; hi < hits.length && hi < 200; hi++) {
        var hv = Number(hits[hi]);
        if (isFinite(hv) && hv >= 0) safeHits.push(hv);
      }
    }
    if (!safeHits.length) safeHits = [0];

    var probe = new OfflineCtor(2, 1, RATE);
    var base = typeof source === "string" ? synth(probe, source) : source;
    if (!base || !base.length) {
      return Promise.reject(new Error("No audio source loaded."));
    }
    var clip = slice(probe, base, p);
    var len = Math.max(0.002, clip.duration / p.speed);
    var tail = p.reverb > 0 ? 1.2 : 0;
    var maxHit = safeHits[0];
    for (var m = 1; m < safeHits.length; m++) {
      if (safeHits[m] > maxHit) maxHit = safeHits[m];
    }
    var total = maxHit + len + tail;
    var frameCount = Math.max(1, Math.ceil(total * RATE));
    var ctx = new OfflineCtor(2, frameCount, RATE);

    var bus = ctx.createGain();
    bus.gain.value = Math.pow(10, p.gainDb / 20);
    var hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = p.highPass;
    var lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = p.lowPass;
    var outNode = lp;
    bus.connect(hp);
    hp.connect(lp);
    if (typeof ctx.createStereoPanner === "function") {
      var pan = ctx.createStereoPanner();
      pan.pan.value = p.pan;
      lp.connect(pan);
      outNode = pan;
    }
    outNode.connect(ctx.destination);
    if (p.reverb > 0) {
      var verb = ctx.createConvolver();
      verb.buffer = impulse(ctx, 1.2);
      var wet = ctx.createGain();
      wet.gain.value = p.reverb;
      outNode.connect(verb);
      verb.connect(wet);
      wet.connect(ctx.destination);
    }

    safeHits.forEach(function (at) {
      var node = ctx.createBufferSource();
      var env = ctx.createGain();
      node.buffer = clip;
      node.playbackRate.value = p.speed;
      var fi = Math.max(0.0005, Math.min(p.fadeIn, len * 0.49));
      var fo = Math.max(0.0005, Math.min(p.fadeOut, len * 0.49));
      var sustainAt = Math.max(at + fi, at + len - fo);
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(1, at + fi);
      env.gain.setValueAtTime(1, sustainAt);
      env.gain.linearRampToValueAtTime(0, at + len);
      node.connect(env);
      env.connect(bus);
      node.start(at);
    });
    return ctx.startRendering();
  }

  function toWav(buf) {
    var ch = buf.numberOfChannels;
    var n = buf.length;
    var sr = buf.sampleRate || RATE;
    var bytes = 44 + n * ch * 2;
    var v = new DataView(new ArrayBuffer(bytes));
    function str(o, s) {
      for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
    }
    str(0, "RIFF");
    v.setUint32(4, bytes - 8, true);
    str(8, "WAVEfmt ");
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, ch, true);
    v.setUint32(24, sr, true);
    v.setUint32(28, sr * ch * 2, true);
    v.setUint16(32, ch * 2, true);
    v.setUint16(34, 16, true);
    str(36, "data");
    v.setUint32(40, n * ch * 2, true);
    var data = [];
    var o = 44;
    for (var c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    for (var i = 0; i < n; i++) {
      for (var k = 0; k < ch; k++, o += 2) {
        var s = Math.max(-1, Math.min(1, data[k][i]));
        v.setInt16(o, s < 0 ? Math.round(s * 32768) : Math.round(s * 32767), true);
      }
    }
    return new Uint8Array(v.buffer);
  }

  // folder must be the one returned by tmListSFX (Documents may be redirected to OneDrive).
  function saveWav(folder, name, bytes) {
    var req = getRequire();
    if (!req) {
      throw new Error("Node file access is unavailable outside Adobe CEP.");
    }
    var fs = req("fs");
    var path = req("path");
    var dir = path.join(folder, "rendered");
    fs.mkdirSync(dir, { recursive: true });
    var safeName = String(name || "sfx").replace(/[^\w-]+/g, "_").replace(/^_+|_+$/g, "") || "sfx";
    var file = path.join(dir, safeName + "_" + Date.now() + ".wav");
    fs.writeFileSync(file, Buffer.from(bytes));
    return file.replace(/\\/g, "/");
  }

  function decodeFile(filePath, audioCtx) {
    var req = getRequire();
    if (!req) {
      return Promise.reject(new Error("Node file access is unavailable outside Adobe CEP."));
    }
    if (!audioCtx || typeof audioCtx.decodeAudioData !== "function") {
      return Promise.reject(new Error("Web Audio decodeAudioData is unavailable."));
    }
    try {
      var fs = req("fs");
      var raw = fs.readFileSync(filePath);
      var ab = new ArrayBuffer(raw.byteLength);
      var view = new Uint8Array(ab);
      view.set(raw);
      return audioCtx.decodeAudioData(ab);
    } catch (e) {
      return Promise.reject(e);
    }
  }

  var api = {
    RATE: RATE,
    DEFAULTS: DEFAULTS,
    SYNTH: SYNTH,
    PRESET_SOUND_LINKS: PRESET_SOUND_LINKS,
    mergeParams: mergeParams,
    pitchShiftChannel: pitchShiftChannel,
    getDuration: getDuration,
    getSynthSamples: getSynthSamples,
    computePeaks: computePeaks,
    render: render,
    toWav: toWav,
    saveWav: saveWav,
    decodeFile: decodeFile
  };

  TM.sfx = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
