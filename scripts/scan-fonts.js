'use strict';
// Scans Windows system, user-downloaded, and Adobe Fonts directories and writes
// extension/js/fonts-data.js (window.TM_SYSTEM_FONTS) for instant zero-lag loading in CEP 11.
// Entry tuple format: [family, style, postScriptName, sourceCode, filePath]
// sourceCode: 'u' = user/downloaded, 's' = system, 'a' = adobe

const fs = require('fs');
const os = require('os');
const path = require('path');

// Default to os.tmpdir() so personal machine font paths are never written into extension/ by accident.
// Runtime font scanning now happens dynamically inside CEP via extension/js/services/local-scanner.js.
const WRITE_LOCAL_EXT = process.argv.includes('--local-unsafe');
const OUT_FILE = WRITE_LOCAL_EXT
  ? path.join(__dirname, '..', 'extension', 'js', 'fonts-data.js')
  : path.join(os.tmpdir(), 'text-ui-fonts-data.local.js');
const FONT_EXT = /\.(ttf|otf|ttc|otc)$/i;

function readUtf16BE(buf, off, len) {
  let out = '';
  const end = Math.min(buf.length, off + len);
  for (let i = off; i + 1 < end; i += 2) {
    const code = buf.readUInt16BE(i);
    if (code >= 32) out += String.fromCharCode(code);
  }
  return out.trim();
}

function readLatin1(buf, off, len) {
  const end = Math.min(buf.length, off + len);
  let out = '';
  for (let i = off; i < end; i++) {
    const code = buf[i];
    if (code >= 32 && code < 127) out += String.fromCharCode(code);
  }
  return out.trim();
}

function parseSfntAt(fd, sfntOffset, filePath, sourceCode) {
  const sh = Buffer.alloc(12);
  if (fs.readSync(fd, sh, 0, 12, sfntOffset) < 12) return null;
  const numTables = sh.readUInt16BE(4);
  if (!numTables || numTables > 128) return null;

  const tbl = Buffer.alloc(numTables * 16);
  if (fs.readSync(fd, tbl, 0, tbl.length, sfntOffset + 12) < tbl.length) return null;

  let nameOff = 0, nameLen = 0;
  for (let i = 0; i < numTables; i++) {
    if (tbl.toString('ascii', i * 16, i * 16 + 4) === 'name') {
      nameOff = tbl.readUInt32BE(i * 16 + 8);
      nameLen = tbl.readUInt32BE(i * 16 + 12);
      break;
    }
  }
  if (!nameOff || nameLen < 6 || nameLen > 524288) return null;

  const nb = Buffer.alloc(nameLen);
  if (fs.readSync(fd, nb, 0, nameLen, nameOff) < 6) return null;
  const count = nb.readUInt16BE(2);
  const strStart = nb.readUInt16BE(4);

  const picked = {};
  for (let i = 0; i < count; i++) {
    const rec = 6 + i * 12;
    if (rec + 12 > nb.length) break;
    const plat = nb.readUInt16BE(rec);
    const lang = nb.readUInt16BE(rec + 4);
    const id = nb.readUInt16BE(rec + 6);
    if (id !== 1 && id !== 2 && id !== 6 && id !== 16 && id !== 17) continue;
    const len = nb.readUInt16BE(rec + 8);
    const sOff = strStart + nb.readUInt16BE(rec + 10);
    if (sOff + len > nb.length || len === 0) continue;
    const val = (plat === 0 || plat === 3) ? readUtf16BE(nb, sOff, len) : readLatin1(nb, sOff, len);
    if (!val) continue;
    const prio = (plat === 3 ? 4 : plat === 0 ? 3 : 1) + (lang === 0x0409 || lang === 0 ? 2 : 0);
    if (!picked[id] || prio > picked[id].prio) picked[id] = { val, prio };
  }

  const family = (picked[16] && picked[16].val) || (picked[1] && picked[1].val) || '';
  const style = (picked[17] && picked[17].val) || (picked[2] && picked[2].val) || 'Regular';
  const psName = (picked[6] && picked[6].val) || family.replace(/\s+/g, '');
  if (!family || !psName) return null;
  return [family, style, psName, sourceCode, filePath.replace(/\\/g, '/')];
}

