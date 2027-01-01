# Glyphbeat: SFX Studio and release plan (for Antigravity)

Repo: https://github.com/Rajendra-Oad/text-ui (v1.1.1, commit c917c9c)

## How to use this file

Put it in the repo root. Give Antigravity one phase at a time with this prompt:

> Read this file. Implement only Phase N. Keep every existing feature and element ID. Host code in `extension/host` must stay ES3. Run `node scripts/check-es3.js` and every file in `tests/`. Show me the diff before committing.

## Release verdict

**Ready as a Windows beta. Not ready to call production.** All 7 test files pass and v1.1.1 is published. I have not run it inside Premiere Pro or After Effects.

| Priority | Problem | Phase |
| --- | --- | --- |
| Blocker | Placing a sound checks only 0.5 s of free space, then overwrites for the sound's full length. Longer sounds can destroy audio on that track. | 0 |
| Blocker | No recorded live pass on the Premiere and After Effects versions you advertise. README says macOS is untested. | 3 |
| Blocker for public release | Panel is unsigned and relies on `PlayerDebugMode`. | 3 |
| High | Updater does not verify a checksum of the downloaded zip. | 3 |
| Medium | Release workflow does not run the tests. README still describes a 3px progress bar. | 3 |

## Phase 0: fix the overwrite bug (do this first)

In `extension/host/ppro/index.jsx`, function `tmPlaceSFX`, replace everything from `var s = TM.selection();` to the final `return tmOk(...)` with:

```javascript
    var s = TM.selection();
    var bin = TM.findBin('Text Motion SFX');
    var item = null, i;
    for (i = 0; i < bin.children.numItems; i++) {   // reuse, no duplicate imports
      try {
        if (String(bin.children[i].getMediaPath()).replace(/\\/g, '/') === f.fsName.replace(/\\/g, '/')) { item = bin.children[i]; break; }
      } catch (eP) {}
    }
    if (!item) {
      var before = TM.binIds(bin);
      app.project.importFiles([f.fsName], true, bin, false);
      for (i = 0; i < bin.children.numItems; i++) {
        if (!before[bin.children[i].nodeId]) { item = bin.children[i]; break; }
      }
    }
    if (!item) { return tmErr('Premiere did not import the SFX audio.', 'SFX_IMPORT_FAILED'); }
    var dur = Number(data.duration) || 0;
    if (!dur) { try { dur = item.getOutPoint(2).seconds - item.getInPoint(2).seconds; } catch (eD) {} }
    if (!(dur > 0)) { return tmErr('Could not read the sound length, so nothing was placed.', 'SFX_NO_LENGTH'); }
    var start = s.seq.getPlayerPosition().seconds;
    if (data.anchor === 'clipStart' && s.sel && s.sel.length) { start = s.sel[0].start.seconds; }
    start += Number(data.offset) || 0;
    if (start < 0) { start = 0; }
    var aTracks = s.seq.audioTracks, t;
    for (t = 0; t < aTracks.numTracks; t++) {
      if (TM.trackFree(aTracks[t], start, start + dur + 0.05)) {
        aTracks[t].overwriteClip(item, start);
        return tmOk({ name: label, track: 'A' + (t + 1), startSec: start });
      }
    }
    return tmErr('No audio track has room for this sound. Add a track.', 'NO_AUDIO_TRACK');
```

Test on a copy of a project: put music on A1 starting 1 s after the playhead, place a 3 s sound, and confirm the music is untouched.

## Phase 1: SFX Studio

### Behaviour

Clicking a sound **selects and plays it in the panel**. Nothing touches the timeline until you press **Add sound**. What you hear is rendered to a WAV file, and that exact file is placed, so no Premiere audio effects are needed.

```
SOUND
[Pop] [Click] [Impact] [Whoosh] [Riser] [+ My file]
[~~~~~~~ waveform, drag ends to trim ~~~~~~~]
[> Play]  [x] Play with animation
Volume   -24 ---o--- +6 dB
Pan        L ---o--- R
Speed    0.5x --o--- 2x   (changes pitch too)
Fade in / Fade out
Low cut / High cut
Reverb   0 --o------ 100%
[ ] Reverse
Trigger  (o) Once  ( ) Every word  ( ) Every letter
Timing   Playhead / Clip start, offset -2 s to +2 s
[Reset] [Save sound preset]        [ Add sound ]
```

### Files

| File | Change |
| --- | --- |
| `extension/js/services/sfx-engine.js` | New: code below |
| `extension/js/ui/tab-sfx.js` | New: the controls above, replacing the `tm-sfx-list` chips built by `loadSFXList` |
| `extension/index.html` | Load both scripts before `panel.js` |
| `extension/js/services/preview-renderer.js` | Add `TM.preview.getHitTimes(mode)` |
| `.github/workflows/release.yml` | Already copies `js/services/*.js` and `js/ui/*.js` |

