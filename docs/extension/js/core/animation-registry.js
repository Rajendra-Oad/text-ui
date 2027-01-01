(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};
  function safeReq(p) {
    try { return (typeof module !== 'undefined' && module.exports && typeof require === 'function') ? require(p) : null; } catch (e) { return null; }
  }
  var schema = TM.schema || safeReq('./preset-schema.js');
  var phase5 = TM.phase5Library || safeReq('./phase5-library.js');

  // Phase 1 Core Verified-Engine Presets (exact Section 5 definitions + full schema v1)
  var PHASE1_PRESETS = [
    {
      schemaVersion: 1,
      id: 'pop-and-drop',
      name: 'Pop & Drop',
      category: 'reels',
      tags: ['reels', 'entrance', 'exit', 'bounce', 'captions'],
      description: 'Entrance: Scale 0% -> 115% -> 100% with rapid opacity reveal. Exit: Move downward while fading out.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full', 'character', 'word', 'line', 'sentence', 'paragraph', 'range', 'keyword'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.45,
      defaultStagger: 0.035,
      defaultWordStagger: 0.09,
      defaultEasing: 'cubicOut',
      properties: ['scale', 'opacity', 'posY'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 0 }, { t: 0.65, v: 115 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.28, v: 100 }, { t: 1, v: 100 }]
        },
        out: {
          posY: [{ t: 0, v: 0 }, { t: 1, v: 75 }],
          opacity: [{ t: 0, v: 100 }, { t: 0.7, v: 35 }, { t: 1, v: 0 }]
        }
      },
      requiredEffects: [],
      optionalPlugins: [],
      nativeFallback: null,
      controls: ['duration', 'delay', 'easing', 'intensity', 'scale', 'distance', 'stagger', 'order', 'seed'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'native-keyframes', AEFT: 'layer-keyframes' }
    },
    {
      schemaVersion: 1,
      id: 'snap-zoom',
      name: 'Snap Zoom',
      category: 'reels',
      tags: ['reels', 'entrance', 'exit', 'kinetic'],
      description: 'Entrance: Scale 140% -> 100%. Exit: Scale 100% -> 160% with opacity fade.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full', 'character', 'word', 'line', 'sentence', 'paragraph', 'range', 'keyword'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.38,
      defaultStagger: 0.03,
      defaultWordStagger: 0.08,
      defaultEasing: 'expoOut',
      properties: ['scale', 'opacity'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 140 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.35, v: 100 }, { t: 1, v: 100 }]
        },
        out: {
          scale: [{ t: 0, v: 100 }, { t: 1, v: 160 }],
          opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }]
        }
      },
      requiredEffects: [],
      optionalPlugins: [],
      nativeFallback: null,
      controls: ['duration', 'delay', 'easing', 'intensity', 'scale', 'stagger', 'order', 'seed'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'native-keyframes', AEFT: 'layer-keyframes' }
    },
    {
      schemaVersion: 1,
      id: 'slow-rise',
      name: 'Slow Rise',
      category: 'cinematic',
      tags: ['cinematic', 'entrance', 'out', 'typography'],
      description: 'Smooth upward movement with a gradual opacity reveal.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full', 'character', 'word', 'line', 'sentence', 'paragraph', 'range', 'keyword'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.9,
      defaultStagger: 0.04,
      defaultWordStagger: 0.11,
      defaultEasing: 'cubicOut',
      properties: ['posY', 'opacity'],
      keyframes: {
        'in': {
          posY: [{ t: 0, v: 48 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 1, v: 100 }]
        },
        out: {
          posY: [{ t: 0, v: 0 }, { t: 1, v: -36 }],
          opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }]
        }
      },
      requiredEffects: [],
      optionalPlugins: [],
      nativeFallback: null,
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'direction'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'native-keyframes', AEFT: 'layer-keyframes' }
    },
    {
      schemaVersion: 1,
      id: 'clean-fade-scale',
      name: 'Clean Fade-Scale',
      category: 'corporate',
      tags: ['corporate', 'cinematic', 'entrance', 'typography'],
      description: 'Subtle scale and opacity entrance and exit.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full', 'character', 'word', 'line', 'sentence', 'paragraph', 'range', 'keyword'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.55,
      defaultStagger: 0.035,
      defaultWordStagger: 0.09,
      defaultEasing: 'quintOut',
      properties: ['scale', 'opacity'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 92 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 1, v: 100 }]
        },
        out: {
          scale: [{ t: 0, v: 100 }, { t: 1, v: 92 }],
          opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }]
        }
      },
      requiredEffects: [],
      optionalPlugins: [],
      nativeFallback: null,
      controls: ['duration', 'delay', 'easing', 'intensity', 'scale', 'stagger', 'order', 'seed'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'native-keyframes', AEFT: 'layer-keyframes' }
    },
    {
      schemaVersion: 1,
      id: 'breathing-pulse',
      name: 'Breathing Pulse',
      category: 'loop',
      tags: ['loop', 'aesthetic', 'captions'],
      description: 'Smooth scale loop between 100% and 104%.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full'],
      phases: ['loop'],
      defaultDuration: 1.6,
      defaultStagger: 0,
      defaultEasing: 'sineInOut',
      properties: ['scale'],
      keyframes: {
        loop: {
          scale: [{ t: 0, v: 100 }, { t: 0.5, v: 104 }, { t: 1, v: 100 }]
        }
      },
      requiredEffects: [],
      optionalPlugins: [],
      nativeFallback: null,
      controls: ['duration', 'easing', 'intensity', 'scale', 'loopCount'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'native-keyframes', AEFT: 'layer-keyframes' }
    },
    {
      schemaVersion: 1,
      id: 'floating-bob',
      name: 'Floating Bob',
      category: 'loop',
      tags: ['loop', 'aesthetic', 'cinematic'],
      description: 'Gentle continuous vertical floating movement.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full'],
      phases: ['loop'],
      defaultDuration: 1.8,
      defaultStagger: 0,
      defaultEasing: 'sineInOut',
      properties: ['posY'],
      keyframes: {
        loop: {
          posY: [{ t: 0, v: 0 }, { t: 0.25, v: -10 }, { t: 0.75, v: 10 }, { t: 1, v: 0 }]
        }
      },
      requiredEffects: [],
      optionalPlugins: [],
      nativeFallback: null,
      controls: ['duration', 'easing', 'intensity', 'distance', 'loopCount'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'native-keyframes', AEFT: 'layer-keyframes' }
    },
    {
      schemaVersion: 1,
      id: 'soft-float',
      name: 'Soft Float',
      category: 'aesthetic',
      tags: ['aesthetic', 'entrance', 'cinematic', 'typography'],
      description: 'Gentle vertical movement and smooth opacity animation.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full', 'character', 'word', 'line', 'sentence', 'paragraph', 'range', 'keyword'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.85,
      defaultStagger: 0.04,
      defaultWordStagger: 0.1,
      defaultEasing: 'sineOut',
      properties: ['posY', 'opacity'],
      keyframes: {
        'in': {
          posY: [{ t: 0, v: 24 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 1, v: 100 }]
        },
        out: {
          posY: [{ t: 0, v: 0 }, { t: 1, v: -20 }],
          opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }]
        }
      },
      requiredEffects: [],
      optionalPlugins: [],
      nativeFallback: null,
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'direction'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'native-keyframes', AEFT: 'layer-keyframes' }
    }
  ];

  // Phase 2 Native Effects Presets (Section 2.3)
  var PHASE2_PRESETS = [
    {
      schemaVersion: 2,
      id: 'blur-reveal',
      name: 'Blur Reveal',
      category: 'blur',
      tags: ['cinematic', 'blur', 'entrance', 'exit', 'typography'],
      description: 'Gaussian Blur 40 -> 0 combined with Opacity 0% -> 100%, preserving original position and typography.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full', 'character', 'word', 'line', 'sentence', 'paragraph', 'range', 'keyword'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.5,
      defaultStagger: 0.04,
      defaultWordStagger: 0.1,
      defaultEasing: 'cubicOut',
      properties: ['blur', 'opacity'],
      keyframes: {
        'in': {
          blur: [{ t: 0, v: 40 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 1, v: 100 }]
        },
        out: {
          blur: [{ t: 0, v: 0 }, { t: 1, v: 40 }],
          opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }]
        }
      },
      channels: {
        blur: { startPct: 0, endPct: 1.0, ease: 'cubicOut', effectId: 'gaussianBlur' },
        opacity: { startPct: 0, endPct: 0.72, ease: 'cubicOut' }
      },
      requiredEffects: ['gaussianBlur'],
      hostRequiredEffects: { PPRO: ['gaussianBlur'], AEFT: ['gaussianBlur'] },
      optionalPlugins: ['s_blur', 'bcc_gaussianBlur'],
      pluginStrategies: [
        { suite: 'sapphire', pluginId: 's_blur', hosts: ['PPRO', 'AEFT'] },
        { suite: 'continuum', pluginId: 'bcc_gaussianBlur', hosts: ['PPRO', 'AEFT'] }
      ],
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Native Gaussian Blur + Opacity' },
      backendOptions: ['auto', 'native', 'sapphire', 'continuum'],
      controls: ['duration', 'delay', 'easing', 'intensity', 'blurIntensity', 'opacity'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'native-effect-keyframes', AEFT: 'native-effect-keyframes' }
    },
    {
      schemaVersion: 2,
      id: 'fade-through-blur',
      name: 'Fade Through Blur',
      category: 'cinematic',
      tags: ['cinematic', 'blur', 'aesthetic', 'entrance', 'exit'],
      description: 'Soft cinematic blur 12 -> 0 and smooth opacity 0% -> 100% transition.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full', 'character', 'word', 'line', 'sentence', 'paragraph', 'range', 'keyword'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.65,
      defaultStagger: 0.045,
      defaultWordStagger: 0.11,
      defaultEasing: 'sineInOut',
      properties: ['blur', 'opacity'],
      keyframes: {
        'in': {
          blur: [{ t: 0, v: 12 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 1, v: 100 }]
        },
        out: {
          blur: [{ t: 0, v: 0 }, { t: 1, v: 12 }],
          opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }]
        }
      },
      channels: {
        blur: { startPct: 0, endPct: 1.0, ease: 'sineInOut', effectId: 'gaussianBlur' },
        opacity: { startPct: 0, endPct: 0.85, ease: 'sineInOut' }
      },
      requiredEffects: ['gaussianBlur'],
      hostRequiredEffects: { PPRO: ['gaussianBlur'], AEFT: ['gaussianBlur'] },
      optionalPlugins: ['s_blur', 'bcc_gaussianBlur'],
      pluginStrategies: [
        { suite: 'sapphire', pluginId: 's_blur', hosts: ['PPRO', 'AEFT'] },
        { suite: 'continuum', pluginId: 'bcc_gaussianBlur', hosts: ['PPRO', 'AEFT'] }
      ],
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Native Gaussian Blur + Opacity' },
      backendOptions: ['auto', 'native', 'sapphire', 'continuum'],
      controls: ['duration', 'delay', 'easing', 'intensity', 'blurIntensity', 'opacity'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'native-effect-keyframes', AEFT: 'native-effect-keyframes' }
    },
    {
      schemaVersion: 2,
      id: 'whip-swipe',
      name: 'Whip Swipe',
      category: 'reels',
      tags: ['reels', 'kinetic', 'blur', 'entrance', 'exit'],
      description: 'Fast offscreen whip movement with Directional Blur 120 -> 0 and snap opacity reveal.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.25,
      defaultStagger: 0,
      defaultEasing: 'expoOut',
      properties: ['posX', 'dirBlurLength', 'dirBlurAngle', 'opacity'],
      keyframes: {
        'in': {
          posX: [{ t: 0, v: -1190 }, { t: 1, v: 0 }],
          dirBlurLength: [{ t: 0, v: 120 }, { t: 0.65, v: 24 }, { t: 1, v: 0 }],
          dirBlurAngle: [{ t: 0, v: 90 }, { t: 1, v: 90 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.35, v: 100 }, { t: 1, v: 100 }]
        },
        out: {
          posX: [{ t: 0, v: 0 }, { t: 1, v: 1190 }],
          dirBlurLength: [{ t: 0, v: 0 }, { t: 0.35, v: 24 }, { t: 1, v: 120 }],
          dirBlurAngle: [{ t: 0, v: 90 }, { t: 1, v: 90 }],
          opacity: [{ t: 0, v: 100 }, { t: 0.65, v: 100 }, { t: 1, v: 0 }]
        }
      },
      channels: {
        transform: { startPct: 0, endPct: 0.92, ease: 'expoOut' },
        blur: { startPct: 0, endPct: 1.0, ease: 'cubicOut', effectId: 'directionalBlur' },
        opacity: { startPct: 0, endPct: 0.45, ease: 'cubicOut' }
      },
      requiredEffects: ['directionalBlur'],
      hostRequiredEffects: { PPRO: ['directionalBlur'], AEFT: ['directionalBlur'] },
      optionalPlugins: ['s_blurDirectional', 'bcc_directionalBlur', 's_blurMotion'],
      pluginStrategies: [
        { suite: 'sapphire', pluginId: 's_blurDirectional', hosts: ['PPRO', 'AEFT'] },
        { suite: 'continuum', pluginId: 'bcc_directionalBlur', hosts: ['PPRO', 'AEFT'] }
      ],
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Native Directional Blur + Transform' },
      backendOptions: ['auto', 'native', 'sapphire', 'continuum'],
      controls: ['duration', 'delay', 'easing', 'intensity', 'direction', 'distance', 'blurIntensity', 'blurAngle', 'opacity'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'approximate', approxReason: 'Directional streak blur is approximated in CSS preview.' },
      executionStrategy: { PPRO: 'native-effect-keyframes', AEFT: 'native-effect-keyframes' },
      capabilities: { requiresWordTimestamps: false, supportsShortClipAutoFit: true, offscreenTravel: true, requiresBounds: true }
    },
    {
      schemaVersion: 2,
      id: 'mask-slide-up',
      name: 'Mask Slide Up',
      category: 'aesthetic',
      tags: ['aesthetic', 'cinematic', 'mask', 'entrance', 'exit', 'typography'],
      description: 'Text rises +90 px -> 0 from behind a stationary invisible clipping boundary.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full', 'word', 'line', 'character'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.45,
      defaultStagger: 0.045,
      defaultWordStagger: 0.1,
      defaultEasing: 'cubicOut',
      properties: ['posY', 'maskClipping', 'cropFeather'],
      keyframes: {
        'in': {
          posY: [{ t: 0, v: 90 }, { t: 1, v: 0 }],
          maskClipping: [{ t: 0, v: 1 }, { t: 1, v: 1 }],
          cropFeather: [{ t: 0, v: 0 }, { t: 1, v: 0 }]
        },
        out: {
          posY: [{ t: 0, v: 0 }, { t: 1, v: 90 }],
          maskClipping: [{ t: 0, v: 1 }, { t: 1, v: 1 }],
          cropFeather: [{ t: 0, v: 0 }, { t: 1, v: 0 }]
        }
      },
      channels: {
        transform: { startPct: 0, endPct: 1.0, ease: 'cubicOut', effectId: 'transform' },
        mask: { startPct: 0, endPct: 1.0, ease: 'linear', effectId: 'crop' }
      },
      channelDefaults: { stationaryMask: true, maskKind: 'slideClip', feather: 0 },
      processingOrder: ['transform', 'crop'],
      requiredEffects: ['transform', 'crop'],
      hostRequiredEffects: { PPRO: ['transform', 'crop'], AEFT: ['nativeMask', 'textAnimator'] },
      optionalPlugins: [],
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'feather', 'maskBoundaryPct'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact', maskKind: 'slideClip' },
      executionStrategy: { PPRO: 'transform-above-stationary-crop', AEFT: 'text-animator-inside-stationary-mask' },
      capabilities: { requiresWordTimestamps: false, supportsShortClipAutoFit: true, requiresBounds: true }
    },
    {
      schemaVersion: 2,
      id: 'letterbox-wipe',
      name: 'Letterbox Wipe',
      category: 'cinematic',
      tags: ['cinematic', 'mask', 'entrance', 'exit'],
      description: 'Vertical text reveal originating from text center via top/bottom clipping.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.5,
      defaultStagger: 0,
      defaultEasing: 'cubicOut',
      properties: ['cropTop', 'cropBottom', 'cropFeather'],
      keyframes: {
        'in': {
          cropTop: [{ t: 0, v: 50 }, { t: 1, v: 0 }],
          cropBottom: [{ t: 0, v: 50 }, { t: 1, v: 0 }],
          cropFeather: [{ t: 0, v: 0 }, { t: 1, v: 0 }]
        },
        out: {
          cropTop: [{ t: 0, v: 0 }, { t: 1, v: 50 }],
          cropBottom: [{ t: 0, v: 0 }, { t: 1, v: 50 }],
          cropFeather: [{ t: 0, v: 0 }, { t: 1, v: 0 }]
        }
      },
      channels: {
        mask: { startPct: 0, endPct: 1.0, ease: 'cubicOut', effectId: 'crop' }
      },
      channelDefaults: { maskKind: 'letterbox', feather: 0 },
      requiredEffects: ['crop'],
      hostRequiredEffects: { PPRO: ['crop'], AEFT: ['nativeMask'] },
      optionalPlugins: [],
      controls: ['duration', 'delay', 'easing', 'maskDirection', 'feather'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact', maskKind: 'letterbox' },
      executionStrategy: { PPRO: 'crop-percent-centered', AEFT: 'mask-shape-vertical-bounds' },
      capabilities: { requiresWordTimestamps: false, supportsShortClipAutoFit: true, requiresBounds: true }
    },
    {
      schemaVersion: 2,
      id: 'curtain-reveal',
      name: 'Curtain Reveal',
      category: 'cinematic',
      tags: ['cinematic', 'mask', 'entrance', 'exit', 'corporate'],
      description: 'Horizontal reveal originating from text center outward, alignment aware.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.5,
      defaultStagger: 0,
      defaultEasing: 'cubicOut',
      properties: ['cropLeft', 'cropRight', 'cropFeather'],
      keyframes: {
        'in': {
          cropLeft: [{ t: 0, v: 50 }, { t: 1, v: 0 }],
          cropRight: [{ t: 0, v: 50 }, { t: 1, v: 0 }],
          cropFeather: [{ t: 0, v: 0 }, { t: 1, v: 0 }]
        },
        out: {
          cropLeft: [{ t: 0, v: 0 }, { t: 1, v: 50 }],
          cropRight: [{ t: 0, v: 0 }, { t: 1, v: 50 }],
          cropFeather: [{ t: 0, v: 0 }, { t: 1, v: 0 }]
        }
      },
      channels: {
        mask: { startPct: 0, endPct: 1.0, ease: 'cubicOut', effectId: 'crop' }
      },
      channelDefaults: { maskKind: 'curtain', feather: 0 },
      requiredEffects: ['crop'],
      hostRequiredEffects: { PPRO: ['crop'], AEFT: ['nativeMask'] },
      optionalPlugins: [],
      controls: ['duration', 'delay', 'easing', 'maskDirection', 'feather'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact', maskKind: 'curtain' },
      executionStrategy: { PPRO: 'crop-percent-centered', AEFT: 'mask-shape-horizontal-bounds' },
      capabilities: { requiresWordTimestamps: false, supportsShortClipAutoFit: true, requiresBounds: true }
    },
    {
      schemaVersion: 2,
      id: 'blue-to-white-blur-reveal',
      name: 'Blue-to-White Blur Reveal',
      category: 'cinematic',
      tags: ['cinematic', 'typography', 'blur', 'entrance', 'exit', 'premium'],
      description: 'Premium upward rise (+40 px -> 0), Blur (24 -> 0), Opacity (0% -> 100%), and Blue -> White transition with true per-unit stagger.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full', 'character', 'word', 'line', 'sentence', 'paragraph', 'range', 'keyword'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.6,
      defaultStagger: 0.045,
      defaultWordStagger: 0.1,
      defaultEasing: 'cubicOut',
      properties: ['posY', 'blur', 'opacity', 'color'],
      keyframes: {
        'in': {
          posY: [
            { t: 0, v: 40 },
            { t: 0.25, v: 20 },
            { t: 0.5, v: 7 },
            { t: 0.75, v: 1 },
            { t: 1, v: 0 }
          ],
          blur: [
            { t: 0, v: 24 },
            { t: 0.25, v: 16 },
            { t: 0.5, v: 6 },
            { t: 0.75, v: 1 },
            { t: 1, v: 0 }
          ],
          opacity: [
            { t: 0, v: 0 },
            { t: 0.25, v: 45 },
            { t: 0.5, v: 85 },
            { t: 0.75, v: 100 },
            { t: 1, v: 100 }
          ],
          color: [
            { t: 0, v: '#2563EB' },
            { t: 0.25, v: '#3B82F6' },
            { t: 0.5, v: '#93C5FD' },
            { t: 0.75, v: '#E0F2FE' },
            { t: 1, v: '#FFFFFF' }
          ]
        },
        out: {
          posY: [{ t: 0, v: 0 }, { t: 0.5, v: 16 }, { t: 1, v: 40 }],
          blur: [{ t: 0, v: 0 }, { t: 0.5, v: 10 }, { t: 1, v: 24 }],
          opacity: [{ t: 0, v: 100 }, { t: 0.5, v: 55 }, { t: 1, v: 0 }],
          color: [{ t: 0, v: '#FFFFFF' }, { t: 0.5, v: '#93C5FD' }, { t: 1, v: '#2563EB' }]
        }
      },
      // Table stops already encode the cubic-out curve; linear sub-sampling preserves the exact 0/25/50/75/100 values when using default easing.
      channels: {
        transform: { startPct: 0, endPct: 1.0, ease: 'linear' },
        blur: { startPct: 0, endPct: 1.0, ease: 'linear', effectId: 'gaussianBlur' },
        opacity: { startPct: 0, endPct: 1.0, ease: 'linear' },
        color: { startPct: 0, endPct: 1.0, ease: 'linear', effectId: 'textAnimator' }
      },
      requiredEffects: ['gaussianBlur'],
      hostRequiredEffects: { PPRO: ['gaussianBlur'], AEFT: ['textAnimator'] },
      hostOptionalEffects: { PPRO: ['tint'], AEFT: ['gaussianBlur'] },
      optionalPlugins: ['s_blur', 's_glow', 'bcc_gaussianBlur'],
      pluginStrategies: [
        { suite: 'sapphire', pluginId: 's_blur', hosts: ['PPRO', 'AEFT'] },
        { suite: 'continuum', pluginId: 'bcc_gaussianBlur', hosts: ['PPRO', 'AEFT'] }
      ],
      nativeFallback: {
        supported: true,
        quality: 'Partial Approximation',
        label: 'Native Blur + Y Motion + Opacity (+ AE Text Fill Animator / PPRO Tint approx)',
        limitations: 'Premiere Pro native clip execution animates Y/Blur/Opacity accurately; arbitrary Source Text fill color requires AE or AE-exported MOGRT.'
      },
      backendOptions: ['auto', 'native', 'sapphire', 'continuum'],
      controls: ['duration', 'delay', 'easing', 'intensity', 'startColor', 'endColor', 'blurIntensity', 'distance', 'opacity', 'stagger', 'order', 'seed'],
      performanceCost: 'moderate',
      previewConfig: {
        fidelity: 'approximate',
        approxReason: 'In Premiere Pro, whole-graphic Y/Blur/Op are native (MOGRT recommended for true per-unit fill/blur stagger); After Effects uses native Text Animators.'
      },
      executionStrategy: {
        PPRO: 'motion-blur-opacity-plus-optional-tint',
        AEFT: 'text-animator-selector'
      }
    }
  ];

  // Phase 3 Advanced Character, Word, Line & Caption Animation Library (Section 3.5)
  var PHASE3_PRESETS = [
    {
      schemaVersion: 3,
      id: 'word-cascade',
      name: 'Word Cascade',
      category: 'typography',
      tags: ['typography', 'word', 'entrance', 'exit', 'kinetic'],
      description: 'Each word enters independently with +40 px upward slide and opacity fade (350 ms, 80 ms stagger).',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['word', 'line', 'sentence', 'paragraph', 'full'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.35,
      defaultStagger: 0.08,
      defaultWordStagger: 0.08,
      defaultEasing: 'cubicOut',
      properties: ['posY', 'opacity'],
      keyframes: {
        'in': {
          posY: [{ t: 0, v: 40 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 1, v: 100 }]
        },
        out: {
          posY: [{ t: 0, v: 0 }, { t: 1, v: -36 }],
          opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'direction', 'stagger', 'order', 'seed'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'mogrt-or-multiclip', AEFT: 'text-animator-selector' }
    },
    {
      schemaVersion: 3,
      id: 'letter-wave',
      name: 'Letter Wave',
      category: 'typography',
      tags: ['typography', 'character', 'bounce', 'entrance', 'kinetic'],
      description: 'Each character rises +30 px -> 0 with Scale 0% -> 120% -> 100% overshoot and natural spacing (450 ms, 35 ms stagger).',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['character', 'word', 'full'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.45,
      defaultStagger: 0.035,
      defaultWordStagger: 0.09,
      defaultEasing: 'cubicOut',
      properties: ['posY', 'scale', 'opacity'],
      keyframes: {
        'in': {
          posY: [{ t: 0, v: 30 }, { t: 1, v: 0 }],
          scale: [{ t: 0, v: 0 }, { t: 0.68, v: 120 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.35, v: 100 }, { t: 1, v: 100 }]
        },
        out: {
          posY: [{ t: 0, v: 0 }, { t: 1, v: -28 }],
          scale: [{ t: 0, v: 100 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'scale', 'stagger', 'order', 'seed'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'mogrt-or-multiclip', AEFT: 'text-animator-selector' }
    },
    {
      schemaVersion: 3,
      id: 'hormozi-pop',
      name: 'Creator Pop',
      category: 'captions',
      tags: ['captions', 'reels', 'word', 'bounce', 'kinetic'],
      description: 'Short-form caption pop (80% -> 108% -> 100%) with active-word #FFD400 highlighting and optional stroke/shadow (180 ms/word).',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['word', 'character', 'keyword'],
      phases: ['in', 'in-out'],
      defaultDuration: 0.18,
      defaultStagger: 0.18,
      defaultWordStagger: 0.18,
      defaultEasing: 'cubicOut',
      proceduralMode: 'active-word',
      proceduralDefaults: {
        baseColor: '#FFFFFF',
        highlightColor: '#FFD400',
        activeScale: 108,
        inactiveOpacity: 100,
        strokeWidth: 4,
        shadow: 10
      },
      properties: ['scale', 'color'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 80 }, { t: 0.6, v: 108 }, { t: 1, v: 100 }],
          color: [{ t: 0, v: '#FFD400' }, { t: 0.85, v: '#FFD400' }, { t: 1, v: '#FFFFFF' }]
        }
      },
      controls: ['duration', 'intensity', 'scale', 'baseColor', 'highlightColor', 'stagger', 'strokeWidth', 'shadow', 'captionTimings'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'mogrt-or-multiclip', AEFT: 'text-animator-selector' },
      capabilities: { requiresWordTimestamps: false, supportsCaptionTimings: true, supportsShortClipAutoFit: true }
    },
    {
      schemaVersion: 3,
      id: 'karaoke-glow',
      name: 'Karaoke Glow',
      category: 'captions',
      tags: ['captions', 'aesthetic', 'word', 'kinetic'],
      description: 'Speech-synchronized active-word highlighting with dimmed inactive words (60%), active highlight, and optional glow.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['word'],
      phases: ['in'],
      defaultDuration: 0.28,
      defaultStagger: 0.26,
      defaultWordStagger: 0.26,
      defaultEasing: 'sineInOut',
      proceduralMode: 'active-word',
      proceduralDefaults: {
        baseColor: '#FFFFFF',
        highlightColor: '#FFD400',
        inactiveOpacity: 60,
        activeScale: 106,
        glowIntensity: 35,
        glowRadius: 12,
        smoothHighlight: true
      },
      properties: ['opacity', 'color', 'scale'],
      keyframes: {
        'in': {
          opacity: [{ t: 0, v: 60 }, { t: 1, v: 100 }],
          scale: [{ t: 0, v: 100 }, { t: 0.5, v: 106 }, { t: 1, v: 100 }],
          color: [{ t: 0, v: '#FFFFFF' }, { t: 0.2, v: '#FFD400' }, { t: 1, v: '#FFFFFF' }]
        }
      },
      controls: ['duration', 'baseColor', 'highlightColor', 'opacity', 'scale', 'glowIntensity', 'glowRadius', 'stagger', 'captionTimings'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'approximate', approxReason: 'Karaoke glow intensity is simulated via CSS text-shadow.' },
      executionStrategy: { PPRO: 'mogrt-or-multiclip', AEFT: 'text-animator-selector' },
      capabilities: { requiresWordTimestamps: true, supportsCaptionTimings: true, supportsShortClipAutoFit: true }
    },
    {
      schemaVersion: 3,
      id: 'random-pop',
      name: 'Random Pop',
      category: 'kinetic',
      tags: ['kinetic', 'reels', 'bounce', 'character', 'word'],
      description: 'Units pop in deterministic randomized order (Scale 0% -> 115% -> 100%, Opacity 0% -> 100%, optional -8° to +8° tilt).',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['character', 'word', 'line'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.36,
      defaultStagger: 0.04,
      defaultWordStagger: 0.09,
      defaultOrder: 'random',
      defaultEasing: 'backOut',
      proceduralMode: 'random-pop',
      proceduralDefaults: { seed: 1337, rotJitterDeg: 8 },
      properties: ['scale', 'opacity', 'rotation'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 0 }, { t: 0.65, v: 115 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.35, v: 100 }, { t: 1, v: 100 }]
        },
        out: {
          scale: [{ t: 0, v: 100 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'intensity', 'scale', 'rotation', 'stagger', 'order', 'seed'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'mogrt-or-multiclip', AEFT: 'text-animator-selector' }
    },
    {
      schemaVersion: 3,
      id: 'typewriter-erase',
      name: 'Typewriter Erase',
      category: 'typography',
      tags: ['typography', 'character', 'word', 'entrance', 'exit'],
      description: 'Sequential character or word reveal at 18 cps default with optional blinking cursor and reverse erase exit.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['character', 'word'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.65,
      defaultStagger: 0.055,
      defaultWordStagger: 0.14,
      defaultEasing: 'linear',
      proceduralMode: 'typewriter',
      proceduralDefaults: { typingSpeed: 18, showCursor: true, cursorChar: '|', cursorBlinkHz: 2.0 },
      properties: ['opacity'],
      keyframes: {
        'in': { opacity: [{ t: 0, v: 0 }, { t: 0.01, v: 100 }, { t: 1, v: 100 }] },
        out: { opacity: [{ t: 0, v: 100 }, { t: 0.99, v: 100 }, { t: 1, v: 0 }] }
      },
      controls: ['typingSpeed', 'delay', 'showCursor', 'order', 'seed'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'mogrt', AEFT: 'text-animator-step-selector' }
    },
    {
      schemaVersion: 3,
      id: 'reverse-typewriter',
      name: 'Reverse Typewriter',
      category: 'exit',
      tags: ['exit', 'typography', 'character', 'word'],
      description: 'Character-by-character or word removal from left or right direction with configurable speed, cursor, and delay.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['character', 'word'],
      phases: ['out', 'in', 'in-out'],
      anchor: 'end',
      defaultDuration: 0.6,
      defaultStagger: 0.055,
      defaultWordStagger: 0.14,
      defaultOrder: 'reverse',
      defaultEasing: 'linear',
      proceduralMode: 'reverse-typewriter',
      proceduralDefaults: { typingSpeed: 18, showCursor: true, cursorChar: '|', cursorBlinkHz: 2.0, reverseErase: true },
      properties: ['opacity'],
      keyframes: {
        'in': { opacity: [{ t: 0, v: 100 }, { t: 0.99, v: 100 }, { t: 1, v: 0 }] },
        out: { opacity: [{ t: 0, v: 100 }, { t: 0.99, v: 100 }, { t: 1, v: 0 }] }
      },
      controls: ['typingSpeed', 'delay', 'showCursor', 'order', 'seed'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'mogrt', AEFT: 'text-animator-step-selector' }
    },
    {
      schemaVersion: 3,
      id: 'scramble-decode',
      name: 'Scramble Decode',
      category: 'glitch',
      tags: ['glitch', 'typography', 'character', 'kinetic', 'entrance'],
      description: 'Seeded random glyphs deterministically resolve into the original text while preserving whitespace and punctuation.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['character'],
      phases: ['in'],
      defaultDuration: 0.35,
      defaultStagger: 0.045,
      defaultWordStagger: 0.09,
      defaultEasing: 'linear',
      proceduralMode: 'scramble',
      proceduralDefaults: {
        seed: 1337,
        scrambleFreq: 20,
        charPool: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#@$%&*',
        preserveWhitespace: true,
        preservePunctuation: true
      },
      properties: ['opacity', 'blur'],
      keyframes: {
        'in': {
          opacity: [{ t: 0, v: 80 }, { t: 1, v: 100 }],
          blur: [{ t: 0, v: 0 }, { t: 1, v: 0 }]
        }
      },
      controls: ['duration', 'delay', 'stagger', 'order', 'seed', 'scrambleFreq', 'charPool', 'blurIntensity'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'mogrt', AEFT: 'text-expression-source' }
    },
    {
      schemaVersion: 3,
      id: 'wave-flow',
      name: 'Wave Flow',
      category: 'loop',
      tags: ['loop', 'aesthetic', 'character', 'kinetic', 'typography'],
      description: 'Continuous sinusoidal wave: Y(i,t) = amplitude * sin(2*pi*freq*t - i*phaseOffset) with optional scale/rotation.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['character', 'word'],
      phases: ['loop'],
      defaultDuration: 2.0,
      defaultStagger: 0,
      defaultEasing: 'linear',
      proceduralMode: 'wave',
      proceduralDefaults: { amplitude: 16, frequency: 1.2, phaseOffset: 0.55, direction: 'up', waveRotation: 0, waveScale: 0 },
      properties: ['posY', 'rotation', 'scale'],
      keyframes: {
        loop: {
          posY: [{ t: 0, v: 0 }, { t: 0.25, v: 16 }, { t: 0.5, v: 0 }, { t: 0.75, v: -16 }, { t: 1, v: 0 }]
        }
      },
      controls: ['duration', 'speed', 'direction', 'amplitude', 'frequency', 'phaseOffset', 'rotation', 'scale', 'loopCount'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'mogrt', AEFT: 'text-animator-expression-selector' }
    }
  ];

  // Phase 4 Plugin-Enhanced & Native-Fallback Presets (Section 4.7)
  var PHASE4_PRESETS = [
    {
      schemaVersion: 4,
      id: 'slam-and-shake',
      name: 'Slam & Shake',
      category: 'reels',
      tags: ['reels', 'impact', 'shake', 'entrance', 'sapphire'],
      description: 'Rapid 300% -> 100% scale impact followed by decaying seeded shake (Sapphire S_Shake or seeded Position/Rotation keyframes).',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full', 'word', 'line'],
      phases: ['in'],
      defaultDuration: 0.55,
      defaultStagger: 0.06,
      defaultWordStagger: 0.1,
      defaultEasing: 'expoOut',
      properties: ['scale', 'opacity', 'shakeIntensity', 'shakeFrequency'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 300 }, { t: 0.25, v: 96 }, { t: 0.4, v: 100 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.12, v: 100 }, { t: 1, v: 100 }],
          shakeIntensity: [{ t: 0, v: 0 }, { t: 0.22, v: 100 }, { t: 0.6, v: 38 }, { t: 1, v: 0 }],
          shakeFrequency: [{ t: 0, v: 18 }, { t: 1, v: 18 }]
        }
      },
      channels: {
        transform: { startPct: 0, endPct: 0.45, ease: 'expoOut' },
        opacity: { startPct: 0, endPct: 0.2, ease: 'cubicOut' },
        shake: { startPct: 0.2, endPct: 1.0, ease: 'linear' }
      },
      optionalPlugins: ['s_shake'],
      pluginStrategies: [{ suite: 'sapphire', pluginId: 's_shake', hosts: ['PPRO', 'AEFT'] }],
      nativeFallback: {
        supported: true,
        quality: 'Close Approximation',
        label: 'Seeded Position X/Y + Rotation decaying keyframes'
      },
      backendOptions: ['auto', 'native', 'sapphire'],
      controls: ['duration', 'delay', 'easing', 'intensity', 'scale', 'shakeIntensity', 'shakeFrequency', 'seed'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'approximate', approxReason: 'Shake motion in CSS preview approximates S_Shake amplitude/frequency waveform.' },
      executionStrategy: { PPRO: 'transform-plus-s_shake-or-position-keyframes', AEFT: 'transform-plus-s_shake-or-position-keyframes' }
    },
    {
      schemaVersion: 4,
      id: 'glitch-hit',
      name: 'Glitch Hit',
      category: 'glitch',
      tags: ['glitch', 'hype', 'continuum', 'entrance'],
      description: 'RGB separation, horizontal displacement, distortion and stepped opacity flicker (BCC Video Glitch or native jitter fallback).',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.42,
      defaultEasing: 'linear',
      properties: ['opacity', 'glitchIntensity', 'rgbSeparation', 'distortionAmount'],
      keyframes: {
        'in': {
          opacity: [{ t: 0, v: 0 }, { t: 0.14, v: 100 }, { t: 0.28, v: 25 }, { t: 0.44, v: 100 }, { t: 0.62, v: 40 }, { t: 1, v: 100 }],
          glitchIntensity: [{ t: 0, v: 95 }, { t: 0.45, v: 75 }, { t: 0.78, v: 24 }, { t: 1, v: 0 }],
          rgbSeparation: [{ t: 0, v: 85 }, { t: 0.55, v: 45 }, { t: 1, v: 0 }],
          distortionAmount: [{ t: 0, v: 70 }, { t: 0.6, v: 30 }, { t: 1, v: 0 }]
        }
      },
      optionalPlugins: ['bcc_videoGlitch', 'glitchify', 's_distort'],
      pluginStrategies: [
        { suite: 'continuum', pluginId: 'bcc_videoGlitch', hosts: ['PPRO', 'AEFT'] },
        { suite: 'other', pluginId: 'glitchify', hosts: ['AEFT'] },
        { suite: 'sapphire', pluginId: 's_distort', hosts: ['PPRO', 'AEFT'] }
      ],
      nativeFallback: {
        supported: true,
        quality: 'Partial Approximation',
        label: 'Text-local horizontal displacement + stepped opacity flicker keyframes',
        limitations: 'Native single-layer fallback applies displacement + flicker ONLY and cannot produce true RGB channel separation without BCC Video Glitch.'
      },
      backendOptions: ['auto', 'native', 'continuum', 'sapphire', 'other'],
      controls: ['duration', 'delay', 'intensity', 'glitchIntensity', 'rgbSeparation', 'distortionAmount', 'seed'],
      performanceCost: 'heavy',
      previewConfig: { fidelity: 'approximate', approxReason: 'RGB separation preview is simulated via CSS text-shadow channels.' },
      executionStrategy: { PPRO: 'bcc_videoGlitch-or-native-displacement-flicker', AEFT: 'bcc_videoGlitch-or-native-displacement-flicker' }
    },
    {
      schemaVersion: 4,
      id: 'neon-flicker',
      name: 'Neon Flicker',
      category: 'typography',
      tags: ['neon', 'glow', 'flicker', 'sapphire', 'continuum', 'entrance'],
      description: 'Stepped neon sign ignition flicker with customizable glow intensity and radius (S_Glow / BCC Glow or native glow approximation).',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full', 'word'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.6,
      defaultEasing: 'linear',
      properties: ['opacity', 'glowIntensity', 'glowRadius', 'glowColor'],
      keyframes: {
        'in': {
          opacity: [{ t: 0, v: 0 }, { t: 0.16, v: 100 }, { t: 0.3, v: 18 }, { t: 0.46, v: 95 }, { t: 0.62, v: 32 }, { t: 0.78, v: 100 }, { t: 1, v: 100 }],
          glowIntensity: [{ t: 0, v: 0 }, { t: 0.18, v: 100 }, { t: 0.32, v: 20 }, { t: 0.5, v: 92 }, { t: 0.66, v: 35 }, { t: 1, v: 70 }],
          glowRadius: [{ t: 0, v: 6 }, { t: 0.5, v: 22 }, { t: 1, v: 16 }],
          glowColor: [{ t: 0, v: '#38BDF8' }, { t: 1, v: '#38BDF8' }]
        }
      },
      optionalPlugins: ['s_glow', 'bcc_glow', 'deep_glow_2'],
      pluginStrategies: [
        { suite: 'sapphire', pluginId: 's_glow', hosts: ['PPRO', 'AEFT'] },
        { suite: 'continuum', pluginId: 'bcc_glow', hosts: ['PPRO', 'AEFT'] },
        { suite: 'other', pluginId: 'deep_glow_2', hosts: ['PPRO', 'AEFT'] }
      ],
      nativeFallback: {
        supported: true,
        quality: 'Close Approximation',
        label: 'AE Native Glow (ADBE Glo2) / PPRO Drop Shadow glow + stepped opacity',
        limitations: 'Premiere Pro native fallback approximates bloom using Drop Shadow + opacity flicker.'
      },
      backendOptions: ['auto', 'native', 'sapphire', 'continuum', 'other'],
      controls: ['duration', 'delay', 'intensity', 'glowIntensity', 'glowRadius', 'glowColor'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'approximate', approxReason: 'Glow halo approximated via CSS text-shadow.' },
      executionStrategy: { PPRO: 's_glow-or-dropShadow-flicker', AEFT: 's_glow-or-native-glow-flicker' }
    },
    {
      schemaVersion: 4,
      id: 'neon-pulse',
      name: 'Neon Pulse',
      category: 'loop',
      tags: ['loop', 'neon', 'glow', 'sapphire', 'continuum'],
      description: 'Continuous smooth glow intensity breathing loop (S_Glow / BCC Glow or native glow/shadow pulse).',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full'],
      phases: ['loop'],
      defaultDuration: 1.4,
      defaultEasing: 'sineInOut',
      properties: ['scale', 'glowIntensity', 'glowRadius', 'glowColor'],
      keyframes: {
        loop: {
          scale: [{ t: 0, v: 100 }, { t: 0.5, v: 103 }, { t: 1, v: 100 }],
          glowIntensity: [{ t: 0, v: 30 }, { t: 0.5, v: 100 }, { t: 1, v: 30 }],
          glowRadius: [{ t: 0, v: 10 }, { t: 0.5, v: 26 }, { t: 1, v: 10 }],
          glowColor: [{ t: 0, v: '#A855F7' }, { t: 1, v: '#A855F7' }]
        }
      },
      optionalPlugins: ['s_glow', 'bcc_glow', 'deep_glow_2'],
      pluginStrategies: [
        { suite: 'sapphire', pluginId: 's_glow', hosts: ['PPRO', 'AEFT'] },
        { suite: 'continuum', pluginId: 'bcc_glow', hosts: ['PPRO', 'AEFT'] },
        { suite: 'other', pluginId: 'deep_glow_2', hosts: ['PPRO', 'AEFT'] }
      ],
      nativeFallback: {
        supported: true,
        quality: 'Close Approximation',
        label: 'AE Native Glow (ADBE Glo2) / PPRO Drop Shadow continuous pulse',
        limitations: 'Premiere Pro native fallback approximates glow bloom via Drop Shadow intensity modulation.'
      },
      backendOptions: ['auto', 'native', 'sapphire', 'continuum', 'other'],
      controls: ['duration', 'speed', 'intensity', 'glowIntensity', 'glowRadius', 'glowColor', 'loopCount'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'approximate', approxReason: 'Neon pulse halo approximated via CSS text-shadow.' },
      executionStrategy: { PPRO: 's_glow-or-dropShadow-loop', AEFT: 's_glow-or-native-glow-loop' }
    },
    {
      schemaVersion: 4,
      id: 'power-up',
      name: 'Power Up',
      category: 'reels',
      tags: ['hype', 'glow', 'rays', 'sapphire', 'continuum', 'entrance'],
      description: 'Scale overshoot with surging glow and optional light rays (S_Rays / S_Glow / BCC Rays).',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full', 'word'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.55,
      defaultEasing: 'backOut',
      properties: ['scale', 'opacity', 'glowIntensity', 'glowRadius', 'glowColor'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 60 }, { t: 0.62, v: 118 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.25, v: 100 }, { t: 1, v: 100 }],
          glowIntensity: [{ t: 0, v: 0 }, { t: 0.58, v: 100 }, { t: 1, v: 42 }],
          glowRadius: [{ t: 0, v: 4 }, { t: 0.6, v: 28 }, { t: 1, v: 12 }],
          glowColor: [{ t: 0, v: '#FACC15' }, { t: 1, v: '#FACC15' }]
        }
      },
      optionalPlugins: ['s_glow', 's_rays', 'bcc_lightRays', 'bcc_glow'],
      pluginStrategies: [
        { suite: 'sapphire', pluginId: 's_glow', hosts: ['PPRO', 'AEFT'] },
        { suite: 'sapphire', pluginId: 's_rays', hosts: ['PPRO', 'AEFT'] },
        { suite: 'continuum', pluginId: 'bcc_lightRays', hosts: ['PPRO', 'AEFT'] },
        { suite: 'continuum', pluginId: 'bcc_glow', hosts: ['PPRO', 'AEFT'] }
      ],
      nativeFallback: {
        supported: true,
        quality: 'Partial Approximation',
        label: 'Native Scale overshoot + AE Glow / PPRO Drop Shadow',
        limitations: 'Volumetric light rays are approximated via glow intensity in native fallback.'
      },
      backendOptions: ['auto', 'native', 'sapphire', 'continuum'],
      controls: ['duration', 'delay', 'easing', 'intensity', 'scale', 'glowIntensity', 'glowRadius', 'glowColor', 'overshoot'],
      performanceCost: 'heavy',
      previewConfig: { fidelity: 'approximate', approxReason: 'Power Up glow burst approximated with CSS halo.' },
      executionStrategy: { PPRO: 'transform-plus-plugin-or-native-glow', AEFT: 'transform-plus-plugin-or-native-glow' }
    },
    {
      schemaVersion: 4,
      id: 'zoom-burst',
      name: 'Zoom Burst',
      category: 'reels',
      tags: ['hype', 'blur', 'zoom', 'entrance', 'exit'],
      description: 'Scale 250% -> 100% combined with radial zoom blur (BCC Radial Blur / Sapphire BlurMotion or Native Radial Blur).',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.42,
      defaultEasing: 'expoOut',
      properties: ['scale', 'opacity', 'radialBlur'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 250 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.3, v: 100 }, { t: 1, v: 100 }],
          radialBlur: [{ t: 0, v: 95 }, { t: 0.65, v: 24 }, { t: 1, v: 0 }]
        },
        out: {
          scale: [{ t: 0, v: 100 }, { t: 1, v: 250 }],
          opacity: [{ t: 0, v: 100 }, { t: 0.7, v: 85 }, { t: 1, v: 0 }],
          radialBlur: [{ t: 0, v: 0 }, { t: 0.35, v: 24 }, { t: 1, v: 95 }]
        }
      },
      requiredEffects: ['radialBlur'],
      hostRequiredEffects: { PPRO: ['radialBlur'], AEFT: ['radialBlur'] },
      optionalPlugins: ['bcc_radialBlur', 's_blurMotion'],
      pluginStrategies: [
        { suite: 'continuum', pluginId: 'bcc_radialBlur', hosts: ['PPRO', 'AEFT'] },
        { suite: 'sapphire', pluginId: 's_blurMotion', hosts: ['PPRO', 'AEFT'] }
      ],
      nativeFallback: {
        supported: true,
        quality: 'Close Approximation',
        label: 'Native Radial Blur + Scale 250% -> 100%'
      },
      backendOptions: ['auto', 'native', 'continuum', 'sapphire'],
      controls: ['duration', 'delay', 'easing', 'intensity', 'scale', 'blurIntensity'],
      performanceCost: 'heavy',
      previewConfig: { fidelity: 'approximate', approxReason: 'Radial zoom streaks approximated with soft blur + scale in CSS preview.' },
      executionStrategy: { PPRO: 'native-or-plugin-radial-blur', AEFT: 'native-or-plugin-radial-blur' }
    },
    {
      schemaVersion: 4,
      id: 'light-sweep',
      name: 'Light Sweep',
      category: 'cinematic',
      tags: ['cinematic', 'glow', 'highlight', 'continuum'],
      description: 'Animated specular illumination sweep moving across text (BCC Light Sweep or native Linear Wipe / highlight fallback).',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full'],
      phases: ['in', 'loop'],
      defaultDuration: 0.85,
      defaultEasing: 'sineInOut',
      properties: ['opacity', 'lightSweepPosition', 'highlightIntensity', 'glowColor'],
      keyframes: {
        'in': {
          opacity: [{ t: 0, v: 75 }, { t: 0.35, v: 100 }, { t: 1, v: 100 }],
          lightSweepPosition: [{ t: 0, v: -0.15 }, { t: 1, v: 1.15 }],
          highlightIntensity: [{ t: 0, v: 15 }, { t: 0.5, v: 100 }, { t: 1, v: 20 }],
          glowColor: [{ t: 0, v: '#E0F2FE' }, { t: 1, v: '#E0F2FE' }]
        },
        loop: {
          lightSweepPosition: [{ t: 0, v: -0.15 }, { t: 1, v: 1.15 }],
          highlightIntensity: [{ t: 0, v: 10 }, { t: 0.5, v: 100 }, { t: 1, v: 10 }],
          glowColor: [{ t: 0, v: '#E0F2FE' }, { t: 1, v: '#E0F2FE' }]
        }
      },
      optionalPlugins: ['bcc_lightSweep', 's_glint'],
      pluginStrategies: [
        { suite: 'continuum', pluginId: 'bcc_lightSweep', hosts: ['PPRO', 'AEFT'] },
        { suite: 'sapphire', pluginId: 's_glint', hosts: ['PPRO', 'AEFT'] }
      ],
      nativeFallback: {
        supported: true,
        quality: 'Partial Approximation',
        label: 'AE Native Glow / PPRO Drop Shadow highlight pulse',
        limitations: 'Traveling diagonal specular light band requires Continuum BCC Light Sweep.'
      },
      backendOptions: ['auto', 'native', 'continuum', 'sapphire'],
      controls: ['duration', 'delay', 'easing', 'glowIntensity', 'glowColor'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'approximate', approxReason: 'Traveling gradient gleam overlay in CSS preview.' },
      executionStrategy: { PPRO: 'bcc_lightSweep-or-highlight-approx', AEFT: 'bcc_lightSweep-or-native-glow' }
    },
    {
      schemaVersion: 4,
      id: 'depth-push',
      name: 'Depth Push',
      category: 'cinematic',
      tags: ['cinematic', 'blur', 'depth', 'entrance', 'exit'],
      description: 'Subtle camera depth push with optical focus rack (BCC Lens Blur / Sapphire Blur or Native Gaussian Blur).',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full', 'word', 'line'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.85,
      defaultStagger: 0.06,
      defaultWordStagger: 0.12,
      defaultEasing: 'cubicOut',
      properties: ['scale', 'blur', 'opacity'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 78 }, { t: 1, v: 100 }],
          blur: [{ t: 0, v: 26 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.75, v: 100 }, { t: 1, v: 100 }]
        },
        out: {
          scale: [{ t: 0, v: 100 }, { t: 1, v: 126 }],
          blur: [{ t: 0, v: 0 }, { t: 1, v: 26 }],
          opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }]
        }
      },
      channels: {
        transform: { startPct: 0, endPct: 1.0, ease: 'cubicOut' },
        blur: { startPct: 0, endPct: 0.92, ease: 'cubicOut', effectId: 'gaussianBlur' },
        opacity: { startPct: 0, endPct: 0.7, ease: 'sineOut' }
      },
      requiredEffects: ['gaussianBlur'],
      hostRequiredEffects: { PPRO: ['gaussianBlur'], AEFT: ['gaussianBlur'] },
      optionalPlugins: ['bcc_lensBlur', 's_blur', 'bcc_gaussianBlur'],
      pluginStrategies: [
        { suite: 'continuum', pluginId: 'bcc_lensBlur', hosts: ['PPRO', 'AEFT'] },
        { suite: 'sapphire', pluginId: 's_blur', hosts: ['PPRO', 'AEFT'] },
        { suite: 'continuum', pluginId: 'bcc_gaussianBlur', hosts: ['PPRO', 'AEFT'] }
      ],
      nativeFallback: {
        supported: true,
        quality: 'Close Approximation',
        label: 'Native Gaussian Blur + Scale + Opacity',
        limitations: 'Optical iris bokeh requires BCC Lens Blur (Very Heavy on CPU).'
      },
      backendOptions: ['auto', 'native', 'continuum', 'sapphire'],
      controls: ['duration', 'delay', 'easing', 'intensity', 'scale', 'blurIntensity', 'stagger', 'order'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'native-or-plugin-lens-blur', AEFT: 'native-or-plugin-lens-blur' }
    }
  ];

  var TREND_PRESETS = [
    {
      schemaVersion: 5, id: 'side-slam', name: 'Side Slam', category: 'slide',
      tags: ['trend', 'slide'], description: 'Kinetic-type slam from the left with a squash on impact.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['in'],
      defaultDuration: 0.55, defaultStagger: 0.08, defaultEasing: 'cubicOut',
      properties: ['opacity', 'posX', 'scaleX'],
      keyframes: { 'in': { posX: [{ t: 0, v: -320 }, { t: 0.6, v: 14 }, { t: 1, v: 0 }], scaleX: [{ t: 0, v: 118 }, { t: 0.6, v: 92 }, { t: 0.82, v: 103 }, { t: 1, v: 100 }], opacity: [{ t: 0, v: 0 }, { t: 0.2, v: 100 }, { t: 1, v: 100 }] } },
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'scale'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' }
    },
    {
      schemaVersion: 5, id: 'pendulum-drop', name: 'Pendulum Drop', category: 'bounce',
      tags: ['trend', 'bounce'], description: 'Drops in and swings to rest.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['in'],
      defaultDuration: 0.9, defaultStagger: 0.08, defaultEasing: 'sineInOut',
      properties: ['opacity', 'posY', 'rotation'],
      keyframes: { 'in': { posY: [{ t: 0, v: -120 }, { t: 0.35, v: 0 }, { t: 1, v: 0 }], rotation: [{ t: 0, v: -14 }, { t: 0.35, v: 9 }, { t: 0.6, v: -5 }, { t: 0.8, v: 2 }, { t: 1, v: 0 }], opacity: [{ t: 0, v: 0 }, { t: 0.15, v: 100 }, { t: 1, v: 100 }] } },
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'scale'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' }
    },
    {
      schemaVersion: 5, id: 'stretch-snap', name: 'Stretch Snap', category: 'bounce',
      tags: ['trend', 'bounce'], description: 'Tall stretched type that snaps to shape.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['in'],
      defaultDuration: 0.5, defaultStagger: 0.08, defaultEasing: 'cubicOut',
      properties: ['opacity', 'scaleX', 'scaleY'],
      keyframes: { 'in': { scaleX: [{ t: 0, v: 60 }, { t: 0.55, v: 108 }, { t: 1, v: 100 }], scaleY: [{ t: 0, v: 220 }, { t: 0.55, v: 90 }, { t: 1, v: 100 }], opacity: [{ t: 0, v: 0 }, { t: 0.18, v: 100 }, { t: 1, v: 100 }] } },
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'scale'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' }
    },
    {
      schemaVersion: 5, id: 'zoom-through', name: 'Zoom Through', category: 'exit',
      tags: ['trend', 'exit'], anchor: 'end', description: 'Rushes past the camera as an exit.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['out'],
      defaultDuration: 0.45, defaultStagger: 0.08, defaultEasing: 'cubicIn',
      properties: ['opacity', 'scaleX', 'scaleY'],
      keyframes: { 'out': { scaleX: [{ t: 0, v: 100 }, { t: 1, v: 280 }], scaleY: [{ t: 0, v: 100 }, { t: 1, v: 280 }], opacity: [{ t: 0, v: 100 }, { t: 0.6, v: 70 }, { t: 1, v: 0 }] } },
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'scale'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' }
    },
    {
      schemaVersion: 5, id: 'handmade-jitter', name: 'Handmade Jitter', category: 'loop',
      tags: ['trend', 'loop'], description: 'Stop-motion style stepped wobble.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['loop'],
      defaultDuration: 0.5, defaultStagger: 0.08, defaultEasing: 'linear',
      properties: ['posX', 'rotation'],
      keyframes: { 'loop': { posX: [{ t: 0, v: 0 }, { t: 0.249, v: 0 }, { t: 0.25, v: 3 }, { t: 0.499, v: 3 }, { t: 0.5, v: -2 }, { t: 0.749, v: -2 }, { t: 0.75, v: 1 }, { t: 0.999, v: 1 }, { t: 1, v: 0 }], rotation: [{ t: 0, v: 0 }, { t: 0.249, v: 0 }, { t: 0.25, v: -1.5 }, { t: 0.499, v: -1.5 }, { t: 0.5, v: 1 }, { t: 0.749, v: 1 }, { t: 0.75, v: -0.5 }, { t: 0.999, v: -0.5 }, { t: 1, v: 0 }] } },
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'scale'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' }
    },
    {
      schemaVersion: 5,
      id: 'kinetic-flash',
      name: 'Kinetic Flash',
      category: 'captions',
      tags: ['captions', 'editorial', 'flash', 'glow', 'kinetic', 'word', 'trend'],
      description: 'Per-word kinetic flash reveal (0 -> 2 -> 4 -> 6 frames at 30 FPS): soft glow & near-white flash, quick settle, optional keyword emphasis & low-opacity background word.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['word', 'character', 'line', 'full'],
      defaultScope: 'word',
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.2,
      defaultStagger: 0.04,
      defaultWordStagger: 0.18,
      defaultEasing: 'cubicOut',
      proceduralMode: 'kinetic-flash',
      proceduralDefaults: {
        flashColor: '#FFFFFF',
        flashIntensity: 90,
        glowIntensity: 90,
        glowRadius: 18,
        blurIntensity: 5,
        scaleOvershoot: 105,
        baseColor: '#FFFFFF',
        highlightColor: '#F2B33D',
        keywordScalePct: 165,
        emphasisWords: '',
        exitDuration: 0.1,
        bgWord: '',
        bgWordOpacity: 10,
        bgWordScale: 280
      },
      properties: ['opacity', 'scale', 'blur', 'glowIntensity', 'glowRadius', 'glowColor', 'color'],
      keyframes: {
        'in': {
          opacity: [{ t: 0, v: 0 }, { t: 0.3333, v: 100 }, { t: 0.6667, v: 100 }, { t: 1, v: 100 }],
          scale: [{ t: 0, v: 94 }, { t: 0.3333, v: 105 }, { t: 0.6667, v: 100 }, { t: 1, v: 100 }],
          blur: [{ t: 0, v: 5 }, { t: 0.3333, v: 2 }, { t: 0.6667, v: 0 }, { t: 1, v: 0 }],
          glowIntensity: [{ t: 0, v: 0 }, { t: 0.3333, v: 90 }, { t: 0.6667, v: 28 }, { t: 1, v: 0 }],
          glowRadius: [{ t: 0, v: 0 }, { t: 0.3333, v: 18 }, { t: 0.6667, v: 10 }, { t: 1, v: 0 }],
          glowColor: [{ t: 0, v: '#FFFFFF' }, { t: 1, v: '#FFFFFF' }],
          color: [{ t: 0, v: '#FFFFFF' }, { t: 0.3333, v: '#FFFFFF' }, { t: 0.6667, v: '#E5E7EB' }, { t: 1, v: '#FFFFFF' }]
        },
        'out': {
          opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'direction', 'stagger', 'order', 'scale', 'blurIntensity', 'glowIntensity', 'glowRadius', 'glowColor', 'baseColor', 'highlightColor', 'loopCount', 'captionTimings', 'kineticFlash'],
      performanceCost: 'lightweight',
      previewConfig: {
        fidelity: 'approximate',
        approxReason: 'Per-word glow uses CSS text-shadow in preview; Premiere Pro lacks native per-word fill color and Glow.'
      },
      executionStrategy: { PPRO: 'whole-clip-partial-or-mogrt', AEFT: 'text-animator-expression' },
      capabilities: {
        requiresWordTimestamps: false,
        supportsCaptionTimings: true,
        supportsShortClipAutoFit: true,
        supportsBackgroundWord: true
      }
    },
    {
      schemaVersion: 5,
      id: 'split-reveal',
      name: 'Split Reveal',
      category: 'cinematic',
      tags: ['titles', 'split', 'mask', 'reveal', 'trend'],
      description: 'Two halves open cleanly from the center with a subtle horizontal settle.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['full'],
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.65,
      defaultEasing: 'cubicOut',
      properties: ['cropLeft', 'cropRight', 'scaleX', 'opacity'],
      keyframes: {
        'in': {
          cropLeft: [{ t: 0, v: 50 }, { t: 1, v: 0 }],
          cropRight: [{ t: 0, v: 50 }, { t: 1, v: 0 }],
          scaleX: [{ t: 0, v: 106 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.25, v: 100 }, { t: 1, v: 100 }]
        }
      },
      requiredEffects: ['crop'],
      controls: ['duration', 'delay', 'easing', 'intensity', 'maskDirection', 'feather', 'scale'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' }
    },
    {
      schemaVersion: 5,
      id: 'line-stack',
      name: 'Line Stack',
      category: 'slide',
      tags: ['quotes', 'line', 'slide', 'alternating', 'trend'],
      description: 'Lines enter from alternating left and right sides to stack cleanly.',
      hosts: ['PPRO', 'AEFT'],
      scopes: ['line', 'word', 'full'],
      defaultScope: 'line',
      phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.55,
      defaultWordStagger: 0.14,
      defaultEasing: 'cubicOut',
      proceduralMode: 'alternating-slide',
      properties: ['posX', 'opacity'],
      keyframes: {
        'in': {
          posX: [{ t: 0, v: -120 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.35, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'stagger', 'order'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' }
    },
    {
      schemaVersion: 5,
      id: 'blink-cursor-hold',
      name: 'Blink Cursor Hold',
      category: 'kinetic',
      tags: ['tech', 'typewriter', 'cursor', 'trend'],
      description: 'Types characters cleanly, then holds with a blinking terminal cursor.',
      hosts: ['AEFT'],
      scopes: ['character', 'word', 'full'],
      defaultScope: 'character',
      phases: ['in', 'in-out'],
      defaultDuration: 0.05,
      defaultStagger: 0.06,
      defaultEasing: 'linear',
      proceduralMode: 'typewriter',
      proceduralDefaults: {
        typingSpeed: 16,
        showCursor: true,
        cursorChar: '|',
        cursorBlinkHz: 2.0,
        cursorHoldSec: 1.5
      },
      properties: ['opacity'],
      keyframes: {
        'in': { opacity: [{ t: 0, v: 0 }, { t: 1, v: 100 }] }
      },
      controls: ['typingSpeed', 'delay', 'holdDuration', 'order'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'mogrt', AEFT: 'text-animator' }
    },
    {
      schemaVersion: 5,
      id: 'word-highlight-sweep',
      name: 'Word Highlight Sweep',
      category: 'captions',
      tags: ['captions', 'highlight', 'word', 'sweep', 'trend'],
      description: 'Highlight color box sweeps across words one by one in preview; AE uses per-word highlight fill (shape-layer box requires MOGRT).',
      hosts: ['AEFT'],
      scopes: ['word'],
      defaultScope: 'word',
      phases: ['in'],
      defaultDuration: 0.28,
      defaultWordStagger: 0.26,
      defaultEasing: 'cubicOut',
      proceduralMode: 'active-word-box',
      proceduralDefaults: {
        baseColor: '#FFFFFF',
        highlightColor: '#F2B33D',
        activeScale: 104,
        inactiveOpacity: 85
      },
      properties: ['opacity', 'scale', 'color'],
      keyframes: {
        'in': {
          opacity: [{ t: 0, v: 85 }, { t: 1, v: 100 }],
          scale: [{ t: 0, v: 100 }, { t: 0.5, v: 104 }, { t: 1, v: 100 }],
          color: [{ t: 0, v: '#FFFFFF' }, { t: 0.2, v: '#F2B33D' }, { t: 1, v: '#FFFFFF' }]
        }
      },
      controls: ['duration', 'baseColor', 'highlightColor', 'opacity', 'scale', 'stagger', 'captionTimings'],
      performanceCost: 'lightweight',
      previewConfig: {
        fidelity: 'approximate',
        approxReason: 'Rounded word highlight box is drawn in preview; AE Text Animators apply per-word fill color (shape-layer box needs MOGRT).'
      },
      executionStrategy: { PPRO: 'mogrt', AEFT: 'text-animator-expression' },
      capabilities: { requiresWordTimestamps: false, supportsCaptionTimings: true, supportsShortClipAutoFit: true }
    },
    {
      schemaVersion: 5,
      id: 'number-count-up',
      name: 'Number Count-up',
      category: 'kinetic',
      tags: ['stats', 'numbers', 'counter', 'trend'],
      description: 'Rolls numeric values smoothly from 0 up to the target text value while preserving prefix, suffix, commas, and decimals.',
      hosts: ['AEFT'],
      scopes: ['full'],
      defaultScope: 'full',
      phases: ['in'],
      defaultDuration: 1.2,
      defaultEasing: 'cubicOut',
      proceduralMode: 'count-up',
      properties: ['opacity'],
      keyframes: {
        'in': { opacity: [{ t: 0, v: 0 }, { t: 0.25, v: 100 }, { t: 1, v: 100 }] }
      },
      controls: ['duration', 'delay', 'easing', 'opacity'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'mogrt', AEFT: 'source-text-expression' }
    }
  ];

  var map = {};
  var order = [];

  function registerOne(raw) {
    if (!schema) return null;
    var norm = schema.normalize(raw);
    if (!norm) return null;
    if (!map[norm.id]) order.push(norm.id);
    map[norm.id] = norm;
    return norm;
  }

  var AE_ONLY_IDS = {
    'hormozi-pop': 1,
    'karaoke-glow': 1,
    'typewriter-erase': 1,
    'reverse-typewriter': 1,
    'scramble-decode': 1,
    'wave-flow': 1,
    'podcast-split': 1,
    'blink-cursor-hold': 1,
    'word-highlight-sweep': 1,
    'number-count-up': 1
  };

  // Near-duplicate presets consolidated in default gallery views (kept registered for backwards compatibility).
  var CONSOLIDATED_DUPLICATES = {
    'slow-rise': 'slide-up',
    'soft-float': 'slide-up',
    'line-lift': 'slide-up',
    'rise': 'slide-up',
    'pop-in': 'pop-and-drop',
    'slam-bounce': 'snap-zoom',
    'flash-cut': 'strobe-pop',
    'subscribe-bounce': 'bounce-stack',
    'podcast-pop': 'spring-up',
    'fade-through-blur': 'blur-reveal',
    'stomp-slam': 'stomp',
    'glide': 'slide-right',
    'tilt-pop-right': 'tilt-pop',
    'float-loop': 'floating-bob',
    'heartbeat': 'breathing-pulse',
    'flicker-flash': 'flicker-on-off'
  };

  function initBuiltIns() {
    var i;
    for (i = 0; i < PHASE1_PRESETS.length; i++) {
      registerOne(PHASE1_PRESETS[i]);
    }
    for (i = 0; i < PHASE2_PRESETS.length; i++) {
      registerOne(PHASE2_PRESETS[i]);
    }
    for (i = 0; i < PHASE3_PRESETS.length; i++) {
      registerOne(PHASE3_PRESETS[i]);
    }
    for (i = 0; i < PHASE4_PRESETS.length; i++) {
      registerOne(PHASE4_PRESETS[i]);
    }
    var p5List = (phase5 && phase5.PHASE5_PRESETS) || [];
    for (i = 0; i < p5List.length; i++) {
      registerOne(p5List[i]);
    }
    for (i = 0; i < TREND_PRESETS.length; i++) {
      registerOne(TREND_PRESETS[i]);
    }
    var upgrades = (phase5 && phase5.LEGACY_UPGRADES) || {};
    if (global.TextMotionPresets && typeof global.TextMotionPresets.getAll === 'function') {
      var legacy = global.TextMotionPresets.getAll();
      for (i = 0; i < legacy.length; i++) {
        var legId = legacy[i].id;
        if (!map[legId]) {
          registerOne(upgrades[legId] || legacy[i]);
        }
      }
    }
    for (var aid in AE_ONLY_IDS) {
      if (Object.prototype.hasOwnProperty.call(AE_ONLY_IDS, aid) && map[aid]) {
        map[aid].aeOnly = true;
        map[aid].hosts = ['AEFT'];
      }
    }
    for (var dupId in CONSOLIDATED_DUPLICATES) {
      if (Object.prototype.hasOwnProperty.call(CONSOLIDATED_DUPLICATES, dupId) && map[dupId]) {
        map[dupId].galleryHidden = true;
        map[dupId].consolidatedInto = CONSOLIDATED_DUPLICATES[dupId];
      }
    }
  }

  function getAll(hostId) {
    if (order.length === 0) initBuiltIns();
    var out = [], i, p;
    for (i = 0; i < order.length; i++) {
      p = map[order[i]];
      if (!hostId || hostId === 'BROWSER' || !p.hosts || p.hosts.indexOf(hostId) !== -1) {
        out.push(p);
      }
    }
    return out;
  }

  function getById(id) {
    if (order.length === 0) initBuiltIns();
    return map[id] || null;
  }

  var phase5Ids = [];
  if (phase5 && phase5.PHASE5_PRESETS) {
    for (var p5i = 0; p5i < phase5.PHASE5_PRESETS.length; p5i++) {
      phase5Ids.push(phase5.PHASE5_PRESETS[p5i].id);
    }
  }

  var api = {
    PHASE1_IDS: ['pop-and-drop', 'snap-zoom', 'slow-rise', 'clean-fade-scale', 'breathing-pulse', 'floating-bob', 'soft-float'],
    PHASE2_IDS: ['blur-reveal', 'fade-through-blur', 'whip-swipe', 'mask-slide-up', 'letterbox-wipe', 'curtain-reveal', 'blue-to-white-blur-reveal'],
    PHASE3_IDS: ['word-cascade', 'letter-wave', 'hormozi-pop', 'karaoke-glow', 'random-pop', 'typewriter-erase', 'reverse-typewriter', 'scramble-decode', 'wave-flow'],
    PHASE4_IDS: ['slam-and-shake', 'glitch-hit', 'neon-flicker', 'neon-pulse', 'power-up', 'zoom-burst', 'light-sweep', 'depth-push'],
    PHASE5_IDS: phase5Ids,
    SPEC_60_MAPPING: (phase5 && phase5.SPEC_60_MAPPING) || [],
    init: initBuiltIns,
    register: registerOne,
    getAll: getAll,
    getById: getById
  };

  TM.registry = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
}(typeof window !== 'undefined' ? window : globalThis));
