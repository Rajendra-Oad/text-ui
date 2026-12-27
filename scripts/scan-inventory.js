'use strict';
// Phase 1/2 Real Environment Scanner (Windows registry + disk).
// Never assumes C: drive; reads HKLM Adobe paths, MediaCore, AppData CEP/MOGRT, and presets.
// Writes compact cached data to extension/js/inventory-data.js (window.TM_INVENTORY).

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

// Default to os.tmpdir() so personal machine paths/plugins are never written into extension/ by accident.
// Runtime plugin scanning now happens dynamically inside CEP via extension/js/services/local-scanner.js.
const WRITE_LOCAL_EXT = process.argv.includes('--local-unsafe');
const OUT_FILE = WRITE_LOCAL_EXT
  ? path.join(__dirname, '..', 'extension', 'js', 'inventory-data.js')
  : path.join(os.tmpdir(), 'text-ui-inventory-data.local.js');

function readRegValue(key, valueName) {
  try {
    const args = ['query', key];
    if (valueName) args.push('/v', valueName);
    else args.push('/ve');
    const out = execFileSync('reg.exe', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const lines = out.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^\s*(?:\(Default\)|[^\s]+)\s+REG_[A-Z_]+\s+(.+)$/);
      if (m) return m[1].trim();
    }
  } catch (e) {}
  return '';
}