### Sound engine (tested in Chromium: all five built-in sounds render)

Pitch and speed move together. Independent pitch shifting is a later feature.

```javascript
(function (global) {
  "use strict";
  var TM = (global.TM = global.TM || {});
  var RATE = 48000;
  var DEFAULTS = { gainDb: -6, pan: 0, speed: 1, reverse: false, trimStart: 0, trimEnd: 0,
    fadeIn: 0.005, fadeOut: 0.05, highPass: 20, lowPass: 20000, reverb: 0 };

  // Built-in sounds are generated from code, so no audio licences are needed.
  var SYNTH = {
    pop:    { dur: 0.12, f: function (t, d) { return Math.sin(2 * Math.PI * (600 * t - 1800 * t * t)) * Math.exp(-t * 35); } },
    click:  { dur: 0.04, f: function (t) { return (Math.random() * 2 - 1) * Math.exp(-t * 180); } },
    impact: { dur: 0.60, f: function (t) { return Math.sin(2 * Math.PI * (90 * t - 40 * t * t)) * Math.exp(-t * 7); } },
    whoosh: { dur: 0.50, f: function (t, d) { return (Math.random() * 2 - 1) * Math.pow(Math.sin(Math.PI * t / d), 2) * 0.6; } },
    riser:  { dur: 1.00, f: function (t, d) { return Math.sin(2 * Math.PI * (200 * t + 400 * t * t)) * (t / d) * 0.6; } }
  };

  function synth(ctx, name) {
    var s = SYNTH[name], n = Math.round(s.dur * ctx.sampleRate);
    var buf = ctx.createBuffer(1, n, ctx.sampleRate), data = buf.getChannelData(0);
    for (var i = 0; i < n; i++) data[i] = s.f(i / ctx.sampleRate, s.dur);
    return buf;
  }

  function slice(ctx, src, p) {
    var a = Math.floor(p.trimStart * src.sampleRate);
    var b = src.length - Math.floor(p.trimEnd * src.sampleRate);
    var n = Math.max(1, b - a);
    var out = ctx.createBuffer(src.numberOfChannels, n, src.sampleRate);
    for (var c = 0; c < src.numberOfChannels; c++) {
      var d = out.getChannelData(c);
      d.set(src.getChannelData(c).subarray(a, a + n));
      if (p.reverse) d.reverse();
    }
    return out;
  }

  function impulse(ctx, seconds) {
    var n = Math.round(seconds * ctx.sampleRate), buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3) * 0.2;
    }
    return buf;
  }

  // source: a synth name or a decoded AudioBuffer. hits: start times in seconds.
  function render(source, params, hits) {
    var p = Object.assign({}, DEFAULTS, params);
    hits = hits && hits.length ? hits : [0];
    var probe = new OfflineAudioContext(2, 1, RATE);
    var base = typeof source === "string" ? synth(probe, source) : source;
    var clip = slice(probe, base, p);
    var len = clip.duration / p.speed;
    var tail = p.reverb > 0 ? 1.2 : 0;
    var total = Math.max.apply(null, hits) + len + tail;
    var ctx = new OfflineAudioContext(2, Math.ceil(total * RATE), RATE);

    var bus = ctx.createGain(); bus.gain.value = Math.pow(10, p.gainDb / 20);
    var hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = p.highPass;
    var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = p.lowPass;
    var pan = ctx.createStereoPanner(); pan.pan.value = p.pan;
    bus.connect(hp); hp.connect(lp); lp.connect(pan); pan.connect(ctx.destination);
    if (p.reverb > 0) {
      var verb = ctx.createConvolver(); verb.buffer = impulse(ctx, 1.2);
      var wet = ctx.createGain(); wet.gain.value = p.reverb;
      pan.connect(verb); verb.connect(wet); wet.connect(ctx.destination);
    }
    hits.forEach(function (at) {
      var node = ctx.createBufferSource(), env = ctx.createGain();
      node.buffer = clip; node.playbackRate.value = p.speed;
      var fi = Math.min(p.fadeIn, len / 2), fo = Math.min(p.fadeOut, len / 2);
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(1, at + fi);
      env.gain.setValueAtTime(1, at + len - fo);
      env.gain.linearRampToValueAtTime(0, at + len);
      node.connect(env); env.connect(bus); node.start(at);
    });
    return ctx.startRendering();
  }

  function toWav(buf) {
    var ch = buf.numberOfChannels, n = buf.length, bytes = 44 + n * ch * 2;
    var v = new DataView(new ArrayBuffer(bytes));
    function str(o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); }
    str(0, "RIFF"); v.setUint32(4, bytes - 8, true); str(8, "WAVEfmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
    v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * ch * 2, true);
    v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); str(36, "data");
    v.setUint32(40, n * ch * 2, true);
    var data = [], o = 44;
    for (var c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    for (var i = 0; i < n; i++) for (var k = 0; k < ch; k++, o += 2) {
      var s = Math.max(-1, Math.min(1, data[k][i]));
      v.setInt16(o, s * 32767, true);
    }
    return new Uint8Array(v.buffer);
  }

  // folder must be the one returned by tmListSFX (Documents may be redirected to OneDrive).
  function saveWav(folder, name, bytes) {
    var fs = require("fs"), path = require("path");
    var dir = path.join(folder, "rendered");
    fs.mkdirSync(dir, { recursive: true });
    var file = path.join(dir, name.replace(/[^\w-]+/g, "_") + "_" + Date.now() + ".wav");
    fs.writeFileSync(file, Buffer.from(bytes));
    return file.replace(/\\/g, "/");
  }

  TM.sfx = { DEFAULTS: DEFAULTS, SYNTH: SYNTH, render: render, toWav: toWav, saveWav: saveWav };
})(window);
```

