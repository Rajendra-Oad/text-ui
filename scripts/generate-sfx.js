'use strict';
// Generates 4 lightweight procedural 16-bit mono PCM WAV SFX files into Documents/TextMotion/SFX.
const fs = require('fs');
const path = require('path');
const os = require('os');

const SR = 22050;
const OUT_DIR = path.join(os.homedir(), 'Documents', 'TextMotion', 'SFX');

function writeWav(filePath, samples) {
  const numSamples = samples.length;
  const dataBytes = numSamples * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
}

function genPop() {
  const n = Math.floor(SR * 0.14);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const freq = 540 * Math.exp(-3.2 * t) + 120;
    phase += (2 * Math.PI * freq) / SR;
    const env = Math.sin(Math.min(1, t * 14) * (Math.PI / 2)) * Math.exp(-7 * t);
    out[i] = Math.sin(phase) * env * 0.7;
  }
  return out;
}

function genClick() {
  const n = Math.floor(SR * 0.055);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const env = Math.exp(-18 * t);
    out[i] = (Math.sin(2 * Math.PI * 1650 * (i / SR)) * 0.65 + (Math.random() * 2 - 1) * 0.25) * env * 0.6;
  }
  return out;
}

function genWhoosh() {
  const n = Math.floor(SR * 0.36);
  const out = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const env = Math.pow(Math.sin(Math.PI * t), 1.6);
    const cutoff = 0.04 + 0.32 * env;
    const noise = Math.random() * 2 - 1;
    lp += cutoff * (noise - lp);
    out[i] = lp * env * 1.1;
  }
  return out;
}

function genRiser() {
  const n = Math.floor(SR * 0.45);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const freq = 180 + 780 * t * t;
    phase += (2 * Math.PI * freq) / SR;
    const env = Math.pow(t, 1.4) * (t > 0.92 ? (1 - t) / 0.08 : 1);
    out[i] = (Math.sin(phase) * 0.55 + Math.sin(phase * 1.5) * 0.2) * env * 0.55;
  }
  return out;
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const files = [
  ['pop.wav', genPop()],
  ['click.wav', genClick()],
  ['whoosh.wav', genWhoosh()],
  ['riser.wav', genRiser()]
];
for (const [name, data] of files) {
  const dest = path.join(OUT_DIR, name);
  writeWav(dest, data);
  console.log('Generated ' + dest + ' (' + (44 + data.length * 2) + ' bytes)');
}
