(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};
  function safeReq(p) {
    try { return (typeof module !== 'undefined' && module.exports && typeof require === 'function') ? require(p) : null; } catch (e) { return null; }
  }
  var registry = TM.registry || safeReq('./animation-registry.js');

  function getReg() {
    return registry || TM.registry || safeReq('./animation-registry.js');
  }

  // Exact authored travel direction of legacy presets (screen-space travel convention):
  //   up: (0, -1), down: (0, +1), left: (-1, 0), right: (+1, 0)
  // For entrance: start = -d * L, end = (0, 0).
  // For exit:     start = (0, 0), end = +d * L.
  var AUTHORED_DIRECTIONS = {
    'slide-up': 'up',
    'slide-down': 'down',
    'slide-left': 'left',
    'slide-right': 'right',
    'slow-rise': 'up',
    'soft-float': 'up',
    'rise': 'up',
    'glide': 'right',
    'fly-up-out': 'up',
    'slide-down-out': 'down',
    'line-lift': 'up',
    'speed-slide': 'right',
    'paper-trail': 'right',
    'mask-slide-up': 'up',
    'whip-swipe': 'right',
    'bullet-train': 'right',
    'feather-wipe': 'right',
    'lower-third-slide': 'right',
    'word-cascade': 'up',
    'ticker-tape': 'left',
    'jump-cut-pop': 'right',
    'cube-turn': 'right',
    'hinge-up': 'up',
    'hop-in': 'up',
    'podcast-pop': 'up',
    '3d-tilt': 'up',
    'tilt-pop': 'left',
    'tilt-pop-right': 'right',
    'stomp-slam': 'up',
    'float-loop': 'up',
    'floating-bob': 'up',
    'wave-flow': 'up'
  };

  // Curated animation families covering all 108 runtime presets.
  // Original registry entries are NEVER deleted or mutated.
  var FAMILY_DEFS = [
    // --- A. Consolidated directional & related families ---
    {
      familyId: 'slide',
      label: 'Slide',
      defaultVariantId: 'slide-up',
      variantIds: ['slide-up', 'slide-down', 'slide-left', 'slide-right', 'slow-rise', 'soft-float', 'rise', 'glide'],
      variantLabels: {
        'slide-up': 'Standard',
        'slide-down': 'Standard',
        'slide-left': 'Standard',
        'slide-right': 'Standard',
        'slow-rise': 'Slow Rise',
        'soft-float': 'Soft Float',
        'rise': 'Rise',
        'glide': 'Glide'
      },
      // Separate style variants shown in the Style dropdown (directional variants map via Direction buttons).
      styleVariantIds: ['slide-up', 'slow-rise', 'soft-float', 'rise', 'glide'],
      directionVariantMap: {
        up: 'slide-up',
        down: 'slide-down',
        left: 'slide-left',
        right: 'slide-right'
      },
      controlType: 'direction',
      controlOptions: ['up', 'down', 'left', 'right'],
      defaultDirection: 'up',
      searchAliases: ['slide', 'slide up', 'slide down', 'slide left', 'slide right', 'slow rise', 'soft float', 'rise', 'glide', 'move']
    },
    {
      familyId: 'slide-out',
      label: 'Slide Out',
      defaultVariantId: 'fly-up-out',
      variantIds: ['fly-up-out', 'slide-down-out'],
      variantLabels: {
        'fly-up-out': 'Fly Up Out',
        'slide-down-out': 'Drop Out'
      },
      styleVariantIds: ['fly-up-out', 'slide-down-out'],
      directionVariantMap: {
        up: 'fly-up-out',
        down: 'slide-down-out'
      },
      controlType: 'direction',
      controlOptions: ['up', 'down', 'left', 'right'],
      defaultDirection: 'up',
      searchAliases: ['slide out', 'fly up out', 'drop out', 'slide down out', 'exit slide']
    },
    {
      familyId: 'tilt-pop',
      label: 'Tilt Pop',
      defaultVariantId: 'tilt-pop',
      variantIds: ['tilt-pop', 'tilt-pop-right'],
      variantLabels: {
        'tilt-pop': 'Tilt Left',
        'tilt-pop-right': 'Tilt Right'
      },
      directionVariantMap: {
        left: 'tilt-pop',
        right: 'tilt-pop-right'
      },
      controlType: 'tilt',
      controlOptions: ['left', 'right'],
      defaultDirection: 'left',
      searchAliases: ['tilt pop', 'tilt left', 'tilt right', 'tilt-pop-right']
    },
    {
      familyId: 'blur-reveal',
      label: 'Blur Reveal',
      defaultVariantId: 'blur-reveal',
      variantIds: ['blur-reveal', 'fade-through-blur'],
      variantLabels: {
        'blur-reveal': 'Standard',
        'fade-through-blur': 'Soft Fade'
      },
      styleVariantIds: ['blur-reveal', 'fade-through-blur'],
      controlType: 'none',
      searchAliases: ['blur', 'blur reveal', 'blur fade', 'fade through blur']
    },
    {
      familyId: 'pop-and-drop',
      label: 'Pop & Drop',
      defaultVariantId: 'pop-and-drop',
      variantIds: ['pop-and-drop', 'pop-in'],
      variantLabels: {
        'pop-and-drop': 'Pop & Drop',
        'pop-in': 'Pop In'
      },
      styleVariantIds: ['pop-and-drop', 'pop-in'],
      controlType: 'scale-mode',
      controlOptions: ['grow', 'shrink'],
      defaultScaleMode: 'grow',
      searchAliases: ['pop', 'pop and drop', 'pop in', 'pop-in']
    },
    {
      familyId: 'snap-zoom',
      label: 'Snap Zoom',
      defaultVariantId: 'snap-zoom',
      variantIds: ['snap-zoom', 'slam-bounce'],
      variantLabels: {
        'snap-zoom': 'Standard',
        'slam-bounce': 'Impact Bounce'
      },
      styleVariantIds: ['snap-zoom', 'slam-bounce'],
      controlType: 'scale-mode',
      controlOptions: ['shrink', 'grow'],
      defaultScaleMode: 'shrink',
      searchAliases: ['snap zoom', 'slam bounce', 'zoom slam']
    },
    {
      familyId: 'stomp',
      label: 'Stomp',
      defaultVariantId: 'stomp',
      variantIds: ['stomp', 'stomp-slam'],
      variantLabels: {
        'stomp': 'Standard',
        'stomp-slam': 'Slam'
      },
      styleVariantIds: ['stomp', 'stomp-slam'],
      controlType: 'none',
      searchAliases: ['stomp', 'stomp slam']
    },
    {
      familyId: 'bounce-stack',
      label: 'Bounce Stack',
      defaultVariantId: 'bounce-stack',
      variantIds: ['bounce-stack', 'subscribe-bounce'],
      variantLabels: {
        'bounce-stack': 'Stack',
        'subscribe-bounce': 'Subscribe'
      },
      styleVariantIds: ['bounce-stack', 'subscribe-bounce'],
      controlType: 'none',
      searchAliases: ['bounce stack', 'subscribe bounce', 'sub bounce']
    },
    {
      familyId: 'spring-up',
      label: 'Spring',
      defaultVariantId: 'spring-up',
      variantIds: ['spring-up', 'podcast-pop'],
      variantLabels: {
        'spring-up': 'Standard',
        'podcast-pop': 'Podcast Pop'
      },
      styleVariantIds: ['spring-up', 'podcast-pop'],
      controlType: 'direction',
      controlOptions: ['up', 'down', 'left', 'right'],
      defaultDirection: 'up',
      searchAliases: ['spring', 'spring up', 'podcast pop']
    },
    {
      familyId: 'floating-bob',
      label: 'Float',
      defaultVariantId: 'floating-bob',
      variantIds: ['floating-bob', 'float-loop'],
      variantLabels: {
        'floating-bob': 'Float',
        'float-loop': 'Yo-Yo'
      },
      styleVariantIds: ['floating-bob', 'float-loop'],
      controlType: 'axis',
      controlOptions: ['y', 'x'],
      defaultAxis: 'y',
      searchAliases: ['float', 'floating bob', 'yo-yo float', 'float loop']
    },
    {
      familyId: 'breathing-pulse',
      label: 'Breath Pulse',
      defaultVariantId: 'breathing-pulse',
      variantIds: ['breathing-pulse', 'heartbeat'],
      variantLabels: {
        'breathing-pulse': 'Breath',
        'heartbeat': 'Heartbeat'
      },
      styleVariantIds: ['breathing-pulse', 'heartbeat'],
      controlType: 'none',
      searchAliases: ['breath pulse', 'breathing pulse', 'heartbeat', 'pulse']
    },
    {
      familyId: 'flicker',
      label: 'Flicker',
      defaultVariantId: 'flicker-on-off',
      variantIds: ['flicker-on-off', 'flicker-flash'],
      variantLabels: {
        'flicker-on-off': 'Cut',
        'flicker-flash': 'Flash'
      },
      styleVariantIds: ['flicker-on-off', 'flicker-flash'],
      controlType: 'none',
      searchAliases: ['flicker', 'flicker cut', 'flicker flash', 'flicker on off']
    },
    {
      familyId: 'flash',
      label: 'Flash',
      defaultVariantId: 'strobe-pop',
      variantIds: ['strobe-pop', 'flash-cut'],
      variantLabels: {
        'strobe-pop': 'Strobe Pop',
        'flash-cut': 'Flash Cut'
      },
      styleVariantIds: ['strobe-pop', 'flash-cut'],
      controlType: 'none',
      searchAliases: ['flash', 'strobe pop', 'flash cut']
    },
    {
      familyId: 'center-wipe',
      label: 'Center Wipe',
      defaultVariantId: 'letterbox-wipe',
      variantIds: ['letterbox-wipe', 'curtain-reveal'],
      variantLabels: {
        'letterbox-wipe': 'Vertical (Letterbox)',
        'curtain-reveal': 'Horizontal (Curtain)'
      },
      styleVariantIds: ['letterbox-wipe', 'curtain-reveal'],
      controlType: 'mask-wipe',
      controlOptions: ['center', 'top', 'bottom', 'left', 'right'],
      defaultMaskDirection: 'center',
      searchAliases: ['center wipe', 'letterbox', 'letterbox wipe', 'curtain', 'curtain reveal', 'wipe']
    },

    // --- B. Direction-capable movement presets ---
    { familyId: 'line-lift', label: 'Line Lift', defaultVariantId: 'line-lift', variantIds: ['line-lift'], controlType: 'direction', controlOptions: ['up', 'down', 'left', 'right'], defaultDirection: 'up' },
    { familyId: 'speed-slide', label: 'Speed Slide', defaultVariantId: 'speed-slide', variantIds: ['speed-slide'], controlType: 'direction', controlOptions: ['up', 'down', 'left', 'right'], defaultDirection: 'right' },
    { familyId: 'side-slam', label: 'Side Slam', defaultVariantId: 'side-slam', variantIds: ['side-slam'], controlType: 'direction', controlOptions: ['left', 'right'], defaultDirection: 'right' },
    { familyId: 'film-title-drift', label: 'Film Drift', defaultVariantId: 'film-title-drift', variantIds: ['film-title-drift'], controlType: 'none' },
    { familyId: 'paper-trail', label: 'Paper Trail', defaultVariantId: 'paper-trail', variantIds: ['paper-trail'], controlType: 'direction', controlOptions: ['up', 'down', 'left', 'right'], defaultDirection: 'right' },
    { familyId: 'mask-slide-up', label: 'Mask Slide', defaultVariantId: 'mask-slide-up', variantIds: ['mask-slide-up'], controlType: 'direction', controlOptions: ['up', 'down', 'left', 'right'], defaultDirection: 'up', searchAliases: ['mask rise', 'mask slide', 'mask slide up'] },
    { familyId: 'whip-swipe', label: 'Whip Swipe', defaultVariantId: 'whip-swipe', variantIds: ['whip-swipe'], controlType: 'direction', controlOptions: ['up', 'down', 'left', 'right'], defaultDirection: 'right' },
    { familyId: 'bullet-train', label: 'Bullet Train', defaultVariantId: 'bullet-train', variantIds: ['bullet-train'], controlType: 'direction', controlOptions: ['left', 'right'], defaultDirection: 'right' },
    { familyId: 'feather-wipe', label: 'Feather Wipe', defaultVariantId: 'feather-wipe', variantIds: ['feather-wipe'], controlType: 'direction', controlOptions: ['up', 'down', 'left', 'right'], defaultDirection: 'right' },
    { familyId: 'lower-third-slide', label: 'Lower Third', defaultVariantId: 'lower-third-slide', variantIds: ['lower-third-slide'], controlType: 'direction', controlOptions: ['left', 'right'], defaultDirection: 'right' },
    { familyId: 'chapter-title-wipe', label: 'Chapter Wipe', defaultVariantId: 'chapter-title-wipe', variantIds: ['chapter-title-wipe'], controlType: 'none' },
    { familyId: 'editorial-reveal', label: 'Editorial', defaultVariantId: 'editorial-reveal', variantIds: ['editorial-reveal'], controlType: 'none' },
    { familyId: 'liquid-text-reveal', label: 'Liquid Rise', defaultVariantId: 'liquid-text-reveal', variantIds: ['liquid-text-reveal'], controlType: 'none' },

    // --- C. Scale, impact and shape ---
    { familyId: 'clean-fade-scale', label: 'Fade Scale', defaultVariantId: 'clean-fade-scale', variantIds: ['clean-fade-scale'], controlType: 'scale-mode', controlOptions: ['grow', 'shrink'], defaultScaleMode: 'grow' },
    { familyId: 'focus-pull', label: 'Focus Pull', defaultVariantId: 'focus-pull', variantIds: ['focus-pull'], controlType: 'scale-mode', controlOptions: ['grow', 'shrink'], defaultScaleMode: 'shrink' },
    { familyId: 'fade-out', label: 'Fade Out', defaultVariantId: 'fade-out', variantIds: ['fade-out'], controlType: 'none' },
    { familyId: 'scale-out', label: 'Scale Out', defaultVariantId: 'scale-out', variantIds: ['scale-out'], controlType: 'scale-mode', controlOptions: ['shrink', 'grow'], defaultScaleMode: 'shrink' },
    { familyId: 'collapse-out', label: 'Collapse Out', defaultVariantId: 'collapse-out', variantIds: ['collapse-out'], controlType: 'none' },
    { familyId: 'zoom-through', label: 'Zoom Through', defaultVariantId: 'zoom-through', variantIds: ['zoom-through'], controlType: 'none' },
    { familyId: 'depth-push', label: 'Depth Push', defaultVariantId: 'depth-push', variantIds: ['depth-push'], controlType: 'scale-mode', controlOptions: ['grow', 'shrink'], defaultScaleMode: 'grow' },
    { familyId: 'zoom-burst', label: 'Zoom Burst', defaultVariantId: 'zoom-burst', variantIds: ['zoom-burst'], controlType: 'none' },
    { familyId: 'hop-in', label: 'Hop In', defaultVariantId: 'hop-in', variantIds: ['hop-in'], controlType: 'none' },
    { familyId: 'punch', label: 'Punch', defaultVariantId: 'punch', variantIds: ['punch'], controlType: 'none' },
    { familyId: 'squash-pop', label: 'Squash Pop', defaultVariantId: 'squash-pop', variantIds: ['squash-pop'], controlType: 'none' },
    { familyId: 'rubber-band', label: 'Rubber Band', defaultVariantId: 'rubber-band', variantIds: ['rubber-band'], controlType: 'none' },
    { familyId: 'jump-cut-pop', label: 'Jump Cut Pop', defaultVariantId: 'jump-cut-pop', variantIds: ['jump-cut-pop'], controlType: 'none' },
    { familyId: 'box-pop', label: 'Box Pop', defaultVariantId: 'box-pop', variantIds: ['box-pop'], controlType: 'none' },
    { familyId: 'callout-pop', label: 'Callout Pop', defaultVariantId: 'callout-pop', variantIds: ['callout-pop'], controlType: 'none' },
    { familyId: 'impact-slam', label: 'Impact Slam', defaultVariantId: 'impact-slam', variantIds: ['impact-slam'], controlType: 'none' },
    { familyId: 'slam-and-shake', label: 'Slam & Shake', defaultVariantId: 'slam-and-shake', variantIds: ['slam-and-shake'], controlType: 'none' },
    { familyId: 'power-up', label: 'Power Up', defaultVariantId: 'power-up', variantIds: ['power-up'], controlType: 'none' },
    { familyId: 'stretch-snap', label: 'Stretch Snap', defaultVariantId: 'stretch-snap', variantIds: ['stretch-snap'], controlType: 'none' },
    { familyId: 'pendulum-drop', label: 'Pendulum', defaultVariantId: 'pendulum-drop', variantIds: ['pendulum-drop'], controlType: 'none' },
    { familyId: 'hinge-up', label: 'Hinge Up', defaultVariantId: 'hinge-up', variantIds: ['hinge-up'], controlType: 'none' },

    // --- D. 3D and rotational ---
    { familyId: '3d-tilt', label: '3D Tilt', defaultVariantId: '3d-tilt', variantIds: ['3d-tilt'], controlType: 'tilt', controlOptions: ['left', 'right'], defaultDirection: 'left' },
    { familyId: 'flip-up', label: 'Flip', defaultVariantId: 'flip-up', variantIds: ['flip-up'], controlType: 'none', searchAliases: ['flip up', 'flip'] },
    { familyId: 'flashcard-flip', label: 'Card Flip', defaultVariantId: 'flashcard-flip', variantIds: ['flashcard-flip'], controlType: 'none' },
    { familyId: 'cube-turn', label: 'Cube Turn', defaultVariantId: 'cube-turn', variantIds: ['cube-turn'], controlType: 'direction', controlOptions: ['left', 'right'], defaultDirection: 'right' },
    { familyId: 'spin-pop', label: 'Spin Pop', defaultVariantId: 'spin-pop', variantIds: ['spin-pop'], controlType: 'spin', controlOptions: ['cw', 'ccw'], defaultDirection: 'cw' },
    { familyId: 'tilt-swing', label: 'Tilt Swing', defaultVariantId: 'tilt-swing', variantIds: ['tilt-swing'], controlType: 'tilt', controlOptions: ['left', 'right'], defaultDirection: 'left' },
    { familyId: 'spin-idle', label: 'Spin Idle', defaultVariantId: 'spin-idle', variantIds: ['spin-idle'], controlType: 'spin', controlOptions: ['cw', 'ccw'], defaultDirection: 'cw' },
    { familyId: 'sticker-peel', label: 'Sticker Peel', defaultVariantId: 'sticker-peel', variantIds: ['sticker-peel'], controlType: 'none' },

    // --- E. Text, kinetic typography and captions ---
    { familyId: 'word-cascade', label: 'Word Cascade', defaultVariantId: 'word-cascade', variantIds: ['word-cascade'], controlType: 'direction', controlOptions: ['up', 'down', 'left', 'right'], defaultDirection: 'up' },
    { familyId: 'letter-wave', label: 'Letter Wave', defaultVariantId: 'letter-wave', variantIds: ['letter-wave'], controlType: 'none' },
    { familyId: 'hormozi-pop', label: 'Creator Pop', defaultVariantId: 'hormozi-pop', variantIds: ['hormozi-pop'], controlType: 'none', searchAliases: ['hormozi', 'hormozi pop', 'creator pop'] },
    { familyId: 'karaoke-glow', label: 'Karaoke Glow', defaultVariantId: 'karaoke-glow', variantIds: ['karaoke-glow'], controlType: 'none' },
    { familyId: 'random-pop', label: 'Random Pop', defaultVariantId: 'random-pop', variantIds: ['random-pop'], controlType: 'none' },
    { familyId: 'typewriter-erase', label: 'Typewriter', defaultVariantId: 'typewriter-erase', variantIds: ['typewriter-erase'], controlType: 'none' },
    { familyId: 'reverse-typewriter', label: 'Type Erase', defaultVariantId: 'reverse-typewriter', variantIds: ['reverse-typewriter'], controlType: 'none' },
    { familyId: 'scramble-decode', label: 'Scramble', defaultVariantId: 'scramble-decode', variantIds: ['scramble-decode'], controlType: 'none' },
    { familyId: 'wave-flow', label: 'Wave Flow', defaultVariantId: 'wave-flow', variantIds: ['wave-flow'], controlType: 'direction', controlOptions: ['up', 'down', 'left', 'right'], defaultDirection: 'up' },
    { familyId: 'podcast-split', label: 'Pod Split', defaultVariantId: 'podcast-split', variantIds: ['podcast-split'], controlType: 'none' },
    { familyId: 'kinetic-flash', label: 'Kinetic Flash', defaultVariantId: 'kinetic-flash', variantIds: ['kinetic-flash'], controlType: 'none' },
    { familyId: 'split-reveal', label: 'Split Reveal', defaultVariantId: 'split-reveal', variantIds: ['split-reveal'], controlType: 'none' },
    { familyId: 'line-stack', label: 'Line Stack', defaultVariantId: 'line-stack', variantIds: ['line-stack'], controlType: 'none' },
    { familyId: 'blink-cursor-hold', label: 'Blink Cursor', defaultVariantId: 'blink-cursor-hold', variantIds: ['blink-cursor-hold'], controlType: 'none' },
    { familyId: 'word-highlight-sweep', label: 'Word Sweep', defaultVariantId: 'word-highlight-sweep', variantIds: ['word-highlight-sweep'], controlType: 'none' },
    { familyId: 'number-count-up', label: 'Count Up', defaultVariantId: 'number-count-up', variantIds: ['number-count-up'], controlType: 'none' },
    { familyId: 'tracking-fade', label: 'Track Fade', defaultVariantId: 'tracking-fade', variantIds: ['tracking-fade'], controlType: 'none' },
    { familyId: 'underline-draw', label: 'Underline', defaultVariantId: 'underline-draw', variantIds: ['underline-draw'], controlType: 'none' },
    { familyId: 'ticker-tape', label: 'Ticker Tape', defaultVariantId: 'ticker-tape', variantIds: ['ticker-tape'], controlType: 'direction', controlOptions: ['left', 'right'], defaultDirection: 'left' },

    // --- F. Signature blur, color and effects ---
    { familyId: 'apple-blur', label: 'Soft Blur', defaultVariantId: 'apple-blur', variantIds: ['apple-blur'], controlType: 'none', searchAliases: ['apple blur', 'soft blur'] },
    { familyId: 'blue-to-white-blur-reveal', label: 'Blue Blur', defaultVariantId: 'blue-to-white-blur-reveal', variantIds: ['blue-to-white-blur-reveal'], controlType: 'none' },
    { familyId: 'chatgpt-color-flow', label: 'Color Flow', defaultVariantId: 'chatgpt-color-flow', variantIds: ['chatgpt-color-flow'], controlType: 'none' },
    { familyId: 'ink-bleed', label: 'Ink Bleed', defaultVariantId: 'ink-bleed', variantIds: ['ink-bleed'], controlType: 'none' },
    { familyId: 'rgb-glitch', label: 'RGB Glitch', defaultVariantId: 'rgb-glitch', variantIds: ['rgb-glitch'], controlType: 'none' },
    { familyId: 'glitch-hit', label: 'Glitch Hit', defaultVariantId: 'glitch-hit', variantIds: ['glitch-hit'], controlType: 'none' },
    { familyId: 'light-sweep', label: 'Light Sweep', defaultVariantId: 'light-sweep', variantIds: ['light-sweep'], controlType: 'none' },
    { familyId: 'neon-flicker', label: 'Neon Flicker', defaultVariantId: 'neon-flicker', variantIds: ['neon-flicker'], controlType: 'none' },
    { familyId: 'neon-pulse', label: 'Neon Pulse', defaultVariantId: 'neon-pulse', variantIds: ['neon-pulse'], controlType: 'none' },

    // --- G. Other loops ---
    { familyId: 'gentle-sway', label: 'Gentle Sway', defaultVariantId: 'gentle-sway', variantIds: ['gentle-sway'], controlType: 'tilt', controlOptions: ['left', 'right'], defaultDirection: 'left' },
    { familyId: 'wiggle-jelly', label: 'Wiggle Jelly', defaultVariantId: 'wiggle-jelly', variantIds: ['wiggle-jelly'], controlType: 'none' },
    { familyId: 'shake-alert', label: 'Shake Alert', defaultVariantId: 'shake-alert', variantIds: ['shake-alert'], controlType: 'none' },
    { familyId: 'handmade-jitter', label: 'Hand Jitter', defaultVariantId: 'handmade-jitter', variantIds: ['handmade-jitter'], controlType: 'none' }
  ];

  var familyById = {};
  var familyByPresetId = {};
  var i, j, f;
  for (i = 0; i < FAMILY_DEFS.length; i++) {
    f = FAMILY_DEFS[i];
    familyById[f.familyId] = f;
    for (j = 0; j < f.variantIds.length; j++) {
      familyByPresetId[f.variantIds[j]] = f;
    }
  }

  function cloneValue(v) {
    if (v === null || typeof v !== 'object') return v;
    if (Object.prototype.toString.call(v) === '[object Array]') {
      var a = [];
      for (var k = 0; k < v.length; k++) a.push(cloneValue(v[k]));
      return a;
    }
    var o = {};
    for (var key in v) {
      if (Object.prototype.hasOwnProperty.call(v, key)) o[key] = cloneValue(v[key]);
    }
    return o;
  }

  function getAuthoredDirection(presetId) {
    return AUTHORED_DIRECTIONS[presetId] || null;
  }

  function getFamilyById(familyId) {
    return familyById[familyId] || null;
  }

  function getFamilyForPreset(presetId) {
    return familyByPresetId[presetId] || null;
  }

  function getAll(hostId) {
    var reg = getReg();
    var out = [];
    for (var idx = 0; idx < FAMILY_DEFS.length; idx++) {
      var fam = FAMILY_DEFS[idx];
      var defPreset = reg && reg.getById ? reg.getById(fam.defaultVariantId) : null;
      if (!defPreset) continue;
      if (hostId && hostId !== 'BROWSER' && defPreset.hosts && defPreset.hosts.indexOf(hostId) === -1) continue;
      out.push(fam);
    }
    return out;
  }

  function getVariantOptions(familyOrId) {
    var fam = typeof familyOrId === 'string' ? (familyById[familyOrId] || familyByPresetId[familyOrId]) : familyOrId;
    if (!fam) return [];
    var reg = getReg();
    var ids = fam.styleVariantIds || fam.variantIds || [];
    if (ids.length <= 1) return [];
    var opts = [];
    for (var idx = 0; idx < ids.length; idx++) {
      var vid = ids[idx];
      var p = reg && reg.getById ? reg.getById(vid) : null;
      var lbl = (fam.variantLabels && fam.variantLabels[vid]) || (p && p.name) || vid;
      opts.push({ id: vid, label: lbl });
    }
    return opts;
  }

  function getControlSpec(familyOrId, variantId) {
    var fam = typeof familyOrId === 'string' ? (familyById[familyOrId] || familyByPresetId[familyOrId]) : familyOrId;
    if (!fam) return { type: 'none', options: [] };
    return {
      type: fam.controlType || 'none',
      options: fam.controlOptions ? fam.controlOptions.slice() : [],
      defaultDirection: fam.defaultDirection || getAuthoredDirection(variantId || fam.defaultVariantId) || null,
      defaultMaskDirection: fam.defaultMaskDirection || 'center',
      defaultAxis: fam.defaultAxis || 'y',
      defaultScaleMode: fam.defaultScaleMode || 'grow'
    };
  }

  function matchesSearch(familyOrId, query) {
    var fam = typeof familyOrId === 'string' ? (familyById[familyOrId] || familyByPresetId[familyOrId]) : familyOrId;
    if (!fam) return { matched: false, matchedVariantId: null };
    var q = String(query || '').trim().toLowerCase();
    if (!q) return { matched: true, matchedVariantId: fam.defaultVariantId };
    var reg = getReg();

    if (fam.label.toLowerCase().indexOf(q) !== -1 || fam.familyId.toLowerCase().indexOf(q) !== -1) {
      return { matched: true, matchedVariantId: fam.defaultVariantId };
    }
    for (var vi = 0; vi < fam.variantIds.length; vi++) {
      var vid = fam.variantIds[vi];
      var vp = reg && reg.getById ? reg.getById(vid) : null;
      var vLabel = (fam.variantLabels && fam.variantLabels[vid]) || '';
      if (
        vid.toLowerCase().indexOf(q) !== -1 ||
        vLabel.toLowerCase().indexOf(q) !== -1 ||
        (vp && vp.name && vp.name.toLowerCase().indexOf(q) !== -1)
      ) {
        return { matched: true, matchedVariantId: vid };
      }
    }
    if (fam.searchAliases) {
      for (var ai = 0; ai < fam.searchAliases.length; ai++) {
        if (fam.searchAliases[ai].toLowerCase().indexOf(q) !== -1) {
          return { matched: true, matchedVariantId: fam.defaultVariantId };
        }
      }
    }
    for (var di = 0; di < fam.variantIds.length; di++) {
      var dvp = reg && reg.getById ? reg.getById(fam.variantIds[di]) : null;
      if (dvp && dvp.description && dvp.description.toLowerCase().indexOf(q) !== -1) {
        return { matched: true, matchedVariantId: fam.variantIds[di] };
      }
    }
    return { matched: false, matchedVariantId: null };
  }

  function resolvePreset(familyOrPresetId, overrides) {
    var reg = getReg();
    var fam = familyById[familyOrPresetId] || familyByPresetId[familyOrPresetId] || null;
    var ov = overrides && typeof overrides === 'object' ? cloneValue(overrides) : {};
    var targetId = familyOrPresetId;

    if (fam) {
      if (ov.variantId && fam.variantIds.indexOf(ov.variantId) !== -1) {
        targetId = ov.variantId;
      } else if (fam.variantIds.indexOf(familyOrPresetId) !== -1) {
        targetId = familyOrPresetId;
      } else {
        targetId = fam.defaultVariantId;
      }
      if (ov.direction && fam.directionVariantMap && fam.directionVariantMap[ov.direction] && (!ov.variantId || fam.directionVariantMap[targetId] || targetId === fam.defaultVariantId || fam.directionVariantMap[ov.direction])) {
        // When selecting a direction on a family with exact legacy directional variants,
        // only auto-switch if the current variant is one of the mapped directional variants
        // (so picking "Slow Rise" + "Left" keeps Slow Rise's timing/curve!).
        var isMappedVariant = false;
        for (var mk in fam.directionVariantMap) {
          if (fam.directionVariantMap[mk] === targetId) isMappedVariant = true;
        }
        if (isMappedVariant) {
          targetId = fam.directionVariantMap[ov.direction];
        }
      }
    }

    var preset = reg && reg.getById ? reg.getById(targetId) : null;
    if (!preset) return null;

    var resolvedOverrides = cloneValue(ov);
    resolvedOverrides.authoredDirection = getAuthoredDirection(preset.id);
    if (!resolvedOverrides.direction && fam && fam.controlType === 'direction') {
      resolvedOverrides.direction = getAuthoredDirection(preset.id) || fam.defaultDirection || null;
    }

    return {
      family: fam,
      familyId: fam ? fam.familyId : preset.id,
      variantId: preset.id,
      preset: preset,
      overrides: resolvedOverrides
    };
  }

  function getCoverageStats() {
    var reg = getReg();
    var all = reg && reg.getAll ? reg.getAll() : [];
    var unmapped = [];
    for (var idx = 0; idx < all.length; idx++) {
      if (!familyByPresetId[all[idx].id]) unmapped.push(all[idx].id);
    }
    return {
      totalExecutable: all.length,
      totalFamilies: FAMILY_DEFS.length,
      hiddenByFamily: all.length - FAMILY_DEFS.length,
      unmappedIds: unmapped
    };
  }

  var api = {
    FAMILY_DEFS: FAMILY_DEFS,
    AUTHORED_DIRECTIONS: AUTHORED_DIRECTIONS,
    getAll: getAll,
    getFamilyById: getFamilyById,
    getFamilyForPreset: getFamilyForPreset,
    getAuthoredDirection: getAuthoredDirection,
    getVariantOptions: getVariantOptions,
    getControlSpec: getControlSpec,
    matchesSearch: matchesSearch,
    resolvePreset: resolvePreset,
    getCoverageStats: getCoverageStats
  };

  TM.families = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
}(typeof window !== 'undefined' ? window : globalThis));
