(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  // Mapping from original 60-animation specification (Section 5.1) -> canonical unique preset IDs
  var SPEC_60_MAPPING = [
    { num: 1, name: 'Pop & Drop', id: 'pop-and-drop', category: 'A - Viral & Social Media' },
    { num: 2, name: 'Hormozi Pop', id: 'hormozi-pop', category: 'A - Viral & Social Media' },
    { num: 3, name: 'Snap Zoom', id: 'snap-zoom', category: 'A - Viral & Social Media' },
    { num: 4, name: 'Slam & Shake', id: 'slam-and-shake', category: 'A - Viral & Social Media' },
    { num: 5, name: 'Rubber Band', id: 'rubber-band', category: 'A - Viral & Social Media' },
    { num: 6, name: 'Jump Cut Pop', id: 'jump-cut-pop', category: 'A - Viral & Social Media' },
    { num: 7, name: 'Bounce Stack', id: 'bounce-stack', category: 'A - Viral & Social Media' },
    { num: 8, name: 'Sticker Peel', id: 'sticker-peel', category: 'A - Viral & Social Media' },
    { num: 9, name: 'Flash Cut', id: 'flash-cut', category: 'A - Viral & Social Media' },
    { num: 10, name: 'Whip Swipe', id: 'whip-swipe', category: 'A - Viral & Social Media' },

    { num: 11, name: 'Slow Rise', id: 'slow-rise', category: 'B - Cinematic & Premium' },
    { num: 12, name: 'Tracking Fade', id: 'tracking-fade', category: 'B - Cinematic & Premium' },
    { num: 13, name: 'Blur Reveal', id: 'blur-reveal', category: 'B - Cinematic & Premium' },
    { num: 14, name: 'Letterbox Wipe', id: 'letterbox-wipe', category: 'B - Cinematic & Premium' },
    { num: 15, name: 'Film Title Drift', id: 'film-title-drift', category: 'B - Cinematic & Premium' },
    { num: 16, name: 'Depth Push', id: 'depth-push', category: 'B - Cinematic & Premium' },
    { num: 17, name: 'Curtain Reveal', id: 'curtain-reveal', category: 'B - Cinematic & Premium' },
    { num: 18, name: 'Light Sweep', id: 'light-sweep', category: 'B - Cinematic & Premium' },

    { num: 19, name: 'Glitch Hit', id: 'glitch-hit', category: 'C - Impact & Glitch' },
    { num: 20, name: 'Impact Slam', id: 'impact-slam', category: 'C - Impact & Glitch' },
    { num: 21, name: 'Speed Slide', id: 'speed-slide', category: 'C - Impact & Glitch' },
    { num: 22, name: 'Flicker On/Off', id: 'flicker-on-off', category: 'C - Impact & Glitch' },
    { num: 23, name: 'Power Up', id: 'power-up', category: 'C - Impact & Glitch' },
    { num: 24, name: 'Strobe Pop', id: 'strobe-pop', category: 'C - Impact & Glitch' },
    { num: 25, name: 'Zoom Burst', id: 'zoom-burst', category: 'C - Impact & Glitch' },
    { num: 26, name: 'Stomp', id: 'stomp', category: 'C - Impact & Glitch' },

    { num: 27, name: 'Soft Float', id: 'soft-float', category: 'D - Clean & Editorial' },
    { num: 28, name: 'Karaoke Glow', id: 'karaoke-glow', category: 'D - Clean & Editorial' },
    { num: 29, name: 'Typewriter Erase', id: 'typewriter-erase', category: 'D - Clean & Editorial' },
    { num: 30, name: 'Mask Slide Up', id: 'mask-slide-up', category: 'D - Clean & Editorial' },
    { num: 31, name: 'Line Lift', id: 'line-lift', category: 'D - Clean & Editorial' },
    { num: 32, name: 'Fade Through Blur', id: 'fade-through-blur', category: 'D - Clean & Editorial' },
    { num: 33, name: 'Neon Flicker', id: 'neon-flicker', category: 'D - Clean & Editorial' },
    { num: 34, name: 'Ticker Tape', id: 'ticker-tape', category: 'D - Clean & Editorial' },
    { num: 35, name: 'Paper Trail', id: 'paper-trail', category: 'D - Clean & Editorial' },
    { num: 36, name: 'Editorial Reveal', id: 'editorial-reveal', category: 'D - Clean & Editorial' },

    { num: 37, name: 'Lower Third Slide', id: 'lower-third-slide', category: 'E - Titles & Commercial' },
    { num: 38, name: 'Box Pop', id: 'box-pop', category: 'E - Titles & Commercial' },
    { num: 39, name: 'Underline Draw', id: 'underline-draw', category: 'E - Titles & Commercial' },
    { num: 40, name: 'Clean Fade-Scale', id: 'clean-fade-scale', category: 'E - Titles & Commercial' },
    { num: 41, name: 'Callout Pop', id: 'callout-pop', category: 'E - Titles & Commercial' },
    { num: 42, name: 'Subscribe Bounce', id: 'subscribe-bounce', category: 'E - Titles & Commercial' },
    { num: 43, name: 'Chapter Title Wipe', id: 'chapter-title-wipe', category: 'E - Titles & Commercial' },

    { num: 44, name: 'Flip Up', id: 'flip-up', category: 'F - 3D & Perspective' },
    { num: 45, name: 'Flashcard Flip', id: 'flashcard-flip', category: 'F - 3D & Perspective' },
    { num: 46, name: 'Cube Turn', id: 'cube-turn', category: 'F - 3D & Perspective' },
    { num: 47, name: 'Spin Pop', id: 'spin-pop', category: 'F - 3D & Perspective' },
    { num: 48, name: 'Tilt Swing', id: 'tilt-swing', category: 'F - 3D & Perspective' },

    { num: 49, name: 'Word Cascade', id: 'word-cascade', category: 'G - Kinetic Typography' },
    { num: 50, name: 'Letter Wave', id: 'letter-wave', category: 'G - Kinetic Typography' },
    { num: 51, name: 'Scramble Decode', id: 'scramble-decode', category: 'G - Kinetic Typography' },
    { num: 52, name: 'Random Pop', id: 'random-pop', category: 'G - Kinetic Typography' },
    { num: 53, name: 'Reverse Typewriter', id: 'reverse-typewriter', category: 'G - Kinetic Typography' },

    { num: 54, name: 'Breathing Pulse', id: 'breathing-pulse', category: 'H - Continuous & Looping' },
    { num: 55, name: 'Floating Bob', id: 'floating-bob', category: 'H - Continuous & Looping' },
    { num: 56, name: 'Wiggle Jelly', id: 'wiggle-jelly', category: 'H - Continuous & Looping' },
    { num: 57, name: 'Neon Pulse', id: 'neon-pulse', category: 'H - Continuous & Looping' },
    { num: 58, name: 'Shake Alert', id: 'shake-alert', category: 'H - Continuous & Looping' },
    { num: 59, name: 'Wave Flow', id: 'wave-flow', category: 'H - Continuous & Looping' },
    { num: 60, name: 'Spin Idle', id: 'spin-idle', category: 'H - Continuous & Looping' }
  ];

  // Missing 30 definitions from 60-spec (Sections 5.1, 5.3, 5.4) + 10 Section 5.2 Signature variants
  // (apple-blur, bullet-train, feather-wipe, squash-pop upgrade legacy IDs cleanly in place without duplication)
  var PHASE5_PRESETS = [
    // --- Category A ---
    {
      schemaVersion: 5, id: 'rubber-band', name: 'Rubber Band', category: 'reels',
      tags: ['reels', 'bounce', 'kinetic', 'entrance', 'exit'],
      description: 'Non-uniform horizontal & vertical squash-and-stretch snap with natural settling.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'character', 'word', 'line'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.58, defaultStagger: 0.04, defaultWordStagger: 0.09, defaultEasing: 'cubicOut',
      properties: ['scaleX', 'scaleY', 'opacity'],
      keyframes: {
        'in': {
          scaleX: [{ t: 0, v: 65 }, { t: 0.3, v: 128 }, { t: 0.5, v: 86 }, { t: 0.72, v: 108 }, { t: 1, v: 100 }],
          scaleY: [{ t: 0, v: 135 }, { t: 0.3, v: 74 }, { t: 0.5, v: 115 }, { t: 0.72, v: 94 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.25, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'intensity', 'scale', 'stagger', 'order'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Non-uniform Scale Width/Height keyframes' }
    },
    {
      schemaVersion: 5, id: 'jump-cut-pop', name: 'Jump Cut Pop', category: 'reels',
      tags: ['reels', 'kinetic', 'captions', 'entrance'],
      description: 'Snappy stepped horizontal position jump combined with punch scale pop.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.24, defaultStagger: 0.05, defaultWordStagger: 0.08, defaultEasing: 'linear',
      properties: ['posX', 'scale', 'opacity'],
      keyframes: {
        'in': {
          posX: [{ t: 0, v: -64 }, { t: 0.38, v: -64 }, { t: 0.42, v: 14 }, { t: 0.72, v: 14 }, { t: 0.76, v: 0 }, { t: 1, v: 0 }],
          scale: [{ t: 0, v: 86 }, { t: 0.38, v: 86 }, { t: 0.42, v: 110 }, { t: 0.75, v: 104 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.15, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'intensity', 'distance', 'scale', 'direction'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Stepped Position & Scale keyframes' }
    },
    {
      schemaVersion: 5, id: 'bounce-stack', name: 'Bounce Stack', category: 'reels',
      tags: ['reels', 'bounce', 'word', 'entrance', 'captions'],
      description: 'Staggered line-by-line upward stacking entrance with crisp overshoot bounce.',
      hosts: ['PPRO', 'AEFT'], scopes: ['line', 'word', 'full'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.46, defaultStagger: 0.12, defaultWordStagger: 0.14, defaultEasing: 'backOut',
      properties: ['posY', 'scale', 'opacity'],
      keyframes: {
        'in': {
          posY: [{ t: 0, v: 74 }, { t: 0.72, v: -8 }, { t: 1, v: 0 }],
          scale: [{ t: 0, v: 88 }, { t: 0.72, v: 105 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.35, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'overshoot', 'stagger', 'order'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Native AE Line Text Animator / PPRO MOGRT-Whole Clip' }
    },
    {
      schemaVersion: 5, id: 'sticker-peel', name: 'Sticker Peel', category: 'reels',
      tags: ['reels', 'bounce', 'shadow', 'entrance', 'exit'],
      description: 'Peel-on entrance with rotation tilt, lift scale, and animated Drop Shadow depth.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.48, defaultStagger: 0.06, defaultEasing: 'backOut',
      properties: ['posY', 'scale', 'rotation', 'opacity', 'shadowOpacity', 'shadowDistance', 'shadowSoftness'],
      keyframes: {
        'in': {
          posY: [{ t: 0, v: -36 }, { t: 1, v: 0 }],
          scale: [{ t: 0, v: 82 }, { t: 0.65, v: 108 }, { t: 1, v: 100 }],
          rotation: [{ t: 0, v: -12 }, { t: 0.7, v: 3 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.3, v: 100 }, { t: 1, v: 100 }],
          shadowOpacity: [{ t: 0, v: 65 }, { t: 1, v: 35 }],
          shadowDistance: [{ t: 0, v: 26 }, { t: 1, v: 8 }],
          shadowSoftness: [{ t: 0, v: 28 }, { t: 1, v: 10 }]
        }
      },
      requiredEffects: ['dropShadow'], hostRequiredEffects: { PPRO: ['dropShadow'], AEFT: ['dropShadow'] },
      controls: ['duration', 'delay', 'easing', 'intensity', 'rotation', 'distance', 'scale', 'shadow'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'approximate', approxReason: 'Shadow depth lift rendered via CSS drop-shadow.' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Native Transform + Drop Shadow keyframes' }
    },
    {
      schemaVersion: 5, id: 'flash-cut', name: 'Flash Cut', category: 'reels',
      tags: ['reels', 'kinetic', 'glitch', 'entrance'],
      description: 'Brief text-local flash reveal with crisp scale snap (never flashes underlying video).',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in'],
      defaultDuration: 0.22, defaultEasing: 'cubicOut',
      properties: ['scale', 'opacity'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 114 }, { t: 0.5, v: 98 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.25, v: 100 }, { t: 0.45, v: 22 }, { t: 0.7, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'intensity', 'scale'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Text-local Opacity + Scale keyframes' }
    },

    // --- Category B ---
    {
      schemaVersion: 5, id: 'tracking-fade', name: 'Tracking Fade', category: 'cinematic',
      tags: ['cinematic', 'typography', 'entrance', 'exit'],
      description: 'Expanding or tightening character tracking fade (AE native Text Tracking Animator; PPRO Scale Width + Opacity approximation).',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'character', 'word', 'line'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.75, defaultStagger: 0.03, defaultEasing: 'cubicOut',
      properties: ['tracking', 'opacity', 'scaleX'],
      keyframes: {
        'in': {
          tracking: [{ t: 0, v: 90 }, { t: 1, v: 0 }],
          scaleX: [{ t: 0, v: 108 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.68, v: 100 }, { t: 1, v: 100 }]
        },
        out: {
          tracking: [{ t: 0, v: 0 }, { t: 1, v: 90 }],
          scaleX: [{ t: 0, v: 100 }, { t: 1, v: 108 }],
          opacity: [{ t: 0, v: 100 }, { t: 1, v: 0 }]
        }
      },
      channels: {
        tracking: { startPct: 0, endPct: 1.0, ease: 'cubicOut' },
        opacity: { startPct: 0, endPct: 0.72, ease: 'sineOut' }
      },
      controls: ['duration', 'delay', 'easing', 'intensity', 'tracking', 'opacity'],
      performanceCost: 'lightweight',
      previewConfig: { fidelity: 'approximate', approxReason: 'PPRO approximates tracking via horizontal scale; AE animates genuine glyph letter-spacing.' },
      nativeFallback: {
        supported: true,
        quality: 'Partial Approximation',
        label: 'AE Text Tracking Animator / PPRO Scale Width approx',
        limitations: 'Premiere Pro lacks native ComponentParam keyframing on Source Text tracking; Scale Width + Opacity approximates expansion.'
      }
    },
    {
      schemaVersion: 5, id: 'film-title-drift', name: 'Film Title Drift', category: 'cinematic',
      tags: ['cinematic', 'typography', 'entrance', 'exit'],
      description: 'Slow theatrical push drift from 94% -> 104% scale with subtle opacity dissolve In & Out.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word', 'line'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 1.4, defaultEasing: 'sineInOut',
      properties: ['scale', 'tracking', 'opacity'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 94 }, { t: 1, v: 100 }],
          tracking: [{ t: 0, v: -6 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.4, v: 100 }, { t: 1, v: 100 }]
        },
        out: {
          scale: [{ t: 0, v: 100 }, { t: 1, v: 106 }],
          tracking: [{ t: 0, v: 0 }, { t: 1, v: 10 }],
          opacity: [{ t: 0, v: 100 }, { t: 0.6, v: 100 }, { t: 1, v: 0 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'scale', 'tracking', 'opacity'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Slow Scale + Opacity dissolve' }
    },

    // --- Category C ---
    {
      schemaVersion: 5, id: 'impact-slam', name: 'Impact Slam', category: 'glitch',
      tags: ['hype', 'impact', 'shake', 'entrance', 'sapphire'],
      description: 'Fast downward impact slam with vertical compression squash and decaying camera shake.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in'],
      defaultDuration: 0.52, defaultEasing: 'expoOut',
      properties: ['posY', 'scaleX', 'scaleY', 'opacity', 'shakeIntensity', 'shakeFrequency'],
      keyframes: {
        'in': {
          posY: [{ t: 0, v: -130 }, { t: 0.28, v: 6 }, { t: 0.4, v: 0 }, { t: 1, v: 0 }],
          scaleX: [{ t: 0, v: 90 }, { t: 0.28, v: 118 }, { t: 0.45, v: 98 }, { t: 1, v: 100 }],
          scaleY: [{ t: 0, v: 115 }, { t: 0.28, v: 76 }, { t: 0.45, v: 104 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.14, v: 100 }, { t: 1, v: 100 }],
          shakeIntensity: [{ t: 0, v: 0 }, { t: 0.28, v: 95 }, { t: 0.65, v: 30 }, { t: 1, v: 0 }],
          shakeFrequency: [{ t: 0, v: 20 }, { t: 1, v: 20 }]
        }
      },
      optionalPlugins: ['s_shake'],
      pluginStrategies: [{ suite: 'sapphire', pluginId: 's_shake', hosts: ['PPRO', 'AEFT'] }],
      nativeFallback: { supported: true, quality: 'Close Approximation', label: 'Seeded impact shake + Y squash keyframes' },
      backendOptions: ['auto', 'native', 'sapphire'],
      controls: ['duration', 'delay', 'intensity', 'distance', 'shakeIntensity', 'shakeFrequency', 'seed'],
      performanceCost: 'moderate', previewConfig: { fidelity: 'approximate', approxReason: 'Impact shake waveform rendered via evaluator.' }
    },
    {
      schemaVersion: 5, id: 'speed-slide', name: 'Speed Slide', category: 'glitch',
      tags: ['hype', 'kinetic', 'entrance', 'exit'],
      description: 'High-velocity horizontal entrance with exponential deceleration and subtle follow-through settle.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.34, defaultEasing: 'expoOut',
      properties: ['posX', 'skewX', 'opacity'],
      keyframes: {
        'in': {
          posX: [{ t: 0, v: -440 }, { t: 1, v: 0 }],
          skewX: [{ t: 0, v: -12 }, { t: 0.65, v: 2 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.28, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'direction'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Exponential horizontal Position keyframes' }
    },
    {
      schemaVersion: 5, id: 'flicker-on-off', name: 'Flicker On/Off', category: 'glitch',
      tags: ['glitch', 'hype', 'entrance', 'exit'],
      description: 'Stepped signal ignition flicker with crisp opacity dropouts (native or Sapphire S_Flicker).',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.5, defaultEasing: 'linear',
      properties: ['opacity', 'flickerIntensity'],
      keyframes: {
        'in': {
          opacity: [
            { t: 0, v: 0 }, { t: 0.14, v: 95 }, { t: 0.26, v: 12 }, { t: 0.4, v: 100 },
            { t: 0.56, v: 18 }, { t: 0.72, v: 92 }, { t: 0.85, v: 48 }, { t: 1, v: 100 }
          ],
          flickerIntensity: [{ t: 0, v: 85 }, { t: 1, v: 0 }]
        }
      },
      optionalPlugins: ['s_flicker'],
      pluginStrategies: [{ suite: 'sapphire', pluginId: 's_flicker', hosts: ['PPRO', 'AEFT'] }],
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Stepped Opacity keyframes' },
      backendOptions: ['auto', 'native', 'sapphire'],
      controls: ['duration', 'delay', 'intensity', 'opacity', 'seed'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' }
    },
    {
      schemaVersion: 5, id: 'strobe-pop', name: 'Strobe Pop', category: 'glitch',
      tags: ['hype', 'reels', 'entrance'],
      description: 'Photosensitivity-conscious text-local pulse with controlled intensity dips and crisp punch scale.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in'],
      defaultDuration: 0.36, defaultEasing: 'cubicOut',
      properties: ['scale', 'opacity'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 88 }, { t: 0.4, v: 108 }, { t: 0.7, v: 98 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.25, v: 100 }, { t: 0.52, v: 60 }, { t: 0.78, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'intensity', 'scale', 'opacity'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Controlled text-local Scale + Opacity pulse' }
    },
    {
      schemaVersion: 5, id: 'stomp', name: 'Stomp', category: 'glitch',
      tags: ['hype', 'impact', 'bounce', 'entrance'],
      description: 'Heavy broadcast stomp: 230% -> 88% compression rebound settling to exact resting size.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.35, defaultStagger: 0.08, defaultEasing: 'expoOut',
      properties: ['scale', 'posY', 'opacity'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 230 }, { t: 0.48, v: 88 }, { t: 0.74, v: 105 }, { t: 1, v: 100 }],
          posY: [{ t: 0, v: -26 }, { t: 0.5, v: 4 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.18, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'intensity', 'scale', 'distance'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Scale overshoot + Y settle keyframes' }
    },

    // --- Category D ---
    {
      schemaVersion: 5, id: 'line-lift', name: 'Line Lift', category: 'aesthetic',
      tags: ['aesthetic', 'typography', 'entrance', 'exit'],
      description: 'Sequential line-by-line smooth vertical lift with refined opacity reveal.',
      hosts: ['PPRO', 'AEFT'], scopes: ['line', 'word', 'character', 'full'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.48, defaultStagger: 0.16, defaultWordStagger: 0.16, defaultEasing: 'cubicOut',
      properties: ['posY', 'opacity'],
      keyframes: {
        'in': {
          posY: [{ t: 0, v: 36 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.75, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'distance', 'stagger', 'order'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'AE Line Text Animator / PPRO MOGRT or Whole Graphic' }
    },
    {
      schemaVersion: 5, id: 'ticker-tape', name: 'Ticker Tape', category: 'aesthetic',
      tags: ['loop', 'corporate', 'kinetic', 'aesthetic'],
      description: 'Constant-speed horizontal news ticker loop across the composition frame.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['loop'],
      defaultDuration: 2.8, defaultEasing: 'linear',
      properties: ['posX'],
      keyframes: {
        loop: {
          posX: [{ t: 0, v: 420 }, { t: 1, v: -420 }]
        }
      },
      controls: ['duration', 'speed', 'distance', 'direction', 'loopCount'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Linear constant-velocity Position X loop' }
    },
    {
      schemaVersion: 5, id: 'paper-trail', name: 'Paper Trail', category: 'aesthetic',
      tags: ['aesthetic', 'entrance', 'exit', 'typography'],
      description: 'Crisp card/paper settle combining horizontal drift, subtle tilt recovery, and opacity.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.62, defaultEasing: 'cubicOut',
      properties: ['posX', 'posY', 'rotation', 'opacity'],
      keyframes: {
        'in': {
          posX: [{ t: 0, v: -80 }, { t: 0.75, v: 5 }, { t: 1, v: 0 }],
          posY: [{ t: 0, v: 18 }, { t: 1, v: 0 }],
          rotation: [{ t: 0, v: -6 }, { t: 0.75, v: 1 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.55, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'rotation', 'direction'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Native Position + Rotation + Opacity keyframes' }
    },
    {
      schemaVersion: 5, id: 'editorial-reveal', name: 'Editorial Reveal', category: 'aesthetic',
      tags: ['aesthetic', 'mask', 'cinematic', 'typography', 'entrance'],
      description: 'Magazine-style feathered directional crop wipe paired with gentle upward typography rise.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.65, defaultEasing: 'cubicOut',
      properties: ['cropLeft', 'cropFeather', 'posY', 'opacity'],
      keyframes: {
        'in': {
          cropLeft: [{ t: 0, v: 100 }, { t: 1, v: 0 }],
          cropFeather: [{ t: 0, v: 32 }, { t: 1, v: 32 }],
          posY: [{ t: 0, v: 22 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.6, v: 100 }, { t: 1, v: 100 }]
        }
      },
      requiredEffects: ['crop'], hostRequiredEffects: { PPRO: ['crop'], AEFT: ['nativeMask'] },
      controls: ['duration', 'delay', 'easing', 'distance', 'feather', 'maskDirection'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Feathered Crop / AE Mask reveal' }
    },

    // --- Category E ---
    {
      schemaVersion: 5, id: 'lower-third-slide', name: 'Lower Third Slide', category: 'corporate',
      tags: ['corporate', 'mask', 'entrance', 'exit'],
      description: 'Masked broadcast lower-third slide reveal (wipe + directional settle; MOGRT optional for animated background plate).',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.58, defaultEasing: 'quartOut',
      properties: ['cropRight', 'cropFeather', 'posX', 'opacity'],
      keyframes: {
        'in': {
          cropRight: [{ t: 0, v: 100 }, { t: 1, v: 0 }],
          cropFeather: [{ t: 0, v: 8 }, { t: 1, v: 8 }],
          posX: [{ t: 0, v: -44 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.35, v: 100 }, { t: 1, v: 100 }]
        }
      },
      requiredEffects: ['crop'], hostRequiredEffects: { PPRO: ['crop'], AEFT: ['nativeMask'] },
      controls: ['duration', 'delay', 'easing', 'distance', 'feather', 'direction'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'approximate', approxReason: 'Lower-third reveal shown on text; dedicated plate requires AE shape/MOGRT.' },
      nativeFallback: { supported: true, quality: 'Close Approximation', label: 'Native Crop Wipe + X Slide on text layer' }
    },
    {
      schemaVersion: 5, id: 'box-pop', name: 'Box Pop', category: 'corporate',
      tags: ['corporate', 'captions', 'bounce', 'entrance', 'exit'],
      description: 'Crisp title & caption box pop (Scale 45% -> 112% -> 98% -> 100%) with rapid reveal.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.44, defaultStagger: 0.08, defaultEasing: 'backOut',
      properties: ['scale', 'opacity'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 45 }, { t: 0.62, v: 112 }, { t: 0.84, v: 98 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.25, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'intensity', 'scale', 'overshoot', 'stagger'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Scale overshoot + Opacity keyframes' }
    },
    {
      schemaVersion: 5, id: 'underline-draw', name: 'Underline Draw', category: 'corporate',
      tags: ['corporate', 'mask', 'typography', 'entrance'],
      description: 'Left-to-right directional wipe draw paired with subtle typography lift (Linear Wipe).',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.55, defaultEasing: 'cubicOut',
      properties: ['wipeCompletion', 'wipeAngle', 'wipeFeather', 'posY', 'opacity'],
      keyframes: {
        'in': {
          wipeCompletion: [{ t: 0, v: 100 }, { t: 1, v: 0 }],
          wipeAngle: [{ t: 0, v: 270 }, { t: 1, v: 270 }],
          wipeFeather: [{ t: 0, v: 8 }, { t: 1, v: 8 }],
          posY: [{ t: 0, v: 12 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 40 }, { t: 0.35, v: 100 }, { t: 1, v: 100 }]
        }
      },
      requiredEffects: ['linearWipe'], hostRequiredEffects: { PPRO: ['linearWipe'], AEFT: ['linearWipe'] },
      controls: ['duration', 'delay', 'easing', 'distance', 'feather'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Native Linear Wipe + Y rise' }
    },
    {
      schemaVersion: 5, id: 'callout-pop', name: 'Callout Pop', category: 'corporate',
      tags: ['corporate', 'bounce', 'entrance', 'exit'],
      description: 'Pop overshoot with staggered delayed opacity reveal tailored for callouts and lower badges.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.48, defaultEasing: 'backOut',
      properties: ['scale', 'opacity', 'posY'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 55 }, { t: 0.65, v: 116 }, { t: 0.86, v: 97 }, { t: 1, v: 100 }],
          posY: [{ t: 0, v: 18 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.4, v: 100 }, { t: 1, v: 100 }]
        }
      },
      channels: {
        transform: { startPct: 0, endPct: 0.88, ease: 'backOut' },
        opacity: { startPct: 0.15, endPct: 0.85, ease: 'cubicOut' }
      },
      controls: ['duration', 'delay', 'easing', 'intensity', 'scale', 'distance', 'overshoot'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Staggered Scale + Opacity channels' }
    },
    {
      schemaVersion: 5, id: 'subscribe-bounce', name: 'Subscribe Bounce', category: 'corporate',
      tags: ['corporate', 'reels', 'bounce', 'entrance', 'captions'],
      description: 'Friendly vertical CTA spring bounce ideal for subscribe banners and end-screen prompts.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.62, defaultEasing: 'springOut',
      properties: ['posY', 'scale', 'opacity'],
      keyframes: {
        'in': {
          posY: [{ t: 0, v: 64 }, { t: 0.65, v: -8 }, { t: 1, v: 0 }],
          scale: [{ t: 0, v: 78 }, { t: 0.65, v: 108 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.3, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'distance', 'scale', 'springStrength', 'damping'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Spring-eased Y + Scale keyframes' }
    },
    {
      schemaVersion: 5, id: 'chapter-title-wipe', name: 'Chapter Title Wipe', category: 'corporate',
      tags: ['corporate', 'cinematic', 'mask', 'entrance', 'exit'],
      description: 'Clean broadcast directional Linear Wipe reveal for section titles and chapters.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.56, defaultEasing: 'cubicInOut',
      properties: ['wipeCompletion', 'wipeAngle', 'wipeFeather', 'posX'],
      keyframes: {
        'in': {
          wipeCompletion: [{ t: 0, v: 100 }, { t: 1, v: 0 }],
          wipeAngle: [{ t: 0, v: 270 }, { t: 1, v: 270 }],
          wipeFeather: [{ t: 0, v: 14 }, { t: 1, v: 14 }],
          posX: [{ t: 0, v: -16 }, { t: 1, v: 0 }]
        }
      },
      requiredEffects: ['linearWipe'], hostRequiredEffects: { PPRO: ['linearWipe'], AEFT: ['linearWipe'] },
      controls: ['duration', 'delay', 'easing', 'distance', 'feather'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Native Linear Wipe + subtle Position X' }
    },

    // --- Category F (3D & Perspective) ---
    {
      schemaVersion: 5, id: 'flip-up', name: 'Flip Up', category: 'kinetic',
      tags: ['kinetic', 'entrance', 'exit', '3d'],
      description: 'Simulated 3D vertical-axis tilt flip using native Basic 3D effect (-82° -> 0°).',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.52, defaultEasing: 'backOut',
      properties: ['tilt3d', 'opacity'],
      keyframes: {
        'in': {
          tilt3d: [{ t: 0, v: -82 }, { t: 0.72, v: 6 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.35, v: 100 }, { t: 1, v: 100 }]
        }
      },
      requiredEffects: ['basic3d'], hostRequiredEffects: { PPRO: ['basic3d'], AEFT: ['basic3d'] },
      controls: ['duration', 'delay', 'easing', 'rotation', 'overshoot'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'approximate', approxReason: 'Simulated 3D perspective Tilt via CSS rotateX().' },
      executionStrategy: { PPRO: 'basic3d-tilt (simulated-3d)', AEFT: 'basic3d-tilt' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Native Basic 3D Tilt effect' }
    },
    {
      schemaVersion: 5, id: 'flashcard-flip', name: 'Flashcard Flip', category: 'kinetic',
      tags: ['kinetic', 'entrance', 'exit', '3d'],
      description: 'Simulated 3D horizontal swivel flip via Basic 3D (-88° -> 0°).',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.5, defaultEasing: 'backOut',
      properties: ['swivel3d', 'opacity'],
      keyframes: {
        'in': {
          swivel3d: [{ t: 0, v: -88 }, { t: 0.72, v: 8 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.35, v: 100 }, { t: 1, v: 100 }]
        }
      },
      requiredEffects: ['basic3d'], hostRequiredEffects: { PPRO: ['basic3d'], AEFT: ['basic3d'] },
      controls: ['duration', 'delay', 'easing', 'rotation', 'overshoot'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'approximate', approxReason: 'Simulated 3D Swivel via CSS rotateY().' },
      executionStrategy: { PPRO: 'basic3d-swivel (simulated-3d)', AEFT: 'basic3d-swivel' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Native Basic 3D Swivel effect' }
    },
    {
      schemaVersion: 5, id: 'cube-turn', name: 'Cube Turn', category: 'kinetic',
      tags: ['kinetic', 'cinematic', 'entrance', 'exit', '3d'],
      description: 'Simulated 3D cube rotation combining Basic 3D Swivel and lateral movement.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.56, defaultEasing: 'cubicOut',
      properties: ['swivel3d', 'posX', 'scale', 'opacity'],
      keyframes: {
        'in': {
          swivel3d: [{ t: 0, v: 75 }, { t: 1, v: 0 }],
          posX: [{ t: 0, v: 110 }, { t: 1, v: 0 }],
          scale: [{ t: 0, v: 86 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.4, v: 100 }, { t: 1, v: 100 }]
        }
      },
      requiredEffects: ['basic3d'], hostRequiredEffects: { PPRO: ['basic3d'], AEFT: ['basic3d'] },
      controls: ['duration', 'delay', 'easing', 'distance', 'rotation', 'direction'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'approximate', approxReason: 'Simulated 3D Cube Turn via Basic 3D effect (not true extruded 3D geometry).' },
      executionStrategy: { PPRO: 'basic3d-simulated', AEFT: 'basic3d-simulated' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Native Basic 3D Swivel + Position X' }
    },
    {
      schemaVersion: 5, id: 'spin-pop', name: 'Spin Pop', category: 'kinetic',
      tags: ['kinetic', 'bounce', 'reels', 'entrance'],
      description: '2D spin entrance (-180° -> +8° -> 0°) paired with scale pop overshoot and opacity.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.5, defaultStagger: 0.06, defaultEasing: 'backOut',
      properties: ['rotation', 'scale', 'opacity'],
      keyframes: {
        'in': {
          rotation: [{ t: 0, v: -180 }, { t: 0.72, v: 8 }, { t: 1, v: 0 }],
          scale: [{ t: 0, v: 15 }, { t: 0.65, v: 114 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.3, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'rotation', 'scale', 'overshoot'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Rotation + Scale + Opacity keyframes' }
    },
    {
      schemaVersion: 5, id: 'tilt-swing', name: 'Tilt Swing', category: 'kinetic',
      tags: ['kinetic', 'bounce', 'entrance'],
      description: 'Damped pendulum tilt motion (-22° -> +12° -> -6° -> +2° -> 0°) settling cleanly at rest.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'word'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.78, defaultEasing: 'sineInOut',
      properties: ['rotation', 'scale', 'opacity'],
      keyframes: {
        'in': {
          rotation: [{ t: 0, v: -22 }, { t: 0.3, v: 12 }, { t: 0.58, v: -6 }, { t: 0.82, v: 2 }, { t: 1, v: 0 }],
          scale: [{ t: 0, v: 92 }, { t: 0.35, v: 102 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.25, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'easing', 'rotation', 'intensity'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Damped oscillatory Rotation keyframes' }
    },

    // --- Category H (Continuous & Looping) ---
    {
      schemaVersion: 5, id: 'wiggle-jelly', name: 'Wiggle Jelly', category: 'loop',
      tags: ['loop', 'bounce', 'kinetic'],
      description: 'Playful alternating tilt and inverse X/Y squash loop that returns cleanly to 100/100 at cycle boundaries.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['loop'],
      defaultDuration: 1.2, defaultEasing: 'sineInOut',
      properties: ['rotation', 'scaleX', 'scaleY'],
      keyframes: {
        loop: {
          rotation: [{ t: 0, v: 0 }, { t: 0.25, v: -4 }, { t: 0.75, v: 4 }, { t: 1, v: 0 }],
          scaleX: [{ t: 0, v: 100 }, { t: 0.25, v: 106 }, { t: 0.5, v: 100 }, { t: 0.75, v: 95 }, { t: 1, v: 100 }],
          scaleY: [{ t: 0, v: 100 }, { t: 0.25, v: 95 }, { t: 0.5, v: 100 }, { t: 0.75, v: 106 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'speed', 'intensity', 'rotation', 'scale', 'loopCount'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Seamless periodic Rotation + Non-uniform Scale loop' }
    },
    {
      schemaVersion: 5, id: 'shake-alert', name: 'Shake Alert', category: 'loop',
      tags: ['loop', 'glitch', 'hype', 'sapphire'],
      description: 'Continuous seeded random alert shake loop (Sapphire S_Shake or seeded Position/Rotation keyframes).',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['loop'],
      defaultDuration: 1.0, defaultEasing: 'linear',
      properties: ['shakeIntensity', 'shakeFrequency'],
      keyframes: {
        loop: {
          shakeIntensity: [{ t: 0, v: 55 }, { t: 0.5, v: 55 }, { t: 1, v: 55 }],
          shakeFrequency: [{ t: 0, v: 20 }, { t: 1, v: 20 }]
        }
      },
      optionalPlugins: ['s_shake'],
      pluginStrategies: [{ suite: 'sapphire', pluginId: 's_shake', hosts: ['PPRO', 'AEFT'] }],
      nativeFallback: { supported: true, quality: 'Close Approximation', label: 'Seeded Position X/Y + Rotation shake keyframes' },
      backendOptions: ['auto', 'native', 'sapphire'],
      controls: ['duration', 'speed', 'shakeIntensity', 'shakeFrequency', 'seed', 'loopCount'],
      performanceCost: 'moderate', previewConfig: { fidelity: 'approximate', approxReason: 'Evaluated from deterministic seeded waveform.' }
    },
    {
      schemaVersion: 5, id: 'spin-idle', name: 'Spin Idle', category: 'loop',
      tags: ['loop', 'kinetic'],
      description: 'Continuous constant-velocity 360° idle spin loop.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['loop'],
      defaultDuration: 4.0, defaultEasing: 'linear',
      properties: ['rotation'],
      keyframes: {
        loop: {
          rotation: [{ t: 0, v: 0 }, { t: 1, v: 360 }]
        }
      },
      controls: ['duration', 'speed', 'rotation', 'loopCount'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Linear 0° -> 360° Rotation loop' }
    },

    // --- Section 5.2 Signature Variants (6 New; 4 existing legacy IDs upgraded below in LEGACY_UPGRADES) ---
    {
      schemaVersion: 5, id: 'spring-up', name: 'Spring Up', category: 'bounce',
      tags: ['bounce', 'entrance', 'exit', 'typography', 'cinematic'],
      description: 'Vertical +60 px rise with natural spring overshoot (Scale 90% -> 105% -> 100%) and configurable stiffness/damping.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'character', 'word', 'line'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.58, defaultStagger: 0.04, defaultWordStagger: 0.09, defaultEasing: 'springOut',
      properties: ['posY', 'scale', 'opacity'],
      keyframes: {
        'in': {
          posY: [{ t: 0, v: 60 }, { t: 0.65, v: -5 }, { t: 1, v: 0 }],
          scale: [{ t: 0, v: 90 }, { t: 0.65, v: 105 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.45, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'delay', 'distance', 'scale', 'springStrength', 'damping', 'stagger', 'order'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Adaptive Spring-sampled Position Y + Scale' }
    },
    {
      schemaVersion: 5, id: 'rgb-glitch', name: 'RGB Glitch', category: 'glitch',
      tags: ['glitch', 'hype', 'continuum', 'entrance'],
      description: 'Chromatic RGB channel split + horizontal digital glitch bursts (BCC Video Glitch; native fallback applies displacement & flicker without false RGB claims).',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.45, defaultEasing: 'linear',
      properties: ['opacity', 'glitchIntensity', 'rgbSeparation', 'distortionAmount'],
      keyframes: {
        'in': {
          opacity: [{ t: 0, v: 0 }, { t: 0.16, v: 100 }, { t: 0.34, v: 20 }, { t: 0.52, v: 100 }, { t: 0.72, v: 42 }, { t: 1, v: 100 }],
          glitchIntensity: [{ t: 0, v: 100 }, { t: 0.5, v: 70 }, { t: 1, v: 0 }],
          rgbSeparation: [{ t: 0, v: 110 }, { t: 0.55, v: 45 }, { t: 1, v: 0 }],
          distortionAmount: [{ t: 0, v: 75 }, { t: 1, v: 0 }]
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
        label: 'Seeded horizontal displacement + digital opacity flicker (NO RGB split)',
        limitations: 'True RGB channel separation requires BCC Video Glitch or Glitchify; native fallback disables simulated RGB split.'
      },
      backendOptions: ['auto', 'native', 'continuum', 'sapphire', 'other'],
      controls: ['duration', 'delay', 'glitchIntensity', 'rgbSeparation', 'distortionAmount', 'seed'],
      performanceCost: 'heavy',
      previewConfig: { fidelity: 'approximate', approxReason: 'RGB split rendered in preview ONLY when plugin backend is active.' }
    },
    {
      schemaVersion: 5, id: 'podcast-split', name: 'Podcast Split', category: 'captions',
      tags: ['captions', 'word', 'reels', 'typography'],
      description: 'Readable sequential word reveal with active-word scale & highlight emphasis and real caption timestamp support.',
      hosts: ['PPRO', 'AEFT'], scopes: ['word', 'character'], phases: ['in', 'in-out'],
      defaultDuration: 0.22, defaultStagger: 0.16, defaultWordStagger: 0.18, defaultEasing: 'cubicOut',
      proceduralMode: 'active-word',
      proceduralDefaults: { baseColor: '#E5E7EB', highlightColor: '#38BDF8', inactiveOpacity: 72, activeScale: 110, strokeWidth: 2, glowIntensity: 0 },
      properties: ['scale', 'opacity', 'color'],
      keyframes: {
        'in': {
          scale: [{ t: 0, v: 94 }, { t: 0.5, v: 110 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 72 }, { t: 0.4, v: 100 }, { t: 1, v: 100 }]
        }
      },
      controls: ['duration', 'baseColor', 'highlightColor', 'scale', 'strokeWidth', 'stagger'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' },
      executionStrategy: { PPRO: 'mogrt-or-multiclip', AEFT: 'text-animator-selector' },
      capabilities: { requiresWordTimestamps: false, supportsCaptionTimings: true, supportsShortClipAutoFit: true }
    },
    {
      schemaVersion: 5, id: 'ink-bleed', name: 'Ink Bleed', category: 'cinematic',
      tags: ['cinematic', 'blur', 'aesthetic', 'entrance'],
      description: 'Organic ink edge expansion with Turbulent Displace + Gaussian Blur dissipation into crisp text.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.75, defaultEasing: 'cubicOut',
      properties: ['blur', 'distortionAmount', 'scale', 'opacity'],
      keyframes: {
        'in': {
          blur: [{ t: 0, v: 18 }, { t: 0.65, v: 5 }, { t: 1, v: 0 }],
          distortionAmount: [{ t: 0, v: 36 }, { t: 1, v: 0 }],
          scale: [{ t: 0, v: 94 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.7, v: 100 }, { t: 1, v: 100 }]
        }
      },
      channels: {
        blur: { startPct: 0, endPct: 0.9, ease: 'cubicOut', effectId: 'gaussianBlur' },
        distortion: { startPct: 0, endPct: 1.0, ease: 'cubicOut', effectId: 'turbulentDisplace' },
        opacity: { startPct: 0, endPct: 0.7, ease: 'sineOut' }
      },
      requiredEffects: ['gaussianBlur', 'turbulentDisplace'],
      hostRequiredEffects: { PPRO: ['gaussianBlur', 'turbulentDisplace'], AEFT: ['gaussianBlur', 'turbulentDisplace'] },
      optionalPlugins: ['s_blur', 's_distort'],
      pluginStrategies: [{ suite: 'sapphire', pluginId: 's_distort', hosts: ['PPRO', 'AEFT'] }],
      controls: ['duration', 'delay', 'easing', 'blurIntensity', 'distortionAmount', 'scale'],
      performanceCost: 'heavy', previewConfig: { fidelity: 'approximate', approxReason: 'Organic edge turbulence approximated via Gaussian blur + subtle skew in preview.' },
      nativeFallback: { supported: true, quality: 'Close Approximation', label: 'Native Gaussian Blur + Turbulent Displace' }
    },
    {
      schemaVersion: 5, id: 'chatgpt-color-flow', name: 'ChatGPT Color Flow', category: 'typography',
      tags: ['typography', 'cinematic', 'premium', 'entrance'],
      description: 'Multi-stop glowing spectrum reveal (#2563EB -> #38BDF8 -> #A78BFA -> #E0E7FF -> #FFFFFF) with upward rise & blur dissipation.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'character', 'word', 'line'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.68, defaultStagger: 0.04, defaultWordStagger: 0.095, defaultEasing: 'cubicOut',
      properties: ['posY', 'blur', 'opacity', 'color'],
      keyframes: {
        'in': {
          posY: [{ t: 0, v: 32 }, { t: 0.5, v: 7 }, { t: 1, v: 0 }],
          blur: [{ t: 0, v: 18 }, { t: 0.5, v: 5 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.45, v: 80 }, { t: 0.72, v: 100 }, { t: 1, v: 100 }],
          color: [
            { t: 0, v: '#2563EB' },
            { t: 0.25, v: '#38BDF8' },
            { t: 0.5, v: '#A78BFA' },
            { t: 0.75, v: '#E0E7FF' },
            { t: 1, v: '#FFFFFF' }
          ]
        }
      },
      channels: {
        transform: { startPct: 0, endPct: 0.85, ease: 'cubicOut' },
        blur: { startPct: 0, endPct: 0.9, ease: 'cubicOut', effectId: 'gaussianBlur' },
        opacity: { startPct: 0, endPct: 0.65, ease: 'sineOut' },
        color: { startPct: 0, endPct: 1.0, ease: 'linear', effectId: 'textAnimator' }
      },
      requiredEffects: ['gaussianBlur'],
      hostRequiredEffects: { PPRO: ['gaussianBlur'], AEFT: ['textAnimator'] },
      optionalPlugins: ['s_blur', 'bcc_gaussianBlur'],
      pluginStrategies: [
        { suite: 'sapphire', pluginId: 's_blur', hosts: ['PPRO', 'AEFT'] },
        { suite: 'continuum', pluginId: 'bcc_gaussianBlur', hosts: ['PPRO', 'AEFT'] }
      ],
      nativeFallback: {
        supported: true,
        quality: 'Partial Approximation',
        label: 'AE Native Text Fill Animator / PPRO Whole-Graphic Blur + Motion (+ Tint approx)',
        limitations: 'Per-character animated multi-stop fill is native ONLY in After Effects Text Animators or an AE-authored MOGRT; Premiere Pro applies whole-graphic motion/blur.'
      },
      controls: ['duration', 'delay', 'easing', 'startColor', 'endColor', 'blurIntensity', 'distance', 'stagger', 'order'],
      performanceCost: 'moderate',
      previewConfig: { fidelity: 'approximate', approxReason: 'True per-unit fill gradient sweep supported via AE Text Animator; whole-graphic fallback on PPRO.' }
    },
    {
      schemaVersion: 5, id: 'liquid-text-reveal', name: 'Liquid Text Reveal', category: 'cinematic',
      tags: ['cinematic', 'aesthetic', 'entrance'],
      description: 'Fluid liquid settle combining Turbulent Displace reduction with smooth upward rise and optional Displacer Pro integration.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.72, defaultEasing: 'sineOut',
      properties: ['distortionAmount', 'posY', 'opacity'],
      keyframes: {
        'in': {
          distortionAmount: [{ t: 0, v: 65 }, { t: 0.6, v: 18 }, { t: 1, v: 0 }],
          posY: [{ t: 0, v: 28 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.65, v: 100 }, { t: 1, v: 100 }]
        }
      },
      requiredEffects: ['turbulentDisplace'],
      hostRequiredEffects: { PPRO: ['turbulentDisplace'], AEFT: ['turbulentDisplace'] },
      optionalPlugins: ['displacer_pro', 's_distort'],
      pluginStrategies: [
        { suite: 'other', pluginId: 'displacer_pro', hosts: ['PPRO', 'AEFT'] },
        { suite: 'sapphire', pluginId: 's_distort', hosts: ['PPRO', 'AEFT'] }
      ],
      nativeFallback: { supported: true, quality: 'Close Approximation', label: 'Native Turbulent Displace + Position Y' },
      backendOptions: ['auto', 'native', 'other', 'sapphire'],
      controls: ['duration', 'delay', 'easing', 'distortionAmount', 'distance'],
      performanceCost: 'moderate', previewConfig: { fidelity: 'approximate', approxReason: 'Liquid displacement rendered via smooth skew approximation in CSS preview.' }
    }
  ];

  // In-place Section 5.2 upgrades for existing legacy preset IDs (preserves IDs, prevents duplicate entries)
  var LEGACY_UPGRADES = {
    'apple-blur': {
      schemaVersion: 5, id: 'apple-blur', name: 'Apple Blur', category: 'cinematic',
      tags: ['cinematic', 'blur', 'entrance', 'exit', 'typography', 'premium'],
      description: 'Soft +30 px rise, Blur 20 -> 0, Opacity 0% -> 100% with exponential deceleration (35 ms char / 90 ms word stagger).',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'character', 'word', 'line'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.65, defaultStagger: 0.035, defaultWordStagger: 0.09, defaultEasing: 'expoOut',
      properties: ['posY', 'blur', 'opacity'],
      keyframes: {
        'in': {
          posY: [{ t: 0, v: 30 }, { t: 1, v: 0 }],
          blur: [{ t: 0, v: 20 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.72, v: 100 }, { t: 1, v: 100 }]
        }
      },
      channels: {
        transform: { startPct: 0, endPct: 0.88, ease: 'expoOut' },
        blur: { startPct: 0, endPct: 0.94, ease: 'expoOut', effectId: 'gaussianBlur' },
        opacity: { startPct: 0, endPct: 0.68, ease: 'cubicOut' }
      },
      requiredEffects: ['gaussianBlur'], hostRequiredEffects: { PPRO: ['gaussianBlur'], AEFT: ['gaussianBlur'] },
      optionalPlugins: ['s_blur', 'bcc_gaussianBlur'],
      pluginStrategies: [{ suite: 'sapphire', pluginId: 's_blur', hosts: ['PPRO', 'AEFT'] }, { suite: 'continuum', pluginId: 'bcc_gaussianBlur', hosts: ['PPRO', 'AEFT'] }],
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Native Gaussian Blur + Position Y + Opacity' },
      controls: ['duration', 'delay', 'easing', 'distance', 'blurIntensity', 'stagger', 'order'],
      performanceCost: 'moderate', previewConfig: { fidelity: 'exact' }
    },
    'bullet-train': {
      schemaVersion: 5, id: 'bullet-train', name: 'Bullet Train', category: 'kinetic',
      tags: ['kinetic', 'blur', 'reels', 'entrance', 'exit'],
      description: 'Rapid horizontal entrance with Directional Blur, horizontal stretch compression, and crisp expo deceleration.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.32, defaultEasing: 'expoOut',
      properties: ['posX', 'dirBlurLength', 'dirBlurAngle', 'scaleX', 'scaleY', 'opacity'],
      keyframes: {
        'in': {
          posX: [{ t: 0, v: -360 }, { t: 1, v: 0 }],
          dirBlurLength: [{ t: 0, v: 90 }, { t: 0.65, v: 16 }, { t: 1, v: 0 }],
          dirBlurAngle: [{ t: 0, v: 90 }, { t: 1, v: 90 }],
          scaleX: [{ t: 0, v: 112 }, { t: 0.72, v: 97 }, { t: 1, v: 100 }],
          scaleY: [{ t: 0, v: 94 }, { t: 0.72, v: 102 }, { t: 1, v: 100 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.25, v: 100 }, { t: 1, v: 100 }]
        }
      },
      requiredEffects: ['directionalBlur'], hostRequiredEffects: { PPRO: ['directionalBlur'], AEFT: ['directionalBlur'] },
      optionalPlugins: ['s_blurDirectional', 'bcc_directionalBlur'],
      pluginStrategies: [{ suite: 'sapphire', pluginId: 's_blurDirectional', hosts: ['PPRO', 'AEFT'] }, { suite: 'continuum', pluginId: 'bcc_directionalBlur', hosts: ['PPRO', 'AEFT'] }],
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Native Directional Blur + Non-uniform Scale + Position X' },
      controls: ['duration', 'delay', 'easing', 'distance', 'blurIntensity', 'blurAngle', 'direction'],
      performanceCost: 'moderate', previewConfig: { fidelity: 'approximate', approxReason: 'Directional motion streak approximated in CSS preview.' }
    },
    'feather-wipe': {
      schemaVersion: 5, id: 'feather-wipe', name: 'Feather Wipe', category: 'cinematic',
      tags: ['cinematic', 'mask', 'blur', 'entrance', 'exit'],
      description: 'Soft feathered Linear Wipe reveal paired with gentle directional glide and independent opacity easing.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.7, defaultEasing: 'sineInOut',
      properties: ['wipeCompletion', 'wipeAngle', 'wipeFeather', 'posX', 'opacity'],
      keyframes: {
        'in': {
          wipeCompletion: [{ t: 0, v: 100 }, { t: 1, v: 0 }],
          wipeAngle: [{ t: 0, v: 270 }, { t: 1, v: 270 }],
          wipeFeather: [{ t: 0, v: 52 }, { t: 1, v: 52 }],
          posX: [{ t: 0, v: -24 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.6, v: 100 }, { t: 1, v: 100 }]
        }
      },
      requiredEffects: ['linearWipe'], hostRequiredEffects: { PPRO: ['linearWipe'], AEFT: ['linearWipe'] },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Native Feathered Linear Wipe + Position X' },
      controls: ['duration', 'delay', 'easing', 'distance', 'feather', 'direction'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' }
    },
    'squash-pop': {
      schemaVersion: 5, id: 'squash-pop', name: 'Squash Pop', category: 'bounce',
      tags: ['bounce', 'reels', 'kinetic', 'entrance'],
      description: 'Elastic cartoon squash-and-stretch entrance (Scale X 130% -> 90% -> 100%, Scale Y 65% -> 115% -> 100%) preserving resting 100/100 ratio.',
      hosts: ['PPRO', 'AEFT'], scopes: ['full', 'character', 'word'], phases: ['in', 'out', 'in-out'],
      defaultDuration: 0.65, defaultStagger: 0.04, defaultEasing: 'elasticOut',
      properties: ['scaleX', 'scaleY', 'posY', 'opacity'],
      keyframes: {
        'in': {
          scaleX: [{ t: 0, v: 130 }, { t: 0.42, v: 90 }, { t: 0.72, v: 105 }, { t: 1, v: 100 }],
          scaleY: [{ t: 0, v: 65 }, { t: 0.42, v: 115 }, { t: 0.72, v: 96 }, { t: 1, v: 100 }],
          posY: [{ t: 0, v: 46 }, { t: 0.55, v: -6 }, { t: 1, v: 0 }],
          opacity: [{ t: 0, v: 0 }, { t: 0.25, v: 100 }, { t: 1, v: 100 }]
        }
      },
      nativeFallback: { supported: true, quality: 'Equivalent', label: 'Non-uniform Scale Width/Height keyframes' },
      controls: ['duration', 'delay', 'easing', 'intensity', 'distance', 'scale', 'overshoot'],
      performanceCost: 'lightweight', previewConfig: { fidelity: 'exact' }
    }
  };

  var api = {
    SPEC_60_MAPPING: SPEC_60_MAPPING,
    PHASE5_PRESETS: PHASE5_PRESETS,
    LEGACY_UPGRADES: LEGACY_UPGRADES
  };

  TM.phase5Library = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
}(typeof window !== 'undefined' ? window : globalThis));
