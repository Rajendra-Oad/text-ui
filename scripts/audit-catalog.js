'use strict';

var fs = require('fs');
var path = require('path');

var rootDir = path.join(__dirname, '..');
var extDir = path.join(rootDir, 'extension');
global.window = global;

require(path.join(extDir, 'js', 'presets.js'));
require(path.join(extDir, 'js', 'presets.user.js'));
global.TM_INVENTORY = require(path.join(rootDir, 'tests', 'fixtures', 'mock-inventory.js'));
var schema = require(path.join(extDir, 'js', 'core', 'preset-schema.js'));
var easing = require(path.join(extDir, 'js', 'core', 'easing.js'));
var pluginDiscovery = require(path.join(extDir, 'js', 'core', 'plugin-discovery.js'));
var pluginAdapters = require(path.join(extDir, 'js', 'core', 'plugin-adapters.js'));
var evaluator = require(path.join(extDir, 'js', 'core', 'evaluator.js'));
require(path.join(extDir, 'js', 'core', 'phase5-library.js'));
var registry = require(path.join(extDir, 'js', 'core', 'animation-registry.js'));
var capabilities = require(path.join(extDir, 'js', 'core', 'capabilities.js'));
var validator = require(path.join(extDir, 'js', 'core', 'catalog-validator.js'));

pluginDiscovery.loadDiskInventory(global.TM_INVENTORY);
registry.init();

var report = validator.audit({
  registry: registry,
  schema: schema,
  evaluator: evaluator,
  pluginDiscovery: pluginDiscovery,
  pluginAdapters: pluginAdapters
});

var outDir = path.join(rootDir, 'artifacts', 'phase5');
fs.mkdirSync(outDir, { recursive: true });
var outFile = path.join(outDir, 'animation-catalog.json');
fs.writeFileSync(outFile, JSON.stringify(report, null, 2), 'utf8');

console.log('Catalog audit complete -> ' + outFile);
console.log('Summary:', JSON.stringify(report.summary));
if (report.summary.totalValidationErrors > 0 || report.summary.missingFromSpec60Count > 0) {
  console.error('Issues:', JSON.stringify(report.issues, null, 2));
  process.exit(1);
}