function parseFontFile(filePath, sourceCode) {
  let fd;
  const results = [];
  try {
    fd = fs.openSync(filePath, 'r');
    const h = Buffer.alloc(12);
    if (fs.readSync(fd, h, 0, 12, 0) < 12) return results;
    const sig = h.toString('ascii', 0, 4);
    const sigU32 = h.readUInt32BE(0);
    if (sig === 'ttcf') {
      const count = Math.min(h.readUInt32BE(8), 16);
      const offs = Buffer.alloc(count * 4);
      if (fs.readSync(fd, offs, 0, count * 4, 12) === count * 4) {
        for (let i = 0; i < count; i++) {
          const item = parseSfntAt(fd, offs.readUInt32BE(i * 4), filePath, sourceCode);
          if (item) results.push(item);
        }
      }
    } else if (sigU32 === 0x00010000 || sig === 'OTTO' || sig === 'true') {
      const item = parseSfntAt(fd, 0, filePath, sourceCode);
      if (item) results.push(item);
    }
  } catch (e) {
    // Skip unreadable or malformed fonts
  } finally {
    if (fd !== undefined) {
      try { fs.closeSync(fd); } catch (e2) {}
    }
  }
  return results;
}

function walkFonts(dir, sourceCode, out, depth) {
  if (depth > 6 || !fs.existsSync(dir)) return;
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
  for (let i = 0; i < entries.length; i++) {
    const ent = entries[i];
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      walkFonts(full, sourceCode, out, depth + 1);
    } else if (FONT_EXT.test(ent.name)) {
      const parsed = parseFontFile(full, sourceCode);
      for (let j = 0; j < parsed.length; j++) out.push(parsed[j]);
    }
  }
}

function main() {
  const windir = process.env.WINDIR || process.env.SystemRoot || 'C:\\Windows';
  const localApp = process.env.LOCALAPPDATA || '';
  const appData = process.env.APPDATA || '';

  const targets = [
    { dir: localApp ? path.join(localApp, 'Microsoft', 'Windows', 'Fonts') : '', code: 'u' },
    { dir: localApp ? path.join(localApp, 'Adobe', 'CoreSync', 'plugins', 'livetype') : '', code: 'a' },
    { dir: appData ? path.join(appData, 'Adobe', 'CoreSync', 'plugins', 'livetype') : '', code: 'a' },
    { dir: 'C:\\Program Files\\Common Files\\Adobe\\Fonts', code: 'a' },
    { dir: path.join(windir, 'Fonts'), code: 's' }
  ];

  const raw = [];
  const t0 = Date.now();
  for (let i = 0; i < targets.length; i++) {
    if (targets[i].dir) walkFonts(targets[i].dir, targets[i].code, raw, 0);
  }

  // Deduplicate by PostScript name (keep user/adobe priority over system)
  const seen = new Map();
  for (let i = 0; i < raw.length; i++) {
    const row = raw[i];
    const key = row[2].toLowerCase();
    if (!seen.has(key)) seen.set(key, row);
  }

  const list = Array.from(seen.values()).sort(function (a, b) {
    // Sort user-downloaded fonts first, then adobe, then system; then family/style
    const rank = { u: 0, a: 1, s: 2 };
    if (rank[a[3]] !== rank[b[3]]) return rank[a[3]] - rank[b[3]];
    const fc = a[0].localeCompare(b[0]);
    return fc !== 0 ? fc : a[1].localeCompare(b[1]);
  });

  const payload = '// Generated by scripts/scan-fonts.js — do not hand-edit.\n' +
    '// Format: [family, style, postScriptName, source(u=downloaded,a=adobe,s=system), filePath]\n' +
    'window.TM_SYSTEM_FONTS = ' + JSON.stringify(list) + ';\n';

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, payload, 'utf8');

  let uCount = 0, aCount = 0, sCount = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i][3] === 'u') uCount++;
    else if (list[i][3] === 'a') aCount++;
    else sCount++;
  }
  console.log('Scanned ' + list.length + ' unique fonts (downloaded=' + uCount + ', adobe=' + aCount + ', system=' + sCount + ') in ' + (Date.now() - t0) + 'ms -> ' + OUT_FILE);
}

main();
