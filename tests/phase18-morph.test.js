'use strict';
var assert = require('assert');
var fs = require('fs');
var path = require('path');
var vm = require('vm');

console.log('--- Running Phase 18 Letter Morph & Swap Tests ---');

var extDir = path.join(__dirname, '..', 'extension');
var hbSrc = fs.readFileSync(path.join(extDir, 'js', 'core', 'host-bridge.js'), 'utf8');
var aeSrc = fs.readFileSync(path.join(extDir, 'host', 'ae', 'index.jsx'), 'utf8');
var tabAnimSrc = fs.readFileSync(path.join(extDir, 'js', 'ui', 'tab-animations.js'), 'utf8');

// 1. Registered in host-bridge.js, zero legacy Glyphbeat/GB Morph strings in AE host
assert(hbSrc.indexOf("ae_buildMorph: '$._TMN_.ae_buildMorph'") !== -1, 'host-bridge.js must register ae_buildMorph');
assert(aeSrc.indexOf('Glyphbeat') === -1 && aeSrc.indexOf('GB Morph') === -1, 'AE host must use Tyvani branding, not Glyphbeat/GB Morph');
assert(aeSrc.indexOf('ae_buildMorph: tmAEBuildMorph') !== -1, 'AE host must export ae_buildMorph');

// 2. Build mock AE environment to exercise flip, squash, blur, scramble, weight (guarded & supported)
function runMorph(style, opts) {
  opts = opts || {};
  var createdLayers = [];
  var animProps = [];
  var exposedControls = [];
  var exportedArgs = null;
  var writtenIndex = null;
  var undoGroups = [];
  var fakeFileStore = {};

  function mkLayer(name, text) {
    var doc = { text: text, fontSize: 180, fillColor: [1, 1, 1], justification: 0, font: '' };
    var docProp = {
      value: doc,
      expression: '',
      setValue: function (v) { this.value = Object.assign({}, v); },
      canAddToMotionGraphicsTemplate: function () { return true; },
      addToMotionGraphicsTemplateAs: function (_c, nm) { exposedControls.push(nm); return true; }
    };
    var effects = [];
    var animators = [];
    var posProp = { value: [0, 0], setValue: function (v) { this.value = v; } };
    var lyr = {
      name: name,
      enabled: true,
      property: function (mn) {
        if (mn === 'ADBE Text Properties') {
          return {
            property: function (k) {
              if (k === 'ADBE Text Document') return docProp;
              if (k === 'ADBE Text Animators') {
                return {
                  addProperty: function () {
                    var propsMap = {
                      addProperty: function (pName) {
                        var pObj = { matchName: pName, value: null, setValue: function (v) { this.value = v; } };
                        animProps.push(pObj);
                        return pObj;
                      }
                    };
                    if (opts.hasVariableFontAxis) {
                      propsMap.addVariableFontAxis = function (axis) {
                        var pObj = { matchName: 'varAxis:' + axis, value: null, setValue: function (v) { this.value = v; } };
                        animProps.push(pObj);
                        return pObj;
                      };
                    }
                    var selObj = { expression: '' };
                    var a = {
                      property: function (ak) {
                        if (ak === 'ADBE Text Animator Properties') return propsMap;
                        if (ak === 'ADBE Text Selectors') {
                          return {
                            addProperty: function () {
                              return { property: function () { return selObj; }, _sel: selObj };
                            }
                          };
                        }
                        return null;
                      },
                      _sel: selObj
                    };
                    animators.push(a);
                    return a;
                  },
                  property: function (idx) { return animators[idx - 1]; }
                };
              }
              return null;
            }
          };
        }
        if (mn === 'ADBE Transform Group') return { property: function () { return posProp; } };
        if (mn === 'ADBE Effect Parade') {
          return {
            addProperty: function () {
              var valProp = {
                value: 0,
                setValue: function (v) { this.value = v; },
                canAddToMotionGraphicsTemplate: function () { return true; },
                addToMotionGraphicsTemplateAs: function (_c, nm) { exposedControls.push(nm); return true; }
              };
              var fx = { name: '', property: function () { return valProp; } };
              effects.push(fx);
              return fx;
            },
            property: function (nm) {
              for (var ei = 0; ei < effects.length; ei++) {
                if (effects[ei].name === nm) return effects[ei];
              }
              return null;
            }
          };
        }
        return null;
      },
      _docProp: docProp,
      _effects: effects,
      _animators: animators
    };
    createdLayers.push(lyr);
    return lyr;
  }

  var fakeComp = {
    name: '',
    duration: 3,
    time: 0,
    motionGraphicsTemplateName: '',
    layers: { addText: function (txt) { return mkLayer('Text', txt); } },
    openInViewer: function () {},
    exportAsMotionGraphicsTemplate: function (overwrite, outPath) {
      exportedArgs = { overwrite: overwrite, outPath: outPath };
      return true;
    }
  };
  var fakeFile = function (p) {
    this.fsName = p;
    this.name = String(p).split(/[\\/]/).pop();
    this.exists = !!fakeFileStore[p];
    this.open = function () { return true; };
    this.read = function () { return fakeFileStore[p] || ''; };
    this.write = function (s) { fakeFileStore[p] = s; writtenIndex = s; };
    this.close = function () {};
    this.remove = function () { delete fakeFileStore[p]; };
    this.rename = function (newName) {
      var dir = String(p).replace(/[^\\/]+$/, '');
      fakeFileStore[dir + newName] = fakeFileStore[p];
      delete fakeFileStore[p];
      return true;
    };
  };
  var fakeFolder = function () {
    this.exists = true;
    this.create = function () { return true; };
    this.fsName = '/mock/lib';
  };
  fakeFolder.myDocuments = { fsName: '/mock/docs' };

  var aeSb = {
    $: {},
    ParagraphJustification: { CENTER_JUSTIFY: 1 },
    File: fakeFile,
    Folder: fakeFolder,
    CompItem: function () {},
    app: {
      version: opts.hasVariableFontAxis ? '26.0' : '23.6',
      beginUndoGroup: function (n) { undoGroups.push('begin:' + n); },
      endUndoGroup: function () { undoGroups.push('end'); },
      project: {
        items: { addComp: function (nm) { fakeComp.name = nm; return fakeComp; } }
      }
    },
    Math: Math, JSON: JSON, Number: Number, String: String, Object: Object, Array: Array, Date: Date, Error: Error, isFinite: isFinite
  };
  vm.createContext(aeSb);
  vm.runInContext(aeSrc, aeSb);
  var res = JSON.parse(aeSb.$._TMN_.ae_buildMorph(JSON.stringify({
    style: style,
    wordA: 'DESIGN',
    wordB: 'MOTION',
    font: opts.font || '',
    timing: { start: 0.4, stagger: 0.06, length: 0.5 },
    exportMogrt: opts.exportMogrt !== false
  })));
  return { res: res, layers: createdLayers, animProps: animProps, exposed: exposedControls, exported: exportedArgs, index: writtenIndex, undo: undoGroups };
}

