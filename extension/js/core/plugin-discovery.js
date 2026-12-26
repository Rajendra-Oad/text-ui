(function (global) {
  'use strict';

  var TM = global.TM = global.TM || {};

  // Section 4.6 Taxonomy
  var PLUGIN_KINDS = {
    NATIVE: 'native',
    THIRD_PARTY: 'third_party',
    CEP_EXTENSION: 'cep_extension',
    SCRIPTUI: 'scriptui',
    PRESET_PACKAGE: 'preset_ffx_prfpset',
    MOGRT: 'mogrt',
    STANDALONE: 'standalone'
  };

  // Section 4.17 Classifications
  var STATUS = {
    NOT_INSTALLED: 'Not Installed',
    UNSUPPORTED: 'Unsupported',
    DETECTED_ON_DISK: 'Detected on Disk',
    RUNTIME_DETECTED: 'Runtime Detected',
    HOST_TESTING_REQUIRED: 'Implemented — Host Testing Required',
    VERIFIED_PLUGIN: 'Verified Plugin',
    VERIFIED_NATIVE_FALLBACK: 'Verified Native Fallback',
    PARTIALLY_SUPPORTED: 'Partially Supported',
    PREVIEW_ONLY: 'Preview Only'
  };

  // Section 4.4 / 4.5 / 4.6 Candidate Catalog (never assumes installed until scanned)
  var CANDIDATE_CATALOG = {
    // --- Boris FX Sapphire (Section 4.4) ---
    's_shake': {
      id: 's_shake', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_Shake', diskAliases: ['S Shake', 'S_Shake'],
      matchNameCandidates: ['S_Shake', 'Sapphire Shake', 'OFX com.genarts.sapphire.Shake', 'S_Shake.aex'],
      hosts: ['PPRO', 'AEFT'], category: 'shake', performanceCost: 'moderate', proprietaryUI: false,
      purposes: ['impact', 'shake', 'vibration']
    },
    's_glow': {
      id: 's_glow', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_Glow', diskAliases: ['S Glow', 'S_Glow'],
      matchNameCandidates: ['S_Glow', 'Sapphire Glow', 'OFX com.genarts.sapphire.Glow'],
      hosts: ['PPRO', 'AEFT'], category: 'glow', performanceCost: 'moderate', proprietaryUI: false,
      purposes: ['neon', 'glow', 'highlight']
    },
    's_blur': {
      id: 's_blur', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_Blur', diskAliases: ['S Blur', 'S_Blur'],
      matchNameCandidates: ['S_Blur', 'Sapphire Blur'],
      hosts: ['PPRO', 'AEFT'], category: 'blur', performanceCost: 'moderate', proprietaryUI: false,
      purposes: ['blur', 'reveal']
    },
    's_blurMotion': {
      id: 's_blurMotion', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_BlurMotion', diskAliases: ['S BlurMotion', 'S_BlurMotion'],
      matchNameCandidates: ['S_BlurMotion', 'Sapphire BlurMotion'],
      hosts: ['PPRO', 'AEFT'], category: 'blur', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['whip', 'speed', 'zoom']
    },
    's_blurDirectional': {
      id: 's_blurDirectional', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_BlurDirectional', diskAliases: ['S BlurDirectional', 'S_BlurDirectional'],
      matchNameCandidates: ['S_BlurDirectional', 'Sapphire BlurDirectional'],
      hosts: ['PPRO', 'AEFT'], category: 'blur', performanceCost: 'moderate', proprietaryUI: false,
      purposes: ['whip', 'directional-blur']
    },
    's_blurRadial': {
      id: 's_blurRadial', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_BlurRadial', diskAliases: ['S BlurRadial', 'S_BlurRadial'],
      matchNameCandidates: ['S_BlurRadial', 'Sapphire BlurRadial'],
      hosts: ['PPRO', 'AEFT'], category: 'blur', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['zoom-burst']
    },
    's_distort': {
      id: 's_distort', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_Distort', diskAliases: ['S Distort', 'S_Distort'],
      matchNameCandidates: ['S_Distort', 'Sapphire Distort'],
      hosts: ['PPRO', 'AEFT'], category: 'distortion', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['distort', 'glitch']
    },
    's_warpTransform': {
      id: 's_warpTransform', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_WarpTransform', diskAliases: ['S WarpTransform', 'S_WarpTransform'],
      matchNameCandidates: ['S_WarpTransform', 'Sapphire WarpTransform'],
      hosts: ['PPRO', 'AEFT'], category: 'transform', performanceCost: 'moderate', proprietaryUI: false,
      purposes: ['warp', 'transform']
    },
    's_flicker': {
      id: 's_flicker', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_Flicker', diskAliases: ['S Flicker', 'S_Flicker'],
      matchNameCandidates: ['S_Flicker', 'Sapphire Flicker'],
      hosts: ['PPRO', 'AEFT'], category: 'flicker', performanceCost: 'lightweight', proprietaryUI: false,
      purposes: ['flicker', 'neon']
    },
    's_glint': {
      id: 's_glint', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_Glint', diskAliases: ['S Glint', 'S_Glint'],
      matchNameCandidates: ['S_Glint', 'Sapphire Glint'],
      hosts: ['PPRO', 'AEFT'], category: 'glow', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['highlight', 'glint']
    },
    's_rays': {
      id: 's_rays', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_Rays', diskAliases: ['S Rays', 'S_Rays'],
      matchNameCandidates: ['S_Rays', 'Sapphire Rays'],
      hosts: ['PPRO', 'AEFT'], category: 'glow', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['power-up', 'rays']
    },
    's_edgeRays': {
      id: 's_edgeRays', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_EdgeRays', diskAliases: ['S EdgeRays', 'S_EdgeRays'],
      matchNameCandidates: ['S_EdgeRays', 'Sapphire EdgeRays'],
      hosts: ['PPRO', 'AEFT'], category: 'glow', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['edge-rays']
    },
    's_gradient': {
      id: 's_gradient', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_Gradient', diskAliases: ['S Gradient', 'S_Gradient'],
      matchNameCandidates: ['S_Gradient', 'Sapphire Gradient'],
      hosts: ['PPRO', 'AEFT'], category: 'color', performanceCost: 'lightweight', proprietaryUI: false,
      purposes: ['gradient', 'highlight']
    },
    's_dissolveGlow': {
      id: 's_dissolveGlow', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_DissolveGlow', diskAliases: ['S DissolveGlow', 'S_DissolveGlow'],
      matchNameCandidates: ['S_DissolveGlow', 'Sapphire DissolveGlow'],
      hosts: ['PPRO', 'AEFT'], category: 'glow', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['dissolve-glow']
    },
    's_dissolveShake': {
      id: 's_dissolveShake', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_DissolveShake', diskAliases: ['S DissolveShake', 'S_DissolveShake'],
      matchNameCandidates: ['S_DissolveShake', 'Sapphire DissolveShake'],
      hosts: ['PPRO', 'AEFT'], category: 'shake', performanceCost: 'moderate', proprietaryUI: false,
      purposes: ['dissolve-shake']
    },
    's_dissolveBlur': {
      id: 's_dissolveBlur', vendor: 'Boris FX', suite: 'sapphire', suiteName: 'Boris FX Sapphire',
      displayName: 'S_DissolveBlur', diskAliases: ['S DissolveBlur', 'S_DissolveBlur'],
      matchNameCandidates: ['S_DissolveBlur', 'Sapphire DissolveBlur'],
      hosts: ['PPRO', 'AEFT'], category: 'blur', performanceCost: 'moderate', proprietaryUI: false,
      purposes: ['dissolve-blur']
    },

    // --- Boris FX Continuum (Section 4.5) ---
    'bcc_videoGlitch': {
      id: 'bcc_videoGlitch', vendor: 'Boris FX', suite: 'continuum', suiteName: 'Boris FX Continuum',
      displayName: 'BCC Video Glitch', diskAliases: ['BCC VideoGlitch', 'BCC Video Glitch', 'Video Glitch', 'BCCVideoGlitch'],
      matchNameCandidates: ['BCC Video Glitch', 'BCC3 Video Glitch', 'BCC VideoGlitch', 'OFX com.borisfx.Continuum.VideoGlitch'],
      hosts: ['PPRO', 'AEFT'], category: 'glitch', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['rgb-glitch', 'glitch', 'scramble']
    },
    'bcc_glow': {
      id: 'bcc_glow', vendor: 'Boris FX', suite: 'continuum', suiteName: 'Boris FX Continuum',
      displayName: 'BCC Glow', diskAliases: ['BCC Glow2', 'BCC FilmGlow', 'BCC FastFilmGlow', 'BCC ColorizeGlow', 'Glow'],
      matchNameCandidates: ['BCC Glow', 'BCC Film Glow', 'BCC Fast Film Glow', 'BCC Glow2', 'BCC3 Glow'],
      hosts: ['PPRO', 'AEFT'], category: 'glow', performanceCost: 'moderate', proprietaryUI: false,
      purposes: ['neon', 'glow']
    },
    'bcc_gaussianBlur': {
      id: 'bcc_gaussianBlur', vendor: 'Boris FX', suite: 'continuum', suiteName: 'Boris FX Continuum',
      displayName: 'BCC Gaussian Blur', diskAliases: ['BCC GaussianBlur', 'BCC Gaussian Blur'],
      matchNameCandidates: ['BCC Gaussian Blur', 'BCC GaussianBlur', 'BCC3 Gaussian Blur'],
      hosts: ['PPRO', 'AEFT'], category: 'blur', performanceCost: 'moderate', proprietaryUI: false,
      purposes: ['blur']
    },
    'bcc_directionalBlur': {
      id: 'bcc_directionalBlur', vendor: 'Boris FX', suite: 'continuum', suiteName: 'Boris FX Continuum',
      displayName: 'BCC Directional Blur', diskAliases: ['BCC DirectionalBlur', 'BCC Directional Blur', 'Directional Blur'],
      matchNameCandidates: ['BCC Directional Blur', 'BCC DirectionalBlur', 'BCC3 Directional Blur'],
      hosts: ['PPRO', 'AEFT'], category: 'blur', performanceCost: 'moderate', proprietaryUI: false,
      purposes: ['whip', 'directional-blur']
    },
    'bcc_radialBlur': {
      id: 'bcc_radialBlur', vendor: 'Boris FX', suite: 'continuum', suiteName: 'Boris FX Continuum',
      displayName: 'BCC Radial Blur', diskAliases: ['BCC RadialBlur', 'BCC Radial Blur', 'Radial Blur'],
      matchNameCandidates: ['BCC Radial Blur', 'BCC RadialBlur', 'BCC3 Radial Blur'],
      hosts: ['PPRO', 'AEFT'], category: 'blur', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['zoom-burst']
    },
    'bcc_motionBlur': {
      id: 'bcc_motionBlur', vendor: 'Boris FX', suite: 'continuum', suiteName: 'Boris FX Continuum',
      displayName: 'BCC Motion Blur', diskAliases: ['BCC MotionBlur', 'BCC Motion Blur'],
      matchNameCandidates: ['BCC Motion Blur', 'BCC MotionBlur', 'BCC3 Motion Blur'],
      hosts: ['PPRO', 'AEFT'], category: 'blur', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['motion-blur']
    },
    'bcc_lensBlur': {
      id: 'bcc_lensBlur', vendor: 'Boris FX', suite: 'continuum', suiteName: 'Boris FX Continuum',
      displayName: 'BCC Lens Blur', diskAliases: ['BCC LensBlur', 'BCC FastLensBlur', 'BCC Lens Blur'],
      matchNameCandidates: ['BCC Lens Blur', 'BCC Fast Lens Blur', 'BCC LensBlur'],
      hosts: ['PPRO', 'AEFT'], category: 'blur', performanceCost: 'very-heavy', proprietaryUI: false,
      purposes: ['depth-push', 'lens-blur']
    },
    'bcc_lightSweep': {
      id: 'bcc_lightSweep', vendor: 'Boris FX', suite: 'continuum', suiteName: 'Boris FX Continuum',
      displayName: 'BCC Light Sweep', diskAliases: ['BCC LightSweep', 'BCC Light Sweep'],
      matchNameCandidates: ['BCC Light Sweep', 'BCC LightSweep', 'BCC3 Light Sweep'],
      hosts: ['PPRO', 'AEFT'], category: 'glow', performanceCost: 'moderate', proprietaryUI: false,
      purposes: ['light-sweep', 'highlight']
    },
    'bcc_lightRays': {
      id: 'bcc_lightRays', vendor: 'Boris FX', suite: 'continuum', suiteName: 'Boris FX Continuum',
      displayName: 'BCC Light Rays', diskAliases: ['BCC Rays', 'Rays', 'BCC LightRays'],
      matchNameCandidates: ['BCC Rays', 'BCC Light Rays', 'BCC3 Light Rays', 'BCC Rays Dissolve'],
      hosts: ['PPRO', 'AEFT'], category: 'glow', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['power-up', 'rays']
    },
    'bcc_turbulence': {
      id: 'bcc_turbulence', vendor: 'Boris FX', suite: 'continuum', suiteName: 'Boris FX Continuum',
      displayName: 'BCC Turbulence', diskAliases: ['BCC Turbulence', 'BCCTurbulence'],
      matchNameCandidates: ['BCC Turbulence', 'BCC3 Turbulence'],
      hosts: ['PPRO', 'AEFT'], category: 'distortion', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['distortion', 'glitch']
    },
    'bcc_rgbPixelNoise': {
      id: 'bcc_rgbPixelNoise', vendor: 'Boris FX', suite: 'continuum', suiteName: 'Boris FX Continuum',
      displayName: 'BCC RGB Pixel Noise', diskAliases: ['BCC RGBPixelNoise', 'BCC RGB Pixel Noise'],
      matchNameCandidates: ['BCC RGB Pixel Noise', 'BCC RGBPixelNoise'],
      hosts: ['PPRO', 'AEFT'], category: 'glitch', performanceCost: 'moderate', proprietaryUI: false,
      purposes: ['glitch', 'noise']
    },
    'bcc_typeOnText': {
      id: 'bcc_typeOnText', vendor: 'Boris FX', suite: 'continuum', suiteName: 'Boris FX Continuum',
      displayName: 'BCC Type On Text', diskAliases: ['BCC TypeOnText', 'BCC Type On Text'],
      matchNameCandidates: ['BCC Type On Text', 'BCC TypeOnText'],
      hosts: ['PPRO', 'AEFT'], category: 'typography', performanceCost: 'moderate',
      proprietaryUI: true,
      notes: 'Legacy Continuum 2023.5 binary present on disk; internal text parameters must be inspected in host before assuming ExtendScript control.'
    },
    'bcc_titleStudio': {
      id: 'bcc_titleStudio', vendor: 'Boris FX', suite: 'continuum', suiteName: 'Boris FX Continuum',
      displayName: 'BCC Title Studio', diskAliases: ['BCC TitleStudio', 'BCC Title Studio'],
      matchNameCandidates: ['BCC Title Studio', 'BCC TitleStudio'],
      hosts: ['PPRO', 'AEFT'], category: 'typography', performanceCost: 'very-heavy',
      proprietaryUI: true,
      notes: 'Uses custom Title Studio 3D scene editor; internal glyphs and presets are NOT reliably writable via standard ExtendScript parameter arrays.'
    },

    // --- Other Installed Vendors (Section 4.6) ---
    'deep_glow_2': {
      id: 'deep_glow_2', vendor: 'MediaCore / aescripts', suite: 'deep-glow-2', suiteName: 'Deep Glow 2',
      displayName: 'Deep Glow 2', diskAliases: ['Deep Glow 2', 'DeepGlow2'],
      matchNameCandidates: ['Deep Glow 2', 'DeepGlow2', 'Deep Glow'],
      hosts: ['PPRO', 'AEFT'], category: 'glow', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['glow', 'neon']
    },
    'shadow_studio_3': {
      id: 'shadow_studio_3', vendor: 'MediaCore / aescripts', suite: 'shadow-studio-3', suiteName: 'Shadow Studio 3',
      displayName: 'Shadow Studio 3', diskAliases: ['Shadow Studio 3'],
      matchNameCandidates: ['Shadow Studio 3'],
      hosts: ['PPRO', 'AEFT'], category: 'shadow', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['shadow']
    },
    'displacer_pro': {
      id: 'displacer_pro', vendor: 'Plugin Everything / aescripts', suite: 'displacer-pro', suiteName: 'Displacer Pro',
      displayName: 'Displacer Pro', diskAliases: ['Displacer Pro', 'DisplacerPro'],
      matchNameCandidates: ['Displacer Pro', 'DisplacerPro'],
      hosts: ['PPRO', 'AEFT'], category: 'distortion', performanceCost: 'moderate', proprietaryUI: false,
      purposes: ['distortion']
    },
    'glitchify': {
      id: 'glitchify', vendor: 'AE Third-Party', suite: 'glitchify-1-0-0', suiteName: 'Glitchify 1.0.0',
      displayName: 'Glitchify', diskAliases: ['Glitchify 1.0.0', 'Glitchify'],
      matchNameCandidates: ['Glitchify', 'Glitchify 1.0.0'],
      hosts: ['AEFT'], category: 'glitch', performanceCost: 'heavy', proprietaryUI: false,
      purposes: ['glitch', 'rgb-glitch']
    },
    'crate_godrays': {
      id: 'crate_godrays', vendor: 'ProductionCrate', suite: 'crate-s-godrays', suiteName: "Crate's Godrays",
      displayName: "Crate's Godrays", diskAliases: ["Crate's Godrays"],
      matchNameCandidates: ["Crate's Godrays", 'Crates Godrays'],
      hosts: ['AEFT'], category: 'glow', performanceCost: 'moderate', proprietaryUI: false,
      purposes: ['rays', 'power-up']
    },
    'rg_universe': {
      id: 'rg_universe', vendor: 'Maxon / Red Giant', suite: 'rg-universe-runtime', suiteName: 'Red Giant Universe',
      displayName: 'Red Giant Universe', diskAliases: [],
      matchNameCandidates: ['Universe'],
      kind: 'standalone',
      hosts: [], category: 'runtime-only', performanceCost: 'heavy', proprietaryUI: false,
      notes: 'Runtime DLL only detected on disk; no effect binaries installed in MediaCore.'
    }
  };

  function normName(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/^ae\.adbe\s*/i, '')
      .replace(/^adbe\s*/i, '')
      .replace(/[\s_\-\.:\(\)]+/g, '');
  }

  function classifyPluginType(item) {
    if (!item) return PLUGIN_KINDS.STANDALONE;
    var k = String(item.kind || '').toLowerCase();
    if (k.indexOf('cep') !== -1) return PLUGIN_KINDS.CEP_EXTENSION;
    if (k.indexOf('script') !== -1) return PLUGIN_KINDS.SCRIPTUI;
    if (k.indexOf('mogrt') !== -1) return PLUGIN_KINDS.MOGRT;
    if (k.indexOf('ffx') !== -1 || k.indexOf('prfpset') !== -1 || k.indexOf('preset') !== -1) return PLUGIN_KINDS.PRESET_PACKAGE;
    if (item.hosts === 'Runtime Only' || item.status === 'Manual Application Required' || item.binaryCount === 0) return PLUGIN_KINDS.STANDALONE;
    if (item.vendor === 'Adobe Native' || item.isNative) return PLUGIN_KINDS.NATIVE;
    return PLUGIN_KINDS.THIRD_PARTY;
  }

  function parseHostsString(s) {
    if (!s) return [];
    if (Object.prototype.toString.call(s) === '[object Array]') return s.slice();
    var str = String(s).toUpperCase();
    var out = [];
    if (str.indexOf('PPRO') !== -1) out.push('PPRO');
    if (str.indexOf('AEFT') !== -1) out.push('AEFT');
    return out;
  }

  function createEmptyRecord(id, seed) {
    seed = seed || {};
    return {
      id: id,
      pluginKey: id,
      name: seed.displayName || seed.name || id,
      displayName: seed.displayName || seed.name || id,
      vendor: seed.vendor || 'Unknown',
      suite: seed.suite || '',
      suiteName: seed.suiteName || seed.vendor || '',
      version: seed.version || '',
      installPath: seed.installPath || '',
      kind: seed.kind || PLUGIN_KINDS.THIRD_PARTY,
      category: seed.category || 'effect',
      matchNameCandidates: seed.matchNameCandidates ? seed.matchNameCandidates.slice() : [seed.displayName || id],
      matchName: null,
      supportedHosts: seed.hosts ? seed.hosts.slice() : [],
      diskDetected: false,
      runtimeAvailable: { PPRO: false, AEFT: false },
      runtimeMatchNames: { PPRO: null, AEFT: null },
      runtimeDisplayNames: { PPRO: null, AEFT: null },
      parameters: { PPRO: null, AEFT: null },
      keyframeSupport: { PPRO: null, AEFT: null },
      insertable: { PPRO: null, AEFT: null },
      verified: { PPRO: false, AEFT: false },
      proprietaryUI: !!seed.proprietaryUI,
      performanceCost: seed.performanceCost || 'moderate',
      notes: seed.notes || '',
      purposes: seed.purposes ? seed.purposes.slice() : [],
      statusByHost: { PPRO: STATUS.NOT_INSTALLED, AEFT: STATUS.NOT_INSTALLED }
    };
  }

  var state = {
    initialized: false,
    lastDiskScanAt: null,
    lastRuntimeDiscoveryAt: { PPRO: null, AEFT: null },
    runtimeProbed: { PPRO: false, AEFT: false },
    records: {},
    vendorGroups: [],
    extensions: [],
    inventoryPaths: {},
    installedSuites: {},
    rawHostEffectLists: { PPRO: [], AEFT: [] },
    cachedSummaries: {}
  };

  function recomputeStatus(rec, hostId) {
    if (rec.kind === PLUGIN_KINDS.CEP_EXTENSION || rec.kind === PLUGIN_KINDS.SCRIPTUI || rec.kind === PLUGIN_KINDS.STANDALONE) {
      rec.statusByHost[hostId] = STATUS.UNSUPPORTED;
      return STATUS.UNSUPPORTED;
    }
    if (rec.supportedHosts.length && rec.supportedHosts.indexOf(hostId) === -1) {
      rec.statusByHost[hostId] = STATUS.UNSUPPORTED;
      return STATUS.UNSUPPORTED;
    }
    if (rec.verified[hostId]) {
      rec.statusByHost[hostId] = rec.proprietaryUI ? STATUS.PARTIALLY_SUPPORTED : STATUS.VERIFIED_PLUGIN;
      return rec.statusByHost[hostId];
    }
    if (rec.runtimeAvailable[hostId]) {
      rec.statusByHost[hostId] = rec.proprietaryUI ? STATUS.PARTIALLY_SUPPORTED : STATUS.RUNTIME_DETECTED;
      return rec.statusByHost[hostId];
    }
    if (state.runtimeProbed[hostId]) {
      rec.statusByHost[hostId] = rec.diskDetected ? STATUS.NOT_INSTALLED : STATUS.NOT_INSTALLED;
      return STATUS.NOT_INSTALLED;
    }
    if (rec.diskDetected) {
      rec.statusByHost[hostId] = rec.proprietaryUI ? STATUS.PARTIALLY_SUPPORTED : STATUS.DETECTED_ON_DISK;
      return rec.statusByHost[hostId];
    }
    rec.statusByHost[hostId] = STATUS.NOT_INSTALLED;
    return STATUS.NOT_INSTALLED;
  }

  function recomputeAllStatuses() {
    for (var id in state.records) {
      if (Object.prototype.hasOwnProperty.call(state.records, id)) {
        recomputeStatus(state.records[id], 'PPRO');
        recomputeStatus(state.records[id], 'AEFT');
      }
    }
    state.cachedSummaries = {};
  }

  function seedCatalog() {
    state.records = {};
    for (var k in CANDIDATE_CATALOG) {
      if (Object.prototype.hasOwnProperty.call(CANDIDATE_CATALOG, k)) {
        state.records[k] = createEmptyRecord(k, CANDIDATE_CATALOG[k]);
      }
    }
  }

  function matchDiskItemToCandidate(rawName, groupId) {
    var nn = normName(rawName);
    for (var k in CANDIDATE_CATALOG) {
      if (!Object.prototype.hasOwnProperty.call(CANDIDATE_CATALOG, k)) continue;
      var cand = CANDIDATE_CATALOG[k];
      if (groupId && cand.suite && cand.suite !== groupId) continue;
      var aliases = cand.diskAliases || [];
      for (var i = 0; i < aliases.length; i++) {
        if (normName(aliases[i]) === nn) return k;
      }
      var mns = cand.matchNameCandidates || [];
      for (var m = 0; m < mns.length; m++) {
        if (normName(mns[m]) === nn) return k;
      }
    }
    return null;
  }

  function loadDiskInventory(inventory) {
    seedCatalog();
    var inv = inventory || global.TM_INVENTORY || {};
    state.initialized = true;
    state.lastDiskScanAt = inv.scannedAt || new Date().toISOString();
    state.inventoryPaths = inv.paths || {};
    state.installedSuites = inv.installedSuites || {};
    state.vendorGroups = [];
    state.extensions = [];

    var groups = inv.thirdParty || [];
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      var kind = classifyPluginType(g);
      var suiteMeta = (inv.installedSuites && inv.installedSuites[g.id]) || {};
      var ver = g.version || suiteMeta.version || '';
      var hosts = parseHostsString(g.hosts);

      state.vendorGroups.push({
        id: g.id,
        name: g.name,
        vendor: g.vendor,
        version: ver,
        binaryCount: g.binaryCount || 0,
        totalUnique: g.totalUnique || (g.items ? g.items.length : 0),
        hosts: hosts,
        location: suiteMeta.installLocation || g.location || '',
        kind: kind,
        diskStatus: g.status || STATUS.DETECTED_ON_DISK,
        runtimeCountPPRO: 0,
        runtimeCountAEFT: 0,
        items: g.items ? g.items.slice() : []
      });

      var items = g.items || [];
      for (var j = 0; j < items.length; j++) {
        var itemName = items[j];
        var matchedKey = matchDiskItemToCandidate(itemName, g.id);
        if (matchedKey && state.records[matchedKey]) {
          var rec = state.records[matchedKey];
          rec.diskDetected = kind === PLUGIN_KINDS.THIRD_PARTY;
          if (ver) rec.version = ver;
          if (!rec.installPath) rec.installPath = suiteMeta.installLocation || g.location || '';
        }
      }
    }

    var exts = inv.extensions || [];
    for (var e = 0; e < exts.length; e++) {
      var ex = exts[e];
      state.extensions.push({
        id: ex.id,
        name: ex.name,
        version: ex.version || '',
        hosts: ex.hosts || '',
        scope: ex.scope || '',
        kind: classifyPluginType(ex),
        automatableAsEffect: false,
        reason: 'External CEP extension / ScriptUI panel — cannot be controlled as a host effect plugin.'
      });
    }

    // Explicitly retain any previously recorded runtime discoveries across disk reloads
    for (var hid in state.rawHostEffectLists) {
      if (Object.prototype.hasOwnProperty.call(state.rawHostEffectLists, hid) && state.rawHostEffectLists[hid].length) {
        applyRuntimeListToRecords(hid, state.rawHostEffectLists[hid]);
      }
    }
    recomputeAllStatuses();
    return getSummary();
  }

  function matchRuntimeEntryToRecord(entry) {
    var display = typeof entry === 'string' ? entry : (entry.displayName || entry.name || '');
    var matchName = typeof entry === 'string' ? entry : (entry.matchName || entry.name || '');
    var category = (entry && entry.category) ? String(entry.category) : '';
    var nnD = normName(display);
    var nnM = normName(matchName);

    for (var k in state.records) {
      if (!Object.prototype.hasOwnProperty.call(state.records, k)) continue;
      var rec = state.records[k];
      if (rec.kind !== PLUGIN_KINDS.THIRD_PARTY) continue;
      // Avoid matching Adobe native Glow/Directional Blur as BCC Glow unless BCC/Boris prefix or category exists
      if (rec.suite === 'continuum') {
        var looksBcc = /bcc|boris|continuum/i.test(display + ' ' + matchName + ' ' + category);
        if (!looksBcc && /^(glow|radialblur|directionalblur|blur)$/i.test(nnD)) continue;
      }
      var cands = rec.matchNameCandidates || [];
      for (var i = 0; i < cands.length; i++) {
        var nc = normName(cands[i]);
        if (nc && (nc === nnM || nc === nnD)) return k;
      }
      var aliases = (CANDIDATE_CATALOG[k] && CANDIDATE_CATALOG[k].diskAliases) || [];
      for (var a = 0; a < aliases.length; a++) {
        var na = normName(aliases[a]);
        if (na && (na === nnD || na === nnM)) return k;
      }
    }
    return null;
  }

  function applyRuntimeListToRecords(hostId, entries) {
    for (var id in state.records) {
      if (Object.prototype.hasOwnProperty.call(state.records, id)) {
        state.records[id].runtimeAvailable[hostId] = false;
      }
    }

    var groupRuntimeCounts = { sapphire: 0, continuum: 0, 'deep-glow-2': 0, 'shadow-studio-3': 0, 'displacer-pro': 0, 'glitchify-1-0-0': 0 };

    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      var display = typeof entry === 'string' ? entry : (entry.displayName || entry.name || '');
      var matchName = typeof entry === 'string' ? entry : (entry.matchName || display);
      if (/^(s_|sapphire)/i.test(display) || /sapphire/i.test(matchName)) groupRuntimeCounts.sapphire++;
      else if (/^(bcc|boris fx|continuum)/i.test(display) || /bcc|continuum/i.test(matchName)) groupRuntimeCounts.continuum++;

      var recKey = matchRuntimeEntryToRecord(entry);
      if (recKey && state.records[recKey]) {
        var rec = state.records[recKey];
        rec.runtimeAvailable[hostId] = true;
        rec.runtimeMatchNames[hostId] = matchName;
        rec.runtimeDisplayNames[hostId] = display;
        if (entry && entry.version && !rec.version) rec.version = entry.version;
        if (entry && entry.parameters) {
          rec.parameters[hostId] = entry.parameters;
          rec.keyframeSupport[hostId] = !!entry.keyframeSupport || hasAnyKeyframeableParam(entry.parameters);
        }
        if (entry && entry.insertable !== undefined) {
          rec.insertable[hostId] = !!entry.insertable;
        }
      }
    }

    for (var g = 0; g < state.vendorGroups.length; g++) {
      var vg = state.vendorGroups[g];
      if (groupRuntimeCounts[vg.id] !== undefined) {
        if (hostId === 'PPRO') vg.runtimeCountPPRO = groupRuntimeCounts[vg.id];
        if (hostId === 'AEFT') vg.runtimeCountAEFT = groupRuntimeCounts[vg.id];
      }
    }
  }

  function hasAnyKeyframeableParam(params) {
    if (!params || !params.length) return false;
    for (var i = 0; i < params.length; i++) {
      if (params[i] && params[i].keyframeSupport) return true;
    }
    return false;
  }

  function recordRuntimeDiscovery(hostId, payload) {
    if (!state.initialized) loadDiskInventory();
    hostId = hostId === 'AEFT' ? 'AEFT' : 'PPRO';
    payload = payload || {};
    var rawList = payload.plugins || payload.thirdPartyEffects || payload.effectsList || [];
    state.runtimeProbed[hostId] = true;
    state.lastRuntimeDiscoveryAt[hostId] = new Date().toISOString();
    state.rawHostEffectLists[hostId] = rawList.slice();
    applyRuntimeListToRecords(hostId, rawList);

    // Also allow keyed candidate map e.g. payload.candidates = { s_shake: { available: true, matchName: 'S_Shake', parameters: [...] } }
    if (payload.candidates && typeof payload.candidates === 'object') {
      for (var ck in payload.candidates) {
        if (!Object.prototype.hasOwnProperty.call(payload.candidates, ck) || !state.records[ck]) continue;
        var info = payload.candidates[ck];
        var rec = state.records[ck];
        rec.runtimeAvailable[hostId] = !!info.available;
        if (info.matchName) rec.runtimeMatchNames[hostId] = info.matchName;
        if (info.displayName) rec.runtimeDisplayNames[hostId] = info.displayName;
        if (info.parameters) {
          rec.parameters[hostId] = info.parameters;
          rec.keyframeSupport[hostId] = hasAnyKeyframeableParam(info.parameters);
        }
        if (info.insertable !== undefined) rec.insertable[hostId] = !!info.insertable;
        if (info.verified) rec.verified[hostId] = true;
      }
    }

    recomputeAllStatuses();
    return getSummary(hostId);
  }

  function recordParameterInspection(hostId, pluginId, inspection) {
    if (!state.initialized) loadDiskInventory();
    hostId = hostId === 'AEFT' ? 'AEFT' : 'PPRO';
    var rec = state.records[pluginId];
    if (!rec || !inspection) return null;
    if (inspection.matchName) rec.runtimeMatchNames[hostId] = inspection.matchName;
    if (inspection.displayName) rec.runtimeDisplayNames[hostId] = inspection.displayName;
    if (inspection.parameters) {
      rec.parameters[hostId] = inspection.parameters;
      rec.keyframeSupport[hostId] = hasAnyKeyframeableParam(inspection.parameters);
    }
    if (inspection.insertable !== undefined) rec.insertable[hostId] = !!inspection.insertable;
    if (inspection.available !== undefined) rec.runtimeAvailable[hostId] = !!inspection.available;
    if (inspection.verified) rec.verified[hostId] = true;
    recomputeStatus(rec, hostId);
    state.cachedSummaries = {};
    return rec;
  }

  function recordRuntimeVerification(hostId, pluginId, result) {
    if (!state.initialized) loadDiskInventory();
    hostId = hostId === 'AEFT' ? 'AEFT' : 'PPRO';
    var rec = state.records[pluginId];
    if (!rec) return null;
    if (result && result.ok) {
      rec.runtimeAvailable[hostId] = true;
      rec.insertable[hostId] = true;
      rec.verified[hostId] = true;
      if (result.matchName) rec.runtimeMatchNames[hostId] = result.matchName;
      if (result.parameters) rec.parameters[hostId] = result.parameters;
    }
    recomputeStatus(rec, hostId);
    state.cachedSummaries = {};
    return rec;
  }

  function getRecord(pluginId) {
    if (!state.initialized) loadDiskInventory();
    return state.records[pluginId] || null;
  }

  function getAllRecords() {
    if (!state.initialized) loadDiskInventory();
    var out = [], k;
    for (k in state.records) {
      if (Object.prototype.hasOwnProperty.call(state.records, k)) out.push(state.records[k]);
    }
    return out;
  }

  function getSummary(hostId) {
    if (!state.initialized) loadDiskInventory();
    hostId = hostId || 'PPRO';
    if (state.cachedSummaries[hostId]) return state.cachedSummaries[hostId];

    var all = getAllRecords();
    var sapphire = [], continuum = [], other = [];
    var counts = {
      totalTracked: all.length,
      diskDetected: 0,
      runtimeDetected: 0,
      verified: 0,
      unsupported: 0,
      notInstalled: 0
    };

    for (var i = 0; i < all.length; i++) {
      var r = all[i];
      var st = r.statusByHost[hostId] || STATUS.NOT_INSTALLED;
      if (r.diskDetected) counts.diskDetected++;
      if (r.runtimeAvailable[hostId]) counts.runtimeDetected++;
      if (st === STATUS.VERIFIED_PLUGIN) counts.verified++;
      else if (st === STATUS.UNSUPPORTED) counts.unsupported++;
      else if (st === STATUS.NOT_INSTALLED) counts.notInstalled++;

      var view = {
        id: r.id,
        displayName: r.displayName,
        vendor: r.vendor,
        suite: r.suite,
        version: r.version,
        status: st,
        diskDetected: r.diskDetected,
        runtimeAvailable: !!r.runtimeAvailable[hostId],
        matchName: r.runtimeMatchNames[hostId] || (r.matchNameCandidates && r.matchNameCandidates[0]) || null,
        performanceCost: r.performanceCost,
        proprietaryUI: r.proprietaryUI,
        paramCount: r.parameters[hostId] ? r.parameters[hostId].length : 0
      };
      if (r.suite === 'sapphire') sapphire.push(view);
      else if (r.suite === 'continuum') continuum.push(view);
      else other.push(view);
    }

    var sum = {
      hostId: hostId,
      lastDiskScanAt: state.lastDiskScanAt,
      lastRuntimeDiscoveryAt: state.lastRuntimeDiscoveryAt[hostId],
      runtimeProbed: state.runtimeProbed[hostId],
      counts: counts,
      vendorGroups: state.vendorGroups,
      extensions: state.extensions,
      sapphire: sapphire,
      continuum: continuum,
      other: other
    };
    state.cachedSummaries[hostId] = sum;
    return sum;
  }

  function refresh(hostBridge, opts, cb) {
    if (typeof opts === 'function') { cb = opts; opts = {}; }
    opts = opts || {};
    if (!state.initialized || opts.reloadDisk) loadDiskInventory(opts.inventory);

    var hostId = hostBridge && hostBridge.getHostId ? hostBridge.getHostId() : 'BROWSER';
    if (!hostBridge || hostId === 'BROWSER') {
      if (cb) cb({ ok: false, diskOnly: true, summary: getSummary('PPRO'), reason: 'Standalone browser mode: disk discovery loaded; runtime discovery requires Adobe host.' });
      return;
    }
    var fnName = (hostId === 'AEFT') ? 'ae_discoverPlugins' : 'tmDiscoverPlugins';
    hostBridge.callHost(fnName, {}, function (res) {
      if (res && res.ok) {
        recordRuntimeDiscovery(hostId, res);
        if (cb) cb({ ok: true, summary: getSummary(hostId), raw: res });
      } else {
        if (cb) cb({ ok: false, summary: getSummary(hostId), error: (res && res.error) || 'Host plugin discovery failed.' });
      }
    });
  }

  function resetForTest() {
    state.initialized = false;
    state.lastDiskScanAt = null;
    state.lastRuntimeDiscoveryAt = { PPRO: null, AEFT: null };
    state.runtimeProbed = { PPRO: false, AEFT: false };
    state.rawHostEffectLists = { PPRO: [], AEFT: [] };
    state.cachedSummaries = {};
    seedCatalog();
    recomputeAllStatuses();
  }

  var api = {
    PLUGIN_KINDS: PLUGIN_KINDS,
    STATUS: STATUS,
    CANDIDATE_CATALOG: CANDIDATE_CATALOG,
    normName: normName,
    classifyPluginType: classifyPluginType,
    loadDiskInventory: loadDiskInventory,
    recordRuntimeDiscovery: recordRuntimeDiscovery,
    recordParameterInspection: recordParameterInspection,
    recordRuntimeVerification: recordRuntimeVerification,
    getRecord: getRecord,
    getAllRecords: getAllRecords,
    getSummary: getSummary,
    refresh: refresh,
    resetForTest: resetForTest
  };

  TM.pluginDiscovery = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
}(typeof window !== 'undefined' ? window : globalThis));
