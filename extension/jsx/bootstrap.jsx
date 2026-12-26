// Minimal ES3 startup loader. Never touches Premiere or After Effects DOM at load time.
function tmLoadTextMotionHostV2(hostFilePath) {
  try {
    if (typeof $ !== 'undefined' && $._TMN_ && typeof $._TMN_.getRuntimeInfo === 'function') {
      return 'OK|HOST_ALREADY_LOADED';
    }
    if (!hostFilePath) {
      return 'ERR|EXTENSION_PATH_REQUIRED';
    }
    var hostFile = new File(String(hostFilePath));
    if (!hostFile.exists) {
      return 'ERR|HOST_SCRIPT_MISSING|' + hostFile.fsName;
    }
    $.evalFile(hostFile);
    if (typeof $ === 'undefined' || !$._TMN_ || typeof $._TMN_.getRuntimeInfo !== 'function') {
      return 'ERR|HOST_SCRIPT_DID_NOT_INITIALIZE';
    }
    return 'OK|HOST_LOADED';
  } catch (e) {
    return 'ERR|HOST_LOAD_FAILED|' + e.toString();
  }
}
