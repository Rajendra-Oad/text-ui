'use strict';

var fs = require('fs');
var path = require('path');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');
global.window = global;

require(path.join(extDir, 'js', 'presets.js'));
require(path.join(extDir, 'js', 'presets.user.js'));
global.TM_INVENTORY = require(path.join(rootDir, 'tests', 'fixtures', 'mock-inventory.js'));
require(path.join(extDir, 'js', 'core', 'easing.js'));
require(path.join(extDir, 'js', 'core', 'preset-schema.js'));
require(path.join(extDir, 'js', 'core', 'effect-registry.js'));
require(path.join(extDir, 'js', 'core', 'text-segmentation.js'));
require(path.join(extDir, 'js', 'core', 'caption-timing.js'));
var pluginDiscovery = require(path.join(extDir, 'js', 'core', 'plugin-discovery.js'));
var pluginAdapters = require(path.join(extDir, 'js', 'core', 'plugin-adapters.js'));
require(path.join(extDir, 'js', 'core', 'phase5-library.js'));
var evaluator = require(path.join(extDir, 'js', 'core', 'evaluator.js'));
var registry = require(path.join(extDir, 'js', 'core', 'animation-registry.js'));
var capabilities = require(path.join(extDir, 'js', 'core', 'capabilities.js'));

pluginDiscovery.loadDiskInventory(global.TM_INVENTORY);
registry.init();

var all = registry.getAll();
var rows = [];
var summaryCounts = {
  totalPresets: all.length,
  premiereHostTestingRequired: 0,
  premierePartiallySupported: 0,
  premierePreviewOnlyMogrtRequired: 0,
  premiereUnsupported: 0,
  aeHostTestingRequired: 0,
  aePartiallySupported: 0,
  aeUnsupported: 0,
  pluginEnhancedPresets: 0,
  verifiedNativeInLiveHost: 0 // Strictly 0 until actual Adobe host execution runs!
};

