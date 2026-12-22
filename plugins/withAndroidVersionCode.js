/**
 * Expo config plugin: Android versionCode from the environment.
 *
 * CI sets CHORDSET_VERSION_CODE to a number that grows on every run, so a newer
 * APK always installs over an older one. Without it the value in app.json is kept.
 */
const MAX_VERSION_CODE = 2100000000; // Google Play limit

function readVersionCode(value) {
  if (value === undefined || value === '') return null;
  const code = Number(value);
  if (!Number.isInteger(code) || code < 1 || code > MAX_VERSION_CODE) {
    throw new Error(`[withAndroidVersionCode] invalid CHORDSET_VERSION_CODE: "${value}"`);
  }
  return code;
}

module.exports = function withAndroidVersionCode(config) {
  const versionCode = readVersionCode(process.env.CHORDSET_VERSION_CODE);
  if (versionCode !== null) config.android = { ...config.android, versionCode };
  return config;
};

module.exports.readVersionCode = readVersionCode;
