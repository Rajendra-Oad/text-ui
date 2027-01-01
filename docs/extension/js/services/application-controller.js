(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  function askConfirm(options, message) {
    if (typeof options.confirmFn === 'function') return !!options.confirmFn(message);
    if (typeof global.confirm === 'function') return !!global.confirm(message);
    return false;
  }

  // Executes the verified application pipeline (Sections 14, 2.8, 3.10).
  function apply(preset, params, options, done) {
    options = options || {};
    params = params || {};
    var cb = typeof done === 'function' ? done : function () {};
    var hostId = TM.host.getHostId();
    var sel = TM.selection.getState();
    var scope = options.scope || params.scope || 'full';
    if (scope === 'letter') scope = 'character';
    var mode = options.mode || 'replace';
    var pproStrategy = options.pproStrategy || params.pproStrategy || (scope === 'full' ? 'whole-graphic' : (options.mogrtFile ? 'mogrt' : 'whole-graphic'));
    var backendPreference = options.backendPreference || params.backendPreference || 'auto';
    var allowFallback = options.allowFallback !== undefined ? !!options.allowFallback : (params.allowFallback !== false);

    // 1-4. Validate host, selection, effect backend, and capability
    var trace = {
      at: new Date().toISOString(),
      hostId: hostId,
      presetId: preset ? preset.id : null,
      scope: scope,
      mode: mode,
      stages: []
    };
    function recordStage(stageName, ok, detail) {
      trace.stages.push({ stage: stageName, ok: !!ok, detail: detail || '' });
    }
    function finishWithTrace(outcome) {
      outcome.pipelineTrace = trace;
      if (TM.diagnostics && typeof TM.diagnostics.recordPipelineTrace === 'function') {
        TM.diagnostics.recordPipelineTrace(trace, outcome);
      }
      cb(outcome);
    }

    recordStage('selection', hostId === 'BROWSER' ? false : !!sel.hasSelection, sel.clipName || hostId);

    var capCheck = TM.capabilities.validatePresetForHost(preset, scope, hostId, {
      pproStrategy: pproStrategy,
      mogrtFile: options.mogrtFile,
      backendPreference: backendPreference,
      allowFallback: allowFallback
    });
    recordStage('capability', !!capCheck.executable, capCheck.statusLabel || '');
    if (!capCheck.executable) {
      finishWithTrace({
        ok: false,
        previewOnly: hostId === 'BROWSER',
        executionIndicator: capCheck.executionIndicator,
        statusLabel: capCheck.statusLabel,
        message: capCheck.reason
      });
      return;
    }

    if (hostId === 'AEFT' && preset.isAEBuilder) {
      var aeBuildTyp = params.typography || options.typography || null;
      var aeBuildCase = (aeBuildTyp && aeBuildTyp.textCase) || (aeBuildTyp && aeBuildTyp.allCaps ? 'uppercase' : 'original');
      var aeBuildSpeed = isFinite(Number(params.speed)) && Number(params.speed) > 0 ? Number(params.speed) : 1;
      var aeBuildStagger = isFinite(Number(params.staggerMs))
        ? Number(params.staggerMs)
        : (isFinite(Number(params.stagger)) ? Number(params.stagger) : 30);
      var aeBuildDist = isFinite(Number(params.distance)) ? Number(params.distance) : 60;
      var aeBuildLay = params.layout || options.layout || {};
      var aeRawText = options.previewText || 'Make it pop';
      if (TM.segmentation && typeof TM.segmentation.applyTextCase === 'function' && aeBuildCase && aeBuildCase !== 'original') {
        aeRawText = TM.segmentation.applyTextCase(aeRawText, aeBuildCase);
      }
      if (TM.segmentation && typeof TM.segmentation.wrapText === 'function' && (Number(aeBuildLay.maxWordsPerLine) > 0 || aeBuildLay.autoWrap)) {
        aeRawText = TM.segmentation.wrapText(aeRawText, {
          maxWordsPerLine: aeBuildLay.maxWordsPerLine,
          autoWrap: !!aeBuildLay.autoWrap,
          aspectRatio: aeBuildLay.aspectRatio || '16:9'
        });
      }
      TM.host.callHost('ae_build', {
        builder: preset.id,
        phase: params.phase || 'in',
        text: aeRawText,
        font: (aeBuildTyp && aeBuildTyp.fontPs) || options.font || 'Arial-BoldMT',
        size: (aeBuildTyp && Number(aeBuildTyp.fontSize)) || Number(options.aeSize) || 96,
        duration: Number(params.duration) || preset.defaultDuration || 0.7,
        speed: aeBuildSpeed,
        stagger: aeBuildStagger,
        distance: aeBuildDist,
        motionBlur: {
          enabled: !!params.motionBlurEnabled,
          shutterAngle: isFinite(Number(params.shutterAngle)) ? Number(params.shutterAngle) : 180
        },
        textColor: options.textColor || '#ffffff',
        boxColor: options.boxColor || '#2d7ff9',
        stroke: !!(aeBuildTyp && aeBuildTyp.strokeEnabled),
        strokeColor: (aeBuildTyp && aeBuildTyp.strokeColor) || '#000000',
        strokeWidth: (aeBuildTyp && Number(aeBuildTyp.strokeWidth)) || 4,
        shadow: !!(aeBuildTyp && aeBuildTyp.shadowEnabled),
        shadowColor: (aeBuildTyp && aeBuildTyp.shadowColor) || '#000000',
        shadowOpacity: (aeBuildTyp && isFinite(Number(aeBuildTyp.shadowOpacity))) ? Number(aeBuildTyp.shadowOpacity) : 75,
        shadowDist: (aeBuildTyp && isFinite(Number(aeBuildTyp.shadowDistance))) ? Number(aeBuildTyp.shadowDistance) : 12,
        shadowSoft: (aeBuildTyp && isFinite(Number(aeBuildTyp.shadowSoftness))) ? Number(aeBuildTyp.shadowSoftness) : 18,
        typography: aeBuildTyp,
        spacing: params.spacing || options.spacing || null,
        layout: params.layout || options.layout || null,
        keyframes: params.keyframes || options.keyframes || null
      }, function (res) {
        res = res || { ok: false, message: 'AE build returned no response.' };
        if (res.partialNotices && res.partialNotices.length) {
          res.warnings = (res.warnings || []).concat(res.partialNotices);
        }
        recordStage('hostExecute', !!res.ok, 'ae_build');
        finishWithTrace(res);
      });
      return;
    }

    if (hostId === 'AEFT' && (!sel.selectedCount || sel.selectedCount === 0)) {
      cb({
        ok: false,
        code: 'NO_LAYER',
        message: 'Select one or more layers in After Effects (or click Build Layer for a new text layer).'
      });
      return;
    }

    if (hostId === 'PPRO' && !sel.hasSelection) {
      cb({ ok: false, code: 'NO_SELECTION', message: 'Select a text or graphic clip in Premiere Pro first.' });
      return;
    }

    // 5-7. Convert timing to host timebase & generate multi-unit / multi-channel plan(s)
    var wrapLayout = params.layout || options.layout || {};
    var typOpts = params.typography || options.typography || {};
    var activeTextCase = typOpts.textCase || (typOpts.allCaps ? 'uppercase' : 'original');
    var wrapMaxWords = params.maxWordsPerLine !== undefined ? params.maxWordsPerLine : wrapLayout.maxWordsPerLine;
    var wrapAuto = params.autoWrap !== undefined ? !!params.autoWrap : !!wrapLayout.autoWrap;
    var wrapAspect = params.aspectRatio || wrapLayout.aspectRatio || '16:9';

    function formatTargetText(rawTxt) {
      var str = String(rawTxt || '');
      if (str && TM.segmentation && typeof TM.segmentation.applyTextCase === 'function' && activeTextCase && activeTextCase !== 'original') {
        str = TM.segmentation.applyTextCase(str, activeTextCase);
      }
      if (str && TM.segmentation && typeof TM.segmentation.wrapText === 'function' && (Number(wrapMaxWords) > 0 || wrapAuto)) {
        str = TM.segmentation.wrapText(str, {
          maxWordsPerLine: wrapMaxWords,
          autoWrap: wrapAuto,
          aspectRatio: wrapAspect
        });
      }
      return str;
    }

    var sourceText = formatTargetText(sel.sourceText || options.previewText || params.previewText || 'Hello World');
    var effectiveParams = {};
    for (var pk in params) {
      if (Object.prototype.hasOwnProperty.call(params, pk)) effectiveParams[pk] = params[pk];
    }
    effectiveParams.scope = scope;
    effectiveParams.pproStrategy = pproStrategy;
    effectiveParams.backendPreference = backendPreference;
    effectiveParams.allowFallback = allowFallback;
    if (options.outPreset || params.outPreset) effectiveParams.outPreset = options.outPreset || params.outPreset;
    if (options.loopPreset || params.loopPreset) effectiveParams.loopPreset = options.loopPreset || params.loopPreset;

    var inspectedMap = {};
    if (TM.pluginDiscovery && TM.pluginDiscovery.getAllRecords) {
      var recs = TM.pluginDiscovery.getAllRecords();
      for (var ri = 0; ri < recs.length; ri++) {
        if (recs[ri].parameters && recs[ri].parameters[hostId]) {
          inspectedMap[recs[ri].id] = recs[ri].parameters[hostId];
        }
      }
    }

    var baseHostCtx = {
      hostId: hostId,
      scope: scope,
      fps: sel.fps || 30,
      clipDurationSec: sel.clipDurationSec || undefined,
      frameWidth: (sel.frame && sel.frame[0]) || 1920,
      frameHeight: (sel.frame && sel.frame[1]) || 1080,
      textAnchorNorm: sel.textAnchorNorm || [0.5, 0.5],
      textBounds: sel.textBounds || null,
      sourceText: sourceText,
      inspectedPluginParams: inspectedMap
    };

    function serializeGeneratedPlan(genObj, targetSrcText) {
      return {
        presetId: genObj.presetId,
        scope: scope,
        phase: genObj.phase,
        fps: genObj.fps,
        totalDuration: genObj.totalDuration,
        sourceText: targetSrcText,
        tracks: genObj.tracks,
        effectOperations: genObj.effectOperations || [],
        pluginOperations: genObj.pluginOperations || [],
        aeAnimatorPlan: genObj.aeAnimatorPlan || null,
        granularMeta: genObj.granularMeta || null,
        stationaryMask: !!genObj.stationaryMask,
        maskMeta: genObj.maskMeta || null,
        typography: genObj.typography || options.typography || null,
        spacing: genObj.spacing || options.spacing || null,
        layout: genObj.layout || options.layout || null,
        keyframes: genObj.keyframes || options.keyframes || null,
        plan: { windows: genObj.plan.windows }
      };
    }

    var generated = TM.keyframeGen.generate(preset, effectiveParams, baseHostCtx);
    recordStage('plan', !!(generated && (generated.aeAnimatorPlan || (generated.tracks && Object.keys(generated.tracks).length))), generated ? ('keys=' + (generated.keyframeCount || 0) + ' @ ' + generated.fps + 'fps') : 'empty');
    if (!generated || (!generated.aeAnimatorPlan && (!generated.tracks || Object.keys(generated.tracks).length === 0))) {
      finishWithTrace({ ok: false, message: 'No animatable property tracks generated for "' + preset.name + '".' });
      return;
    }

    var targetPlans = null;
    if (sel.targets && sel.targets.length > 1) {
      targetPlans = [];
      for (var ti = 0; ti < sel.targets.length; ti++) {
        var tgt = sel.targets[ti] || {};
        var tDur = (tgt.durationSec && Number(tgt.durationSec) > 0) ? Number(tgt.durationSec) : baseHostCtx.clipDurationSec;
        var tText = formatTargetText(tgt.sourceText || options.previewText || params.previewText || sourceText);
        var tCtx = {
          hostId: hostId,
          scope: scope,
          fps: baseHostCtx.fps,
          clipDurationSec: tDur,
          frameWidth: baseHostCtx.frameWidth,
          frameHeight: baseHostCtx.frameHeight,
          textAnchorNorm: tgt.textAnchorNorm || baseHostCtx.textAnchorNorm,
          textBounds: tgt.textBounds || baseHostCtx.textBounds,
          sourceText: tText,
          inspectedPluginParams: inspectedMap
        };
        var tGen = TM.keyframeGen.generate(preset, effectiveParams, tCtx);
        if (tGen && tGen.warnings && tGen.warnings.length) {
          for (var tw = 0; tw < tGen.warnings.length; tw++) {
            if (generated.warnings.indexOf(tGen.warnings[tw]) === -1) {
              generated.warnings.push(tGen.warnings[tw]);
            }
          }
        }
        targetPlans.push(serializeGeneratedPlan(tGen || generated, tText));
      }
    }

    // Warn / confirm if unusually large unit count or multi-clip structural change (3.10 / 3.11)
    if (generated.granularMeta && generated.granularMeta.unitCount >= 150 && !options.confirmedLargeText) {
      if (!askConfirm(options, 'Large text animation (' + generated.granularMeta.unitCount + ' units). Proceed applying to host?')) {
        cb({ ok: false, code: 'CANCELLED', message: 'Cancelled large-text application (' + generated.granularMeta.unitCount + ' units).' });
        return;
      }
    }

    // Strategy B: Premiere Parameterized MOGRT Import + Parameter Bind (3.4)
    if (hostId === 'PPRO' && pproStrategy === 'mogrt') {
      if (!askConfirm(options, 'Insert parameterized MOGRT "' + (options.mogrtName || options.mogrtFile) + '" onto the Premiere sequence? Original clip will not be deleted unless replaced manually.')) {
        cb({ ok: false, code: 'CONFIRMATION_REQUIRED', message: 'MOGRT insertion cancelled by user.' });
        return;
      }
      TM.host.callHost('tmImportTemplate', { file: options.mogrtFile }, function (impRes) {
        if (!impRes || !impRes.ok) {
          cb(impRes || { ok: false, message: 'MOGRT import failed.' });
          return;
        }
        var rawMogrtColor = (effectiveParams.typography && effectiveParams.typography.color) || options.textColor || '#FFFFFF';
        var mogrtColorHex = String(rawMogrtColor || '#FFFFFF').toUpperCase();
        if (TM.color && typeof TM.color.parse === 'function') {
          var parsedCol = TM.color.parse(rawMogrtColor);
          if (parsedCol && parsedCol.ok && parsedCol.hex) mogrtColorHex = parsedCol.hex;
        } else if (/^[0-9a-fA-F]{6}$/.test(mogrtColorHex)) {
          mogrtColorHex = '#' + mogrtColorHex;
        }
        var bindVals = {
          Text: sourceText,
          Speed: Number(effectiveParams.speed) || 1,
          Stagger: Math.round(Number(effectiveParams.staggerMs || ((preset.defaultStagger || 0.04) * 1000))),
          Distance: Number(effectiveParams.distance) || 40,
          'Text Color': mogrtColorHex
        };
        var mogrtBypass = [];
        var mTyp = effectiveParams.typography || null;
        var mSp = effectiveParams.spacing || null;
        var mLay = effectiveParams.layout || null;
        var mKf = effectiveParams.keyframes || null;
        if (mTyp && ((mTyp.fontPs && mTyp.fontPs !== 'Arial-BoldMT' && mTyp.fontPs !== 'system') || mTyp.italic || mTyp.underline || mTyp.allCaps)) {
          mogrtBypass.push('typography (font/italic/underline/all-caps)');
        }
        if (mSp && (Math.abs((Number(mSp.lineHeight) || 1.2) - 1.2) > 0.01 || Math.abs(Number(mSp.wordGap) || 0) > 0.5 || Math.abs(Number(mSp.letterGap) || 0) > 0.5)) {
          mogrtBypass.push('spacing');
        }
        if (mLay && (mLay.explicitPosition || (mLay.alignment && mLay.alignment !== 'center'))) {
          mogrtBypass.push('layout');
        }
        if (mKf && ((mKf.interpolation && mKf.interpolation !== 'autoBezier') || Math.abs((Number(mKf.easeInfluence) || 33) - 33) > 1)) {
          mogrtBypass.push('keyframes');
        }
        if (effectiveParams.wiggleEnabled) mogrtBypass.push('wiggle');
        if (effectiveParams.motionBlurEnabled) mogrtBypass.push('motion blur');
        var mogrtWarnings = [];
        if (sel.selectedCount > 1) {
          mogrtWarnings.push('Batch notice: MOGRT strategy inserts 1 template at the playhead; selected ' + sel.selectedCount + ' clips were left untouched (use Native Whole Graphic for multi-clip batch apply).');
        }
        if (mogrtBypass.length) {
          mogrtWarnings.push('MOGRT route binds Text, Speed, Stagger, Distance, and Text Color only; skipped: ' + mogrtBypass.join(', ') + '.');
        }
        TM.host.callHost('tmSetTemplateParams', { values: bindVals }, function (setRes) {
          if (setRes && setRes.skipped && setRes.skipped.length) {
            mogrtWarnings.push('MOGRT template does not expose parameter(s): ' + setRes.skipped.join(', ') + '.');
          }
          if (setRes && !setRes.ok) {
            mogrtWarnings.push(setRes.message || 'MOGRT parameter bind partial');
          }
          cb({
            ok: true,
            verified: !!(setRes && setRes.ok),
            strategy: 'mogrt',
            executionIndicator: 'MOGRT',
            clip: impRes.clip,
            applied: 1,
            updatedParams: (setRes && setRes.updated) || [],
            skippedParams: (setRes && setRes.skipped) || [],
            warnings: (generated.warnings || []).concat(mogrtWarnings)
          });
        });
      });
      return;
    }

    // Strategy C: Premiere Editable Multi-Clip Split (3.4)
    if (hostId === 'PPRO' && pproStrategy === 'multi-clip' && generated.multiClipPlan) {
      var expectedCnt = generated.multiClipPlan.expectedClipCount;
      TM.host.callHost('tmInspectSplitCapability', { expectedClipCount: expectedCnt }, function (inspRes) {
        if (!inspRes || !inspRes.ok) {
          cb(inspRes || { ok: false, message: 'Failed to inspect split capability.' });
          return;
        }
        if (!inspRes.supported) {
          cb({
            ok: false,
            code: 'SPLIT_UNSUPPORTED',
            executionIndicator: 'Unsupported',
            message: inspRes.limitation || 'Selected graphic cannot be safely split in Premiere Pro.'
          });
          return;
        }
        var warnStr = 'Create ' + expectedCnt + ' independent graphic clips on free upper tracks? Original clip stays untouched.';
        if (inspRes.warning) warnStr += '\n\n' + inspRes.warning;
        if (!askConfirm(options, warnStr)) {
          cb({ ok: false, code: 'CONFIRMATION_REQUIRED', message: 'Multi-clip split cancelled (expected ' + expectedCnt + ' clips).' });
          return;
        }
        TM.host.callHost('tmExecuteMultiClipSplit', {
          confirmed: true,
          units: generated.multiClipPlan.units
        }, function (splitRes) {
          if (!splitRes || !splitRes.ok || !splitRes.verified) {
            cb(splitRes || { ok: false, message: 'Multi-clip split failed.' });
            return;
          }
          splitRes.executionIndicator = 'Multi-Clip';
          splitRes.statusClassification = 'Verified Approximation';
          splitRes.warnings = (generated.warnings || []).concat([splitRes.layoutWarning || generated.multiClipPlan.layoutWarning]);
          splitRes.applied = splitRes.createdCount;
          cb(splitRes);
        });
      });
      return;
    }

    // 8-15. Standard Native Keyframes (PPRO Whole Graphic / AE Layer) or AE Native Text Animators
    var fn = (hostId === 'AEFT') ? 'ae_applyAnimationPlan' : 'tmApplyAnimationPlan';
    var tHostStart = Date.now();
    var hostPayload = {
      mode: mode,
      plan: serializeGeneratedPlan(generated, sourceText)
    };
    var clipStaggerSec = Number(options.clipStaggerSec !== undefined ? options.clipStaggerSec : (params.clipStaggerMs ? Number(params.clipStaggerMs) / 1000 : 0));
    if (isFinite(clipStaggerSec) && clipStaggerSec > 0) {
      hostPayload.clipStaggerSec = clipStaggerSec;
    }
    if (targetPlans && targetPlans.length > 1) {
      hostPayload.targetPlans = targetPlans;
    }
    TM.host.callHost(fn, hostPayload, function (res) {
      var latencyMs = Date.now() - tHostStart;
      trace.hostLatencyMs = latencyMs;
      if (!res || !res.ok) {
        recordStage('hostExecute', false, (res && res.message) || 'no response');
        finishWithTrace(res || { ok: false, message: 'Host application failed without response.' });
        return;
      }
      if (!res.verified) {
        recordStage('readback', false, 'readback unverified');
        finishWithTrace({
          ok: false,
          message: 'Host did not confirm keyframe readback verification.',
          raw: res
        });
        return;
      }
      recordStage('hostExecute', true, fn + ' (' + latencyMs + 'ms)');
      recordStage('readback', true, 'verified ' + (generated.keyframeCount || 0) + ' keys');
      var mergedWarnings = (generated.warnings || []).concat(capCheck.warnings || []).slice();
      var details = res.details || [];
      for (var d = 0; d < details.length; d++) {
        if (details[d] && details[d].partialNotices && details[d].partialNotices.length) {
          for (var n = 0; n < details[d].partialNotices.length; n++) {
            if (mergedWarnings.indexOf(details[d].partialNotices[n]) === -1) {
              mergedWarnings.push(details[d].partialNotices[n]);
            }
          }
        }
      }
      if (res.failures && res.failures.length) {
        mergedWarnings.push(
          res.failures.length + ' clip/layer(s) failed: ' +
          (res.failures[0].error || res.failures[0].clip || res.failures[0].layer || 'unsupported target')
        );
      }
      res.warnings = mergedWarnings;
      res.targetPlanCount = targetPlans ? targetPlans.length : 1;
      res.keyframeCount = generated.keyframeCount;
      res.fps = generated.fps;
      res.executionIndicator = capCheck.executionIndicator;
      res.backend = generated.backend;
      res.performanceCost = generated.performanceCost;
      if (generated.backend && generated.backend.pluginId && TM.pluginDiscovery && TM.pluginDiscovery.recordRuntimeVerification) {
        TM.pluginDiscovery.recordRuntimeVerification(hostId, generated.backend.pluginId, { ok: true, verified: true });
      }
      if (generated.backend && generated.backend.pluginId) {
        res.statusClassification = mergedWarnings.length ? 'Partially Supported' : 'Verified Plugin';
      } else if (generated.backend && generated.backend.fallbackUsed) {
        res.statusClassification = (generated.backend.fallbackQuality === 'Partial Approximation' || mergedWarnings.length)
          ? 'Partially Supported'
          : 'Verified Native Fallback';
      } else {
        res.statusClassification = mergedWarnings.length ? 'Partially Supported' : 'Verified Native';
      }
      finishWithTrace(res);
    });
  }

  TM.controller = {
    apply: apply
  };
}(window));
