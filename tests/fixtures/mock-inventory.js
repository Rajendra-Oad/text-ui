'use strict';

// Synthetic, privacy-safe disk inventory fixture for automated Node tests and matrix audits.
// Contains zero real user paths, personal fonts, or machine-specific installs.
module.exports = {
  scannedAt: '2026-01-01T00:00:00.000Z',
  paths: {
    pproRoot: '/mock/Adobe/Premiere Pro 2023',
    pproPlugins: '/mock/Adobe/Premiere Pro 2023/PlugIns',
    pproPresets: '/mock/Adobe/Premiere Pro 2023/Presets',
    pproSettings: '/mock/Adobe/Premiere Pro 2023/Settings',
    pproEssentialGraphics: '/mock/Adobe/Premiere Pro 2023/Essential Graphics',
    aeRoot: '/mock/Adobe/After Effects 2023/Support Files',
    aePlugins: '/mock/Adobe/After Effects 2023/Support Files/Plug-ins',
    aePresets: '/mock/Adobe/After Effects 2023/Support Files/Presets',
    mediacore: '/mock/Adobe/Common/Plug-ins/7.0/MediaCore'
  },
  installedSuites: {
    sapphire: {
      displayName: 'Boris FX Sapphire Plug-ins (Mock Fixture)',
      version: '16.502',
      installLocation: '/mock/plugins/Sapphire/'
    },
    continuum: {
      displayName: 'Boris FX Continuum (Mock Fixture)',
      version: '16.5.3',
      installLocation: '/mock/plugins/Continuum/'
    },
    mochpro: {
      displayName: 'Boris FX Mocha Pro (Mock Fixture)',
      version: '10.05.38',
      installLocation: '/mock/plugins/MochaPro/'
    }
  },
  native: {
    PPRO: [
      { name: 'Gaussian Blur', category: 'Blur & Sharpen', file: 'GaussianBlur.aex', textCompat: true, status: 'Detected on Disk' },
      { name: 'Directional Blur', category: 'Blur & Sharpen', file: 'DirectionalBlur.aex', textCompat: true, status: 'Detected on Disk' }
    ],
    AEFT: [
      { name: 'Gaussian Blur', category: 'Blur & Sharpen', file: 'GaussianBlur.aex', textCompat: true, status: 'Detected on Disk' }
    ]
  },
  thirdParty: [
    {
      id: 'sapphire',
      name: 'Boris FX Sapphire',
      vendor: 'Boris FX',
      version: '16.502',
      binaryCount: 3,
      totalUnique: 3,
      items: ['S_Shake', 'S_Glow', 'S_Rays'],
      status: 'Detected on Disk',
      hosts: 'PPRO+AEFT',
      gpu: 'Optional / OpenCL-CUDA',
      location: '/mock/Adobe/Common/Plug-ins/7.0/MediaCore/BorisFX/Sapphire Plug-ins'
    },
    {
      id: 'continuum',
      name: 'Boris FX Continuum',
      vendor: 'Boris FX',
      version: '16.5.3',
      binaryCount: 3,
      totalUnique: 3,
      items: ['BCC Video Glitch', 'BCC Light Sweep', 'BCC Title Studio'],
      status: 'Detected on Disk',
      hosts: 'PPRO+AEFT',
      gpu: 'Mixed CPU/GPU',
      location: '/mock/Adobe/Common/Plug-ins/7.0/MediaCore/Continuum Plug-ins'
    },
    {
      id: 'mochpro',
      name: 'Boris FX Mocha Pro',
      vendor: 'Boris FX',
      version: '10.05.38',
      binaryCount: 1,
      totalUnique: 1,
      items: ['Mocha Pro'],
      status: 'Manual Application Required',
      hosts: 'PPRO+AEFT',
      gpu: 'Custom UI / Planar Tracker',
      location: '/mock/Adobe/Common/Plug-ins/7.0/MediaCore/BorisFX/MochaPro2023'
    },
    {
      id: 'rg-universe-runtime',
      name: 'Red Giant Universe',
      vendor: 'Maxon / Red Giant',
      version: '5.1 (Runtime DLL only)',
      binaryCount: 0,
      totalUnique: 0,
      items: ['Universe 5.1 Runtime Only (no .aex/.prm effect binaries in MediaCore)'],
      status: 'Unsupported',
      hosts: 'Runtime Only',
      gpu: 'Runtime DLL present; effect plugins not installed',
      location: '/mock/Red Giant/Universe'
    }
  ],
  extensions: [
    {
      id: 'mock-cep-ext',
      name: 'Sample CEP Extension',
      version: '1.0.0',
      hosts: 'PPRO+AEFT',
      scope: 'CEP',
      kind: 'CEP Extension'
    },
    {
      id: 'mock-scriptui',
      name: 'Sample ScriptUI Panel',
      version: '1.0.0',
      hosts: 'AEFT',
      scope: 'ScriptUI',
      kind: 'ScriptUI Panel'
    }
  ],
  presets: {
    aeTotal: 0,
    aeGroups: [],
    pproTotal: 0,
    pproFiles: [],
    mogrtTotal: 0,
    mogrtGroups: []
  }
};
