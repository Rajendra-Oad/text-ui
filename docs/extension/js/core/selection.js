(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  var state = {
    connected: false,
    hostVersion: '',
    sequenceOrComp: '',
    hasSelection: false,
    clipName: '',
    clipType: '',
    hasVectorMotion: false,
    graphicsCount: 0,
    selectedCount: 0,
    targets: [],
    fps: 30,
    clipDurationSec: 0,
    sourceText: '',
    textAnchorNorm: [0.5, 0.5],
    textBounds: null,
    frame: null,
    compatStatus: 'Idle',
    compatKind: 'neutral', // ok | warn | err | neutral
    rawSelection: null,
    inspectedClip: null
  };

  var listeners = [];

  function notify() {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](state); } catch (e) {}
    }
  }

  TM.selection = {
    getState: function () { return state; },
    onChange: function (fn) {
      if (typeof fn === 'function' && listeners.indexOf(fn) === -1) listeners.push(fn);
    },
    clearListeners: function () { listeners = []; },
    getListenerCount: function () { return listeners.length; },
    updateFromHost: function (runtime, selRes) {
      state.connected = !!(runtime && runtime.ok && runtime.bridge !== false && runtime.version);
      state.hostVersion = (runtime && runtime.version) ? String(runtime.version) : '';
      var hostId = TM.host.getHostId();

      if (hostId === 'AEFT') {
        var compName = (runtime && runtime.activeCompName) ? runtime.activeCompName : '';
        var selCnt = (selRes && selRes.ok) ? Number(selRes.selectedCount || 0) : 0;
        state.sequenceOrComp = compName;
        state.selectedCount = selCnt;
        state.hasSelection = !!(runtime && runtime.ok && compName);
        state.fps = (selRes && selRes.fps) || (runtime && runtime.fps) || 30;
        state.clipDurationSec = (selRes && selRes.firstLayerDur) || (selRes && selRes.duration) || 0;
        state.sourceText = (selRes && selRes.sourceText) ? String(selRes.sourceText) : '';
        state.textAnchorNorm = (selRes && selRes.textAnchorNorm) ? selRes.textAnchorNorm : [0.5, 0.5];
        state.textBounds = (selRes && selRes.textBounds) ? selRes.textBounds : null;
        state.frame = (selRes && selRes.width && selRes.height) ? [selRes.width, selRes.height] : ((runtime && runtime.frame) || null);
        if (!state.connected) {
          state.clipName = 'After Effects bridge offline';
          state.compatStatus = 'Offline';
          state.compatKind = 'err';
        } else if (!compName) {
          state.clipName = 'No active comp';
          state.compatStatus = 'Open a Composition';
          state.compatKind = 'warn';
        } else if (selCnt > 0) {
          var lyrNames = (selRes && selRes.selectedLayers && selRes.selectedLayers[0]) || 'Layer';
          state.clipName = lyrNames + (selCnt > 1 ? ' (+' + (selCnt - 1) + ')' : '');
          state.compatStatus = selRes.isTextLayer ? 'AE Text Layer Ready' : 'AE Layer Transform Ready';
          state.compatKind = 'ok';
        } else {
          state.clipName = compName + ' (No layer selected)';
          state.compatStatus = 'Select Layer or Build New';
          state.compatKind = 'warn';
        }
        state.graphicsCount = selCnt;
        if (selRes && selRes.layers && selRes.layers.length) {
          state.targets = selRes.layers.slice();
        } else if (selRes && selRes.selectedLayers && selRes.selectedLayers.length) {
          state.targets = selRes.selectedLayers.map(function (ln, idx) {
            return {
              name: ln,
              durationSec: idx === 0 ? state.clipDurationSec : (selRes.duration || state.clipDurationSec),
              sourceText: idx === 0 ? state.sourceText : '',
              textAnchorNorm: idx === 0 ? state.textAnchorNorm : [0.5, 0.5],
              textBounds: idx === 0 ? state.textBounds : null
            };
          });
        } else {
          state.targets = [];
        }
      } else if (hostId === 'PPRO') {
        state.sequenceOrComp = (runtime && runtime.sequence) ? runtime.sequence : '';
        state.rawSelection = selRes || null;
        var count = (selRes && selRes.ok) ? Number(selRes.graphics || 0) : 0;
        state.graphicsCount = count;
        state.selectedCount = count;
        state.hasSelection = count > 0;
        state.targets = (selRes && selRes.ok && selRes.clips && selRes.clips.length) ? selRes.clips.slice() : [];
        state.frame = (selRes && selRes.frame) ? selRes.frame : ((runtime && runtime.frame) || null);
        state.fps = (selRes && selRes.fps) || (runtime && runtime.fps) || 30;
        state.clipDurationSec = (selRes && selRes.durationSec) || 0;
        state.clipType = (selRes && selRes.clipType) || '';
        state.hasVectorMotion = !!(selRes && selRes.hasVectorMotion);
        state.sourceText = (selRes && selRes.text && selRes.text.readable) ? selRes.text.text : '';
        state.textAnchorNorm = (selRes && selRes.textAnchorNorm) ? selRes.textAnchorNorm : [0.5, 0.5];
        state.textBounds = null;

        if (!state.connected) {
          state.clipName = 'Premiere bridge offline';
          state.compatStatus = 'Offline';
          state.compatKind = 'err';
        } else if (count > 0) {
          state.clipName = (selRes.clip || 'Selected Clip') + (count > 1 ? ' (+' + (count - 1) + ')' : '');
          state.compatStatus = state.hasVectorMotion ? 'Vector Motion + Opacity' : 'Motion + Opacity';
          state.compatKind = 'ok';
        } else {
          state.clipName = 'No video/text clip selected';
          state.compatStatus = 'Select Clip on Timeline';
          state.compatKind = 'warn';
        }
      } else {
        state.connected = false;
        state.hasSelection = false;
        state.selectedCount = 0;
        state.targets = [];
        state.fps = 30;
        state.clipDurationSec = 0;
        state.clipName = 'Standalone Browser Mode';
        state.compatStatus = 'Preview Only';
        state.compatKind = 'neutral';
      }

      notify();
    },
    setInspectedClip: function (inspectRes) {
      state.inspectedClip = inspectRes || null;
      notify();
    }
  };
}(window));