### Wiring

```javascript
var state = { source: "pop", params: Object.assign({}, TM.sfx.DEFAULTS) };
var player = new AudioContext(), playing = null;

function build(hits) { return TM.sfx.render(state.source, state.params, hits); }

function audition() {
  build().then(function (buf) {
    if (playing) playing.stop();
    playing = player.createBufferSource();
    playing.buffer = buf; playing.connect(player.destination); playing.start();
  });
}

function addToTimeline(opts) {
  TM.host.callHost("tmListSFX", {}, function (list) {
    if (!list.ok) return toast(list.message, true);
    build(opts.hits).then(function (buf) {
      var path = TM.sfx.saveWav(list.folder, opts.name, TM.sfx.toWav(buf));
      TM.host.callHost("tmPlaceSFX", { path: path, name: opts.name, duration: buf.duration,
        anchor: opts.anchor, offset: opts.offset }, function (res) {
        toast(res.ok ? "Sound added on " + res.track : res.message, !res.ok);
      });
    }).catch(function (e) { toast("Sound failed: " + e.message, true); });
  });
}
```

- **My file:** read it with `require("fs").readFileSync(path)`, copy the bytes into an `ArrayBuffer`, call `player.decodeAudioData`, and use the result as `state.source`.
- **Every word / letter:** `getHitTimes(mode)` returns the `startSec` of each entry in `activeGranularPlan.schedules`, built for that unit. Limit it to 200 hits.
- **Play with animation:** call `TM.preview.replay()` and start the sound together. At 0.6x or 1.5x preview speed, divide each hit time by the speed.
- **Saved sound presets:** store `{name, source, params}` in `localStorage`, with export and import.
- **After Effects:** in `tmAEPlaceSFX`, set `lyr.startTime` to `comp.time` (or the selected layer's `inPoint`) plus `data.offset`. Read both before adding the new layer.

### Done when

1. Moving any slider changes what you hear.
2. The placed audio matches the panel preview.
3. Existing audio is never overwritten.
4. Files in `Documents/TextMotion/SFX` still appear.
5. A new test file checks WAV header, length and volume.

## Phase 2: animation features worth adding

Do these after release. In order of value:

1. **One-step undo or a safe "Restore previous"** in Premiere: save the touched properties before Apply.
2. **Beat and marker sync:** start each word on a sequence marker.
3. **Stagger across clips:** Apply already loops over selected clips; add a delay between them.
4. **Clear Keys and alignment in After Effects**, which the README lists as missing.
5. **Confirm before Clear Keys** in Premiere.
6. **Sound linked to a preset:** for example, Pop In suggests Pop. Off by default.
7. **Independent pitch control.**

## Phase 3: release checklist

- [ ] Phase 0 fixed and tested on a project copy.
- [ ] Live test sheet for each advertised host version, on Windows and macOS: apply, remove, create, captions, presets, sounds, updater, restart. Drop any version you cannot test.
- [ ] Sign as a ZXP with Adobe's ZXPSignCmd and remove the `PlayerDebugMode` requirement from the installers.
- [ ] Publish a SHA-256 file with each release; the updater must refuse a mismatch.
- [ ] Add a step to `release.yml` that runs every test and `check-es3.js`.
- [ ] Update README and screenshots.
- [ ] Check the Glyphbeat name against trademark registers.
- [ ] Only ship sound files you own or have a licence to redistribute. The built-in ones are generated by code.

## Longer term: UXP

Adobe says it will retire CEP at the end of 2029, and its timeline stops new CEP Marketplace submissions for Premiere in December 2027. Keep UI and logic separate from host calls so a UXP port is easier.
Source: https://blog.developer.adobe.com/en/publish/2026/09/investing-in-the-future-of-creative-cloud-extensibility-uxp-comes-to-our-flagship-applications
