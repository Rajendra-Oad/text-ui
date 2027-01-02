'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');

var src = fs.readFileSync(path.join(__dirname, '..', 'extension', 'js', 'core', 'evaluator.js'), 'utf8');
var start = src.indexOf('    // Exact screen-space');
var end = src.indexOf('    // Rotation mirroring', start);
assert(start !== -1 && end > start, 'Direction rotation block not found in evaluator.js');

var run = new Function(
  'out', 'dir', 'authoredDir', 'isOutWindow', 'sampleTrackLinear',
  'var isLoopWindow=false, axisOverride=null, hasExplicitDir=true;' +
  'var DIR_VEC={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};' +
  src.slice(start, end) + 'return out;'
);

function sampleLin(arr, t, fb) {
  if (!arr || !arr.length) return fb;
  if (t <= arr[0].t) return arr[0].v;
  for (var i = 1; i < arr.length; i++) {
    if (t <= arr[i].t) {
      var a = arr[i - 1], b = arr[i];
      if (b.t === a.t) return b.v;
      return a.v + (b.v - a.v) * ((t - a.t) / (b.t - a.t));
    }
  }
  return arr[arr.length - 1].v;
}

var V = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
var n = 0;
Object.keys(V).forEach(function (from) {
  Object.keys(V).forEach(function (to) {
    [false, true].forEach(function (isOut) {
      var rest = 0, far = 60 * (isOut ? 1 : -1);
      var mk = function (i) {
        return isOut
          ? [{ t: 0, v: rest }, { t: 1, v: V[from][i] * far }]
          : [{ t: 0, v: V[from][i] * far }, { t: 1, v: rest }];
      };
      [from, null].forEach(function (authored) {
        var o = run({ posX: mk(0), posY: mk(1) }, to, authored, isOut, sampleLin);
        var k = isOut ? 1 : 0;
        assert.deepStrictEqual(
          [o.posX[k].v || 0, o.posY[k].v || 0],
          [V[to][0] * far || 0, V[to][1] * far || 0],
          from + '->' + to + ' out=' + isOut + ' authored=' + authored
        );
        n++;
      });
    });
  });
});

// Verify true 2D rotation preserves non-collinear paired diagonal X/Y track magnitude
var diagIn = {
  posX: [{ t: 0, v: -30 }, { t: 1, v: 0 }],
  posY: [{ t: 0, v: 40 }, { t: 1, v: 0 }]
};
var rotDiag = run(diagIn, 'down', 'up', false, sampleLin);
var lenBefore = Math.sqrt(30 * 30 + 40 * 40);
var lenAfter = Math.sqrt(rotDiag.posX[0].v * rotDiag.posX[0].v + rotDiag.posY[0].v * rotDiag.posY[0].v);
assert(Math.abs(lenAfter - lenBefore) < 0.01, '2D rotation must preserve vector length (50px)');
assert.strictEqual(rotDiag.posX[0].v, 30, '180deg rotation must flip X');
assert.strictEqual(rotDiag.posY[0].v, -40, '180deg rotation must flip Y');

console.log('PASS: Phase 23 direction vectors (' + n + ' matrix checks) + paired 2D diagonal rotation');
