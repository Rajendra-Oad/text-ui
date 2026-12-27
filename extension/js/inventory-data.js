// Empty privacy-safe fallback inventory schema (no personal paths or machine scans).
// At runtime inside Adobe CEP, js/services/local-scanner.js populates this object
// dynamically in memory from the user's own system and Adobe directories.
window.TM_INVENTORY = {
  scannedAt: null,
  paths: {},
  installedSuites: {},
  native: {
    PPRO: [],
    AEFT: []
  },
  thirdParty: [],
  extensions: [],
  presets: {
    aeTotal: 0,
    aeGroups: [],
    pproTotal: 0,
    pproFiles: [],
    mogrtTotal: 0,
    mogrtGroups: []
  }
};
