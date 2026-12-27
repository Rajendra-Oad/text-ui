// Generic cross-platform fallback fonts (no personal paths or machine scans).
// At runtime inside Adobe CEP, js/services/local-scanner.js dynamically loads
// the current user's installed system/Adobe fonts in memory without writing to disk.
// Format: [family, style, postScriptName, source(u=downloaded,a=adobe,s=system), filePath]
window.TM_SYSTEM_FONTS = [
  ["Arial", "Bold", "Arial-BoldMT", "s", ""],
  ["Arial", "Regular", "ArialMT", "s", ""],
  ["Courier New", "Bold", "CourierNewPS-BoldMT", "s", ""],
  ["Courier New", "Regular", "CourierNewPSMT", "s", ""],
  ["Georgia", "Bold", "Georgia-Bold", "s", ""],
  ["Georgia", "Regular", "Georgia", "s", ""],
  ["Helvetica", "Bold", "Helvetica-Bold", "s", ""],
  ["Helvetica", "Regular", "Helvetica", "s", ""],
  ["Impact", "Regular", "Impact", "s", ""],
  ["Inter", "Bold", "Inter-Bold", "s", ""],
  ["Inter", "Regular", "Inter-Regular", "s", ""],
  ["Segoe UI", "Bold", "SegoeUI-Bold", "s", ""],
  ["Segoe UI", "Regular", "SegoeUI", "s", ""],
  ["Tahoma", "Bold", "Tahoma-Bold", "s", ""],
  ["Tahoma", "Regular", "Tahoma", "s", ""],
  ["Times New Roman", "Bold", "TimesNewRomanPS-BoldMT", "s", ""],
  ["Times New Roman", "Regular", "TimesNewRomanPSMT", "s", ""],
  ["Trebuchet MS", "Bold", "TrebuchetMS-Bold", "s", ""],
  ["Trebuchet MS", "Regular", "TrebuchetMS", "s", ""],
  ["Verdana", "Bold", "Verdana-Bold", "s", ""],
  ["Verdana", "Regular", "Verdana", "s", ""]
];