for (var i = 0; i < all.length; i++) {
  var p = all[i];
  var scopes = p.scopes || ['full'];
  var phases = p.phases || ['in'];
  var pproFull = capabilities.validatePresetForHost(p, 'full', 'PPRO', { pproStrategy: 'whole-graphic', allowFallback: true });
  var pproChar = capabilities.validatePresetForHost(p, 'character', 'PPRO', { pproStrategy: 'whole-graphic', allowFallback: true });
  var pproWord = capabilities.validatePresetForHost(p, 'word', 'PPRO', { pproStrategy: 'whole-graphic', allowFallback: true });
  var pproLine = capabilities.validatePresetForHost(p, 'line', 'PPRO', { pproStrategy: 'whole-graphic', allowFallback: true });
  var aeFull = capabilities.validatePresetForHost(p, 'full', 'AEFT', { allowFallback: true });
  var aeChar = capabilities.validatePresetForHost(p, 'character', 'AEFT', { allowFallback: true });
  var aeWord = capabilities.validatePresetForHost(p, 'word', 'AEFT', { allowFallback: true });
  var aeLine = capabilities.validatePresetForHost(p, 'line', 'AEFT', { allowFallback: true });

  var pproStatus = 'Host Testing Required';
  if (!pproFull.executable) {
    if (p.hosts && p.hosts.indexOf('PPRO') === -1) {
      pproStatus = 'Unsupported';
      summaryCounts.premiereUnsupported++;
    } else {
      pproStatus = 'Preview Only';
      summaryCounts.premierePreviewOnlyMogrtRequired++;
    }
  } else if (
    pproFull.statusKind === 'warn' ||
    (p.nativeFallback && p.nativeFallback.quality === 'Partial Approximation') ||
    p.id === 'tracking-fade' || p.id === 'blue-to-white-blur-reveal' || p.id === 'chatgpt-color-flow' ||
    p.id === 'glitch-hit' || p.id === 'rgb-glitch' || p.id === 'light-sweep' || p.id === 'power-up'
  ) {
    pproStatus = 'Partially Supported';
    summaryCounts.premierePartiallySupported++;
  } else {
    pproStatus = 'Host Testing Required';
    summaryCounts.premiereHostTestingRequired++;
  }

  var aeStatus = 'Host Testing Required';
  if (!aeFull.executable && !aeChar.executable && !aeWord.executable) {
    aeStatus = 'Unsupported';
    summaryCounts.aeUnsupported++;
  } else if (p.nativeFallback && p.nativeFallback.quality === 'Partial Approximation') {
    aeStatus = 'Partially Supported';
    summaryCounts.aePartiallySupported++;
  } else {
    summaryCounts.aeHostTestingRequired++;
  }

  var pluginNames = p.optionalPlugins || [];
  var diskPlugins = [];
  for (var pi = 0; pi < pluginNames.length; pi++) {
    var rec = pluginDiscovery.getRecord(pluginNames[pi]);
    diskPlugins.push({
      id: pluginNames[pi],
      diskDetected: !!(rec && rec.diskDetected),
      runtimeVerified: false
    });
  }
  if (pluginNames.length) summaryCounts.pluginEnhancedPresets++;

  var limitations = [];
  if (pproFull.warnings && pproFull.warnings.length) limitations = limitations.concat(pproFull.warnings);
  if (!pproFull.executable && pproFull.reason) limitations.push(pproFull.reason);
  if (p.nativeFallback && p.nativeFallback.limitations) limitations.push(p.nativeFallback.limitations);
  if (p.id === 'flip-up' || p.id === 'flashcard-flip' || p.id === 'cube-turn') {
    limitations.push('Uses Basic 3D simulated perspective tilt/swivel rather than true 3D extruded geometry.');
  }

  rows.push({
    id: p.id,
    name: p.name,
    category: p.category,
    premiereNativeSupport: pproStatus,
    afterEffectsNativeSupport: aeStatus,
    characterSupport: {
      declared: scopes.indexOf('character') !== -1,
      PPRO: (p.proceduralMode ? 'MOGRT Required' : (pproChar.executionIndicator || 'Unsupported')),
      AEFT: aeChar.executable ? aeChar.executionIndicator : 'Unsupported'
    },
    wordSupport: {
      declared: scopes.indexOf('word') !== -1,
      PPRO: (p.proceduralMode ? 'MOGRT Required' : (pproWord.executionIndicator || 'Unsupported')),
      AEFT: aeWord.executable ? aeWord.executionIndicator : 'Unsupported'
    },
    lineSupport: {
      declared: scopes.indexOf('line') !== -1,
      PPRO: (p.proceduralMode ? 'MOGRT Required' : (pproLine.executionIndicator || 'Unsupported')),
      AEFT: aeLine.executable ? aeLine.executionIndicator : 'Unsupported'
    },
    mogrtSupport: p.hosts && p.hosts.indexOf('PPRO') !== -1 ? 'AE-Authored MOGRT Route Available (Export Check Pending)' : 'N/A',
    pluginSupport: diskPlugins,
    nativeFallback: p.nativeFallback ? p.nativeFallback.label : 'Native Keyframes',
    fallbackQuality: p.nativeFallback ? p.nativeFallback.quality : 'Equivalent',
    previewAccuracy: (p.previewConfig && p.previewConfig.fidelity) || 'exact',
    entranceBehavior: phases.indexOf('in') !== -1 ? (p.defaultDuration + 's ' + p.defaultEasing) : 'Not applicable (loop/exit preset)',
    exitBehavior: phases.indexOf('out') !== -1 || phases.indexOf('in-out') !== -1 ? ((p.keyframes && p.keyframes.out && Object.keys(p.keyframes.out).length) ? 'Explicit exit track' : 'Mirrored out reversal') : 'N/A',
    loopBehavior: phases.indexOf('loop') !== -1 ? ('Periodic loop (' + p.defaultDuration + 's cycle)') : 'Single-shot',
    actualApplicationResult: 'Node VM Tested — Live Adobe Host Execution Pending (Section 7.20)',
    performanceCost: p.performanceCost || 'lightweight',
    knownLimitations: limitations
  });
}

var outDir = path.join(rootDir, 'artifacts', 'phase7');
fs.mkdirSync(outDir, { recursive: true });
var outFile = path.join(outDir, 'animation-verification-matrix.json');
var doc = {
  generatedAt: new Date().toISOString(),
  buildVersion: capabilities.get && global.TM ? global.TM.BUILD_VERSION : '1.0.0-rc.1',
  liveHostVerified: false,
  note: 'All counts reflect workspace/VM verification only. No live Adobe Premiere Pro 23.6.0 or After Effects 23.x host has been run inside this environment; Section 7.20 manual checkpoint required before promoting entries to Verified Native.',
  summary: summaryCounts,
  presets: rows
};

fs.writeFileSync(outFile, JSON.stringify(doc, null, 2), 'utf8');
console.log('Phase 7 matrix complete -> ' + outFile);
console.log('Summary:', JSON.stringify(summaryCounts));