function cleanDisplay(filename) {
  return filename
    .replace(/\.(aex|prm|ofx|blaceplugin|ffx|prfpset|mogrt|jsx|jsxbin)$/i, '')
    .replace(/^AEFilter/, '')
    .replace(/^S_/, 'S_')
    .replace(/^BCC/, 'BCC ')
    .replace(/_64$/i, '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function walkFiles(dir, exts, maxFiles, out) {
  if (!dir || !fs.existsSync(dir)) return;
  const stack = [dir];
  while (stack.length && out.length < maxFiles) {
    const cur = stack.pop();
    let entries;
    try { entries = fs.readdirSync(cur, { withFileTypes: true }); } catch (e) { continue; }
    for (let i = 0; i < entries.length && out.length < maxFiles; i++) {
      const ent = entries[i];
      const full = path.join(cur, ent.name);
      if (ent.isDirectory()) {
        // Skip internal bundle/resource directories that bloat scans
        if (/^(resources|mochaui|python|lib|xml|presets|help|documentation|licenses)$/i.test(ent.name)) continue;
        stack.push(full);
      } else if (exts.test(ent.name)) {
        out.push(full);
      }
    }
  }
}

function classifyNativeEffect(relPath, fileName) {
  const s = (relPath + '/' + fileName).toLowerCase();
  if (/blur|sharpen|unsharp|median|bilateral|radial_blur|fast_blur|gaussian|directionalblur|smartblur/.test(s)) return 'Blur & Sharpen';
  if (/color|lumetri|levels|curves|tint|tritone|hue|sat|exposure|channel_mixer|photo filter|vibrance|gamma|auto(color|contrast|levels)|blackandwhite|b-c|gradient|ramp|fill|eyedropper|ocio/.test(s)) return 'Color Correction';
  if (/distort|bulge|corner_pin|displacement|liquify|magnify|mirror|offset|polar|ripple|spherize|turbulent|twirl|wave_warp|warp|reshape|mshwrp|bez/.test(s)) return 'Distort';
  if (/wipe|dissolve|dip|morph|iris|venetian|slide|transition/.test(s)) return 'Video Transitions';
  if (/basic_3d|camera|bevel|drop_shadow|radialshadow|perspective|3dglasses|vr/.test(s)) return 'Perspective';
  if (/glow|emboss|find_edges|mosaic|noise|posterize|roughen|scatter|strobe|threshold|cartoon|brush_strokes|texturize|alpha_?glow|glitch|digitalglitch/.test(s)) return 'Stylize';
  if (/transform|crop|flip|motion\.aex|opacity\.aex/.test(s)) return 'Transform';
  if (/expressioncontrols|slider|checkbox|angle|point|3d point|layer control/.test(s)) return 'Expression Controls';
  if (/basic_text|path_text|numbers|timecode|clipname/.test(s)) return 'Text';
  if (/beam|checkerboard|circle|ellipse|fractal|grid|lens_flare|lightning|particle|radio_waves|scribble|vegas|cellpattern|foam|caustics/.test(s)) return 'Generate';
  return 'Other Native';
}

function textCompatScore(name, category) {
  const s = (name + ' ' + category).toLowerCase();
  if (/glow|shadow|blur|drop|bevel|fill|ramp|gradient|glitch|chromatic|transform|corner|stroke|turbulent|displace|scale|mosaic|posterize|tint/.test(s)) return true;
  return false;
}

function detectAdobePaths() {
  const pproReg = readRegValue('HKLM\\SOFTWARE\\Adobe\\Premiere Pro\\23.0', 'PluginInstallPath');
  const pproSeq = readRegValue('HKLM\\SOFTWARE\\Adobe\\Premiere Pro\\23.0', 'SequencePresetsPath');
  const pproExe = readRegValue('HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\Adobe Premiere Pro.exe', '');
  const aeApp = readRegValue('HKLM\\SOFTWARE\\Adobe\\After Effects\\23.0', 'InstallPath');
  const aePlug = readRegValue('HKLM\\SOFTWARE\\Adobe\\After Effects\\23.0', 'PluginInstallPath');
  const aeFfx = readRegValue('HKLM\\SOFTWARE\\Adobe\\After Effects\\23.0', 'FFXInstallPath');
  const mcReg = readRegValue('HKLM\\SOFTWARE\\Adobe\\Premiere Pro\\23.0', 'CommonPluginInstallPath')
    || readRegValue('HKLM\\SOFTWARE\\Adobe\\After Effects\\23.0', 'CommonPluginInstallPath');

  let pproRoot = pproExe ? path.dirname(pproExe.replace(/"/g, '')) : '';
  if (!pproRoot && pproSeq) pproRoot = path.resolve(pproSeq, '..', '..');
  let pproPlugins = '';
  if (pproRoot) {
    if (fs.existsSync(path.join(pproRoot, 'PlugIns'))) pproPlugins = path.join(pproRoot, 'PlugIns');
    else if (fs.existsSync(path.join(pproRoot, 'Plug-ins'))) pproPlugins = path.join(pproRoot, 'Plug-ins');
  }

  return {
    pproRoot: pproRoot.replace(/\\/g, '/'),
    pproPlugins: pproPlugins.replace(/\\/g, '/'),
    pproPresets: (pproRoot && fs.existsSync(path.join(pproRoot, 'LocalizedPresets')) ? path.join(pproRoot, 'LocalizedPresets') : (pproRoot && fs.existsSync(path.join(pproRoot, 'Presets')) ? path.join(pproRoot, 'Presets') : '')).replace(/\\/g, '/'),
    pproSettings: (pproRoot && fs.existsSync(path.join(pproRoot, 'Settings')) ? path.join(pproRoot, 'Settings') : '').replace(/\\/g, '/'),
    pproEssentialGraphics: (pproRoot && fs.existsSync(path.join(pproRoot, 'Essential Graphics')) ? path.join(pproRoot, 'Essential Graphics') : '').replace(/\\/g, '/'),
    aeRoot: (aeApp || '').replace(/[\\\/]+$/, '').replace(/\\/g, '/'),
    aePlugins: (aePlug || '').replace(/[\\\/]+$/, '').replace(/\\/g, '/'),
    aePresets: (aeFfx || '').replace(/[\\\/]+$/, '').replace(/\\/g, '/'),
    mediacore: (mcReg || '').replace(/[\\\/]+$/, '').replace(/\\/g, '/')
  };
}

function scanMediaCore(mcDir) {
  const groups = [];
  if (!mcDir || !fs.existsSync(mcDir)) return groups;

  const vendorDefs = [
    { id: 'sapphire', name: 'Boris FX Sapphire', vendor: 'Boris FX', dir: 'BorisFX/Sapphire Plug-ins', status: 'Detected on Disk', compat: 'PPRO+AEFT', gpu: 'Optional / OpenCL-CUDA' },
    { id: 'continuum', name: 'Boris FX Continuum', vendor: 'Boris FX', dir: 'Continuum Plug-ins', status: 'Detected on Disk', compat: 'PPRO+AEFT', gpu: 'Mixed CPU/GPU' },
    { id: 'mochpro', name: 'Boris FX Mocha Pro', vendor: 'Boris FX', dir: 'BorisFX/MochaPro2023', status: 'Manual Application Required', compat: 'PPRO+AEFT', gpu: 'Custom UI / Planar Tracker' },
    { id: 'filmimpact', name: 'Film Impact', vendor: 'Film Impact', dir: 'Film Impact', status: 'Detected on Disk', compat: 'PPRO', gpu: 'GPU Accelerated Transitions' },
    { id: 'magicbullet', name: 'Red Giant Magic Bullet', vendor: 'Maxon / Red Giant', dirs: ['Magic Bullet Colorista', 'Magic Bullet Cosmo', 'Magic Bullet Denoiser', 'Magic Bullet Mojo', 'Magic Bullet Renoiser', 'MBFilm', 'MBLooks'], status: 'Detected on Disk', compat: 'PPRO+AEFT', gpu: 'GPU / Custom UI (Looks)' },
    { id: 'revision', name: 'RE:Vision Effects', vendor: 'RE:Vision Effects', dirs: ['DEFlicker2AE', 'DENoise3AE', 'FieldsKit4AE', 'PVFeather1AE', 'REFill3AE', 'REFlex5AE', 'REGrade1AE', 'RELens2AE', 'REMap4AE', 'REMatch2AE', 'REZup2AE', 'RSMB6AE', 'ShadeShape5AE', 'SmoothKit4AE', 'Twixtor8AE', 'VideoGogh4AE'], status: 'Detected on Disk', compat: 'AEFT+PPRO', gpu: 'CPU/GPU' }
  ];

  const claimedDirs = new Set();
  for (let i = 0; i < vendorDefs.length; i++) {
    const def = vendorDefs[i];
    const dirs = def.dirs || [def.dir];
    const files = [];
    for (let d = 0; d < dirs.length; d++) {
      const top = dirs[d].split('/')[0];
      claimedDirs.add(top.toLowerCase());
      walkFiles(path.join(mcDir, dirs[d]), /\.(aex|prm|ofx|blaceplugin)$/i, 600, files);
    }
    if (files.length) {
      const names = [];
      const seen = new Set();
      for (let f = 0; f < files.length; f++) {
        const nm = cleanDisplay(path.basename(files[f]));
        if (!seen.has(nm.toLowerCase())) { seen.add(nm.toLowerCase()); names.push(nm); }
      }
      names.sort();
      groups.push({
        id: def.id,
        name: def.name,
        vendor: def.vendor,
        version: '',
        binaryCount: files.length,
        items: names.slice(0, 500),
        totalUnique: names.length,
        status: def.status,
        hosts: def.compat,
        gpu: def.gpu,
        location: mcDir
      });
    }
  }

  // Standalone MediaCore root & un-grouped folders (DeepGlow2, Shadow Studio 3, DisplacerPro, DepthScanner2, RGSGrowBounds, etc.)
  const rootEntries = fs.readdirSync(mcDir, { withFileTypes: true });
  for (let i = 0; i < rootEntries.length; i++) {
    const ent = rootEntries[i];
    if (ent.isDirectory()) {
      if (claimedDirs.has(ent.name.toLowerCase()) || /^textmotion/i.test(ent.name)) continue;
      const subFiles = [];
      walkFiles(path.join(mcDir, ent.name), /\.(aex|prm|ofx|blaceplugin)$/i, 100, subFiles);
      const dispName = ent.name
        .replace(/^DeepGlow2$/i, 'Deep Glow 2')
        .replace(/^DepthScanner2$/i, 'Depth Scanner 2')
        .replace(/^DisplacerPro$/i, 'Displacer Pro');
      const gid = dispName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (subFiles.length) {
        groups.push({
          id: gid,
          name: dispName,
          vendor: 'Third-Party',
          binaryCount: subFiles.length,
          items: subFiles.map(function (p) { return cleanDisplay(path.basename(p)); }),
          totalUnique: subFiles.length,
          status: 'Verification Required',
          hosts: 'PPRO+AEFT',
          gpu: 'GPU / CPU',
          location: path.join(mcDir, ent.name).replace(/\\/g, '/')
        });
      }
    } else if (/\.(aex|prm|ofx|blaceplugin)$/i.test(ent.name)) {
      const disp = cleanDisplay(ent.name)
        .replace(/^DeepGlow2$/i, 'Deep Glow 2')
        .replace(/^DepthScanner2$/i, 'Depth Scanner 2')
        .replace(/^DisplacerPro$/i, 'Displacer Pro')
        .replace(/^RGSGrowBounds$/i, 'RGS Grow Bounds');
      const gid = disp.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const existing = groups.find(function (g) { return g.id === gid; });
      if (existing) {
        existing.binaryCount += 1;
        if (existing.items.indexOf(disp) === -1) {
          existing.items.push(disp);
          existing.totalUnique = existing.items.length;
        }
      } else {
        groups.push({
          id: gid,
          name: disp,
          vendor: /rgs/i.test(disp) ? 'Maxon / Red Giant' : 'MediaCore Plugin',
          binaryCount: 1,
          items: [disp],
          totalUnique: 1,
          status: 'Verification Required',
          hosts: 'PPRO+AEFT',
          gpu: /deep|shadow|displacer|depth/i.test(disp) ? 'GPU / CPU' : 'Unknown',
          location: path.join(mcDir, ent.name).replace(/\\/g, '/')
        });
      }
    }
  }

  return groups;
}

function scanAEThirdParty(aePlugDir, groups) {
  if (!aePlugDir || !fs.existsSync(aePlugDir)) return;
  const trapFiles = [];
  walkFiles(path.join(aePlugDir, 'Trapcode'), /\.aex$/i, 50, trapFiles);
  if (trapFiles.length) {
    groups.push({
      id: 'trapcode',
      name: 'Red Giant Trapcode',
      vendor: 'Maxon / Red Giant',
      binaryCount: trapFiles.length,
      items: trapFiles.map(function (p) { return cleanDisplay(path.basename(p)); }).sort(),
      totalUnique: trapFiles.length,
      status: 'Detected on Disk',
      hosts: 'AEFT',
      gpu: 'GPU Accelerated',
      location: path.join(aePlugDir, 'Trapcode').replace(/\\/g, '/')
    });
  }

  const vcFiles = [];
  walkFiles(path.join(aePlugDir, 'VideoCopilot'), /\.aex$/i, 50, vcFiles);
  if (vcFiles.length) {
    groups.push({
      id: 'videocopilot',
      name: 'Video Copilot',
      vendor: 'Video Copilot',
      binaryCount: vcFiles.length,
      items: vcFiles.map(function (p) { return cleanDisplay(path.basename(p)); }),
      totalUnique: vcFiles.length,
      status: 'Manual Application Required',
      hosts: 'AEFT',
      gpu: 'Tooling (FX Console)',
      location: path.join(aePlugDir, 'VideoCopilot').replace(/\\/g, '/')
    });
  }

  // Standalone root AE plugins (Crate's Godrays, Crate's Light Wrap, Digit Fiddler, Glitchify, Lockdown, Tracery)
  const rootFiles = fs.readdirSync(aePlugDir, { withFileTypes: true });
  for (let i = 0; i < rootFiles.length; i++) {
    const ent = rootFiles[i];
    if (!ent.isDirectory() && /\.aex$/i.test(ent.name)) {
      const disp = cleanDisplay(ent.name);
      groups.push({
        id: disp.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name: disp,
        vendor: /crate/i.test(disp) ? 'ProductionCrate' : 'AE Third-Party',
        binaryCount: 1,
        items: [disp],
        totalUnique: 1,
        status: 'Verification Required',
        hosts: 'AEFT',
        gpu: 'Unknown',
        location: path.join(aePlugDir, ent.name).replace(/\\/g, '/')
      });
    }
  }
}

function scanCEPAndScripts(aePlugDir) {
  const extensions = [];
  const seen = new Set();
  const roots = [
    { scope: 'User', dir: path.join(process.env.APPDATA || '', 'Adobe', 'CEP', 'extensions') },
    { scope: 'System64', dir: path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Common Files', 'Adobe', 'CEP', 'extensions') },
    { scope: 'System32', dir: path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Common Files', 'Adobe', 'CEP', 'extensions') }
  ];

  for (let r = 0; r < roots.length; r++) {
    const rt = roots[r];
    if (!rt.dir || !fs.existsSync(rt.dir)) continue;
    let dirs = [];
    try { dirs = fs.readdirSync(rt.dir, { withFileTypes: true }); } catch (e) { continue; }
    for (let i = 0; i < dirs.length; i++) {
      if (!dirs[i].isDirectory()) continue;
      const mf = path.join(rt.dir, dirs[i].name, 'CSXS', 'manifest.xml');
      let id = dirs[i].name, name = dirs[i].name, ver = '', hosts = '';
      if (fs.existsSync(mf)) {
        try {
          const xml = fs.readFileSync(mf, 'utf8');
          const mId = xml.match(/ExtensionBundleId="([^"]+)"/);
          const mNm = xml.match(/ExtensionBundleName="([^"]+)"/);
          const mVr = xml.match(/ExtensionBundleVersion="([^"]+)"/);
          if (mId) id = mId[1];
          if (mNm) name = mNm[1];
          if (mVr) ver = mVr[1];
          const hMatches = xml.match(/Host Name="([A-Z]+)"/g) || [];
          hosts = hMatches.map(function (s) { return s.replace(/Host Name="|"/g, ''); }).join('+');
        } catch (e2) {}
      }
      if (/ccx\.|DesignLibraries/i.test(id)) continue;
      const key = (id + '@' + name).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      extensions.push({ id: id, name: name, version: ver, hosts: hosts || 'CEP', scope: rt.scope, kind: 'CEP Extension' });
    }
  }

  // AE Scripts & ScriptUI Panels
  const aeRoot = aePlugDir ? path.resolve(aePlugDir, '..') : '';
  const scriptsDir = aeRoot ? path.join(aeRoot, 'Scripts') : '';
  if (scriptsDir && fs.existsSync(scriptsDir)) {
    const sFiles = [];
    walkFiles(scriptsDir, /\.(jsx|jsxbin)$/i, 80, sFiles);
    for (let i = 0; i < sFiles.length; i++) {
      const rel = sFiles[i].substring(scriptsDir.length + 1).replace(/\\/g, '/');
      if (/^\((instructional|support)\)|^Startup\//i.test(rel)) continue;
      extensions.push({
        id: 'script-' + i,
        name: cleanDisplay(path.basename(sFiles[i])),
        version: '',
        hosts: 'AEFT',
        scope: /ScriptUI Panels/i.test(rel) ? 'ScriptUI Panel' : 'AE Script',
        kind: /ScriptUI Panels/i.test(rel) ? 'ScriptUI Panel' : 'AE Script'
      });
    }
  }

  extensions.sort(function (a, b) { return a.name.localeCompare(b.name); });
  return extensions;
}

function scanNativeEffects(dir, hostLabel, skipFolders) {
  const list = [];
  if (!dir || !fs.existsSync(dir)) return list;
  const files = [];
  walkFiles(dir, /\.(aex|prm)$/i, 900, files);
  const seen = new Set();
  for (let i = 0; i < files.length; i++) {
    const rel = files[i].substring(dir.length + 1).replace(/\\/g, '/');
    if (skipFolders && skipFolders.test(rel)) continue;
    const base = path.basename(files[i]);
    const name = cleanDisplay(base);
    if (!name || /^(FastCore|HalideBottlenecks|MMXCore|MultiProcessor Support|Importer|Exporter|Player|Transmit|Recorder|Device|Compile)/i.test(base)) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const cat = classifyNativeEffect(rel, base);
    const isVerified = (hostLabel === 'PPRO' && /^(Motion|Opacity)$/i.test(name));
    list.push({
      name: name,
      category: cat,
      file: base,
      textCompat: textCompatScore(name, cat),
      status: isVerified ? 'Host Verified' : 'Detected on Disk'
    });
  }
  list.sort(function (a, b) { return a.name.localeCompare(b.name); });
  return list;
}

function scanPresetsTree(aePresetsDir, pproSettingsDir, pproPresetsDir) {
  const aeGroups = [];
  let aeTotal = 0;
  if (aePresetsDir && fs.existsSync(aePresetsDir)) {
    const dirs = fs.readdirSync(aePresetsDir, { withFileTypes: true });
    for (let i = 0; i < dirs.length; i++) {
      if (!dirs[i].isDirectory()) continue;
      const ffx = [];
      walkFiles(path.join(aePresetsDir, dirs[i].name), /\.ffx$/i, 500, ffx);
      aeTotal += ffx.length;
      aeGroups.push({
        folder: dirs[i].name,
        count: ffx.length,
        items: ffx.map(function (p) {
          return {
            name: cleanDisplay(path.basename(p)),
            rel: p.substring(aePresetsDir.length + 1).replace(/\\/g, '/')
          };
        }).sort(function (a, b) { return a.name.localeCompare(b.name); })
      });
    }
  }

  const pproFiles = [];
  const pproUserDir = path.join(process.env.USERPROFILE || '', 'Documents', 'Adobe', 'Premiere Pro');
  const prFiles = [];
  walkFiles(pproSettingsDir, /\.prfpset$/i, 100, prFiles);
  walkFiles(pproPresetsDir, /\.prfpset$/i, 100, prFiles);
  walkFiles(pproUserDir, /\.prfpset$/i, 100, prFiles);
  for (let i = 0; i < prFiles.length; i++) {
    const raw = prFiles[i].replace(/\\/g, '/');
    const locMatch = raw.match(/LocalizedPresets\/([^/]+)\//i);
    const label = cleanDisplay(path.basename(prFiles[i])) + (locMatch ? ' (' + locMatch[1] + ')' : '');
    pproFiles.push({ name: label, path: raw, locale: locMatch ? locMatch[1] : 'User/Shared' });
  }

  const mogrtDir = path.join(process.env.APPDATA || '', 'Adobe', 'Common', 'Motion Graphics Templates');
  const mogrtGroups = [];
  let mogrtTotal = 0;
  if (fs.existsSync(mogrtDir)) {
    const mDirs = fs.readdirSync(mogrtDir, { withFileTypes: true });
    const rootMogrts = [];
    for (let i = 0; i < mDirs.length; i++) {
      if (mDirs[i].isDirectory()) {
        const mFiles = [];
        walkFiles(path.join(mogrtDir, mDirs[i].name), /\.mogrt$/i, 500, mFiles);
        if (!mFiles.length) continue;
        mogrtTotal += mFiles.length;
        mogrtGroups.push({
          folder: mDirs[i].name,
          count: mFiles.length,
          items: mFiles.map(function (p) {
            return { name: cleanDisplay(path.basename(p)), file: p.replace(/\\/g, '/') };
          }).sort(function (a, b) { return a.name.localeCompare(b.name); })
        });
      } else if (/\.mogrt$/i.test(mDirs[i].name)) {
        rootMogrts.push(path.join(mogrtDir, mDirs[i].name));
      }
    }
    if (rootMogrts.length) {
      mogrtTotal += rootMogrts.length;
      mogrtGroups.unshift({
        folder: 'Common Root MOGRTs',
        count: rootMogrts.length,
        items: rootMogrts.map(function (p) {
          return { name: cleanDisplay(path.basename(p)), file: p.replace(/\\/g, '/') };
        }).sort(function (a, b) { return a.name.localeCompare(b.name); })
      });
    }
  }

  return {
    aeTotal: aeTotal,
    aeGroups: aeGroups,
    pproTotal: pproFiles.length,
    pproFiles: pproFiles,
    mogrtTotal: mogrtTotal,
    mogrtGroups: mogrtGroups
  };
}

function readInstalledVersions() {
  const suites = {};
  try {
    const out = execFileSync('reg.exe', [
      'query',
      'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
      '/s'
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const blocks = out.split(/\r?\n\r?\n/);
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const dnMatch = b.match(/DisplayName\s+REG_SZ\s+(.+)/);
      if (!dnMatch) continue;
      const dn = dnMatch[1].trim();
      const dvMatch = b.match(/DisplayVersion\s+REG_SZ\s+(.+)/);
      const ilMatch = b.match(/InstallLocation\s+REG_SZ\s+(.+)/);
      const ver = dvMatch ? dvMatch[1].trim() : '';
      const loc = ilMatch ? ilMatch[1].trim().replace(/\\/g, '/') : '';
      if (/Boris FX Sapphire/i.test(dn)) suites.sapphire = { displayName: dn, version: ver, installLocation: loc };
      else if (/Boris FX Continuum/i.test(dn)) suites.continuum = { displayName: dn, version: ver, installLocation: loc };
      else if (/Boris FX Mocha/i.test(dn)) suites.mochpro = { displayName: dn, version: ver, installLocation: loc };
      else if (/RE:VisionFX|RE:Vision Effects/i.test(dn)) suites.revision = { displayName: dn, version: ver, installLocation: loc };
    }
  } catch (e) {}
  return suites;
}

function main() {
  const t0 = Date.now();
  const paths = detectAdobePaths();
  const installedSuites = readInstalledVersions();
  const thirdParty = scanMediaCore(paths.mediacore);
  scanAEThirdParty(paths.aePlugins, thirdParty);

  for (let i = 0; i < thirdParty.length; i++) {
    const g = thirdParty[i];
    if (installedSuites[g.id]) {
      g.version = installedSuites[g.id].version || '';
      if (installedSuites[g.id].displayName) g.suiteDisplayName = installedSuites[g.id].displayName;
      if (installedSuites[g.id].installLocation) g.installLocation = installedSuites[g.id].installLocation;
    }
  }

  // Check Red Giant Universe runtime-only presence explicitly
  const uniDll = 'C:\\Program Files\\Red Giant\\Universe\\Runtimes\\5.1\\Universe_5_1.dll';
  if (fs.existsSync(uniDll)) {
    thirdParty.push({
      id: 'rg-universe-runtime',
      name: 'Red Giant Universe',
      vendor: 'Maxon / Red Giant',
      version: '5.1 (Runtime DLL only)',
      binaryCount: 0,
      items: ['Universe 5.1 Runtime Only (no .aex/.prm effect binaries in MediaCore)'],
      totalUnique: 0,
      status: 'Unsupported',
      hosts: 'Runtime Only',
      gpu: 'Runtime DLL present; effect plugins not installed',
      location: 'C:/Program Files/Red Giant/Universe'
    });
  }

  const pproNative = scanNativeEffects(paths.pproPlugins, 'PPRO', /^Testing\//i);
  const aeNative = scanNativeEffects(path.join(paths.aePlugins, 'Effects'), 'AEFT', null);
  const extensions = scanCEPAndScripts(paths.aePlugins);
  const presets = scanPresetsTree(paths.aePresets, paths.pproSettings, paths.pproPresets);

  const inventory = {
    scannedAt: new Date().toISOString(),
    paths: paths,
    installedSuites: installedSuites,
    native: {
      PPRO: pproNative,
      AEFT: aeNative
    },
    thirdParty: thirdParty,
    extensions: extensions,
    presets: presets
  };

  const out = '// Generated by scripts/scan-inventory.js — real Phase 4 local disk discovery.\n' +
    'window.TM_INVENTORY = ' + JSON.stringify(inventory) + ';\n';

  fs.writeFileSync(OUT_FILE, out, 'utf8');
  console.log('Inventory generated in ' + (Date.now() - t0) + 'ms:',
    'PPRO_native=' + pproNative.length,
    'AEFT_native=' + aeNative.length,
    '3rdPartyGroups=' + thirdParty.length,
    'CEP_Scripts=' + extensions.length,
    'AE_ffx=' + presets.aeTotal,
    'PPRO_prfpset=' + presets.pproTotal,
    'Common_mogrt=' + presets.mogrtTotal);
}

main();