['flip', 'squash', 'blur', 'scramble'].forEach(function (st) {
  var out = runMorph(st);
  assert.strictEqual(out.res.ok, true, st + ' morph failed: ' + JSON.stringify(out.res));
  assert.strictEqual(out.res.compName, 'Tyvani Morph ' + st);
  assert.strictEqual(out.res.exported, true, st + ' must reuse MOGRT export');
  assert(out.exported && out.exported.outPath.indexOf('morph-' + st + '.mogrt') !== -1);
  assert.strictEqual(out.layers[0].enabled, false, 'Word A layer must be hidden');
  assert.strictEqual(out.layers[1].enabled, false, 'Word B layer must be hidden');
  assert(out.layers[2]._docProp.expression.indexOf('thisComp.layer("Word A")') !== -1);
  assert.deepStrictEqual(out.exposed, ['Word A', 'Word B', 'Start', 'Stagger', 'Length']);
  assert.deepStrictEqual(out.undo, ['begin:Tyvani morph', 'end']);
  assert(out.index && JSON.parse(out.index).templates[0].category === 'morph');
});

// Unknown style fails cleanly
var bad = runMorph('lava');
assert.strictEqual(bad.res.ok, false);
assert.strictEqual(bad.res.code, 'UNKNOWN_MORPH_STYLE');

// Weight style fails honestly on AE 23.x and succeeds on AE 26+ with addVariableFontAxis
var wOld = runMorph('weight', { hasVariableFontAxis: false });
assert.strictEqual(wOld.res.ok, false);
assert.strictEqual(wOld.res.code, 'AE_VERSION_UNSUPPORTED');

var wNew = runMorph('weight', { hasVariableFontAxis: true, font: 'Inter-Variable' });
assert.strictEqual(wNew.res.ok, true);
assert(wNew.animProps.some(function (p) { return p.matchName === 'varAxis:wght' && p.value === 900; }));
assert.strictEqual(wNew.layers[2]._docProp.value.font, 'Inter-Variable');

// 3. UI wires Morph category, AE Create button, and PPRO MOGRT import + Set Words reuse
assert(tabAnimSrc.indexOf('{ id: "morph", label: "Morph" }') !== -1, 'CATEGORIES must include Morph');
assert(tabAnimSrc.indexOf('id="tm-morph-style"') !== -1);
assert(tabAnimSrc.indexOf('id="tm-morph-word-a"') !== -1 && tabAnimSrc.indexOf('id="tm-morph-word-b"') !== -1);
assert(tabAnimSrc.indexOf('id="tm-btn-morph-create"') !== -1);
assert(tabAnimSrc.indexOf('"ae_buildMorph"') !== -1);
assert(tabAnimSrc.indexOf('"tmImportTemplate"') !== -1 && tabAnimSrc.indexOf('"tmSetTemplateParams"') !== -1);

console.log('PASS: ae_buildMorph registered & builds flip/squash/blur/scramble with Tyvani branding');
console.log('PASS: Weight morph honestly guards AE < 26.0 and works with addVariableFontAxis on AE 26+');
console.log('PASS: Reuses TMAE.exportCompAsMogrt, tmImportTemplate, and tmSetTemplateParams');
console.log('PASS: Morph category & builder UI wired in tab-animations.js');
console.log('ALL PHASE 18 MORPH TESTS PASSED.');
