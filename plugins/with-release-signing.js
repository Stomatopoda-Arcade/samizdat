// Signs Android release builds with the upload key named in
// ~/.gradle/gradle.properties, so the keystore and its passwords stay out of
// the repo and out of the generated android/ folder:
//
//   SAMIZDAT_UPLOAD_STORE_FILE=/absolute/path/to/samizdat-release.jks
//   SAMIZDAT_UPLOAD_KEY_ALIAS=samizdat
//   SAMIZDAT_UPLOAD_STORE_PASSWORD=...
//   SAMIZDAT_UPLOAD_KEY_PASSWORD=...
//
// Without those properties a release build fails at signing rather than
// quietly falling back to the debug key.
const { withAppBuildGradle } = require('expo/config-plugins');

const RELEASE_SIGNING_CONFIG = `
        release {
            if (project.hasProperty('SAMIZDAT_UPLOAD_STORE_FILE')) {
                storeFile file(SAMIZDAT_UPLOAD_STORE_FILE)
                storePassword SAMIZDAT_UPLOAD_STORE_PASSWORD
                keyAlias SAMIZDAT_UPLOAD_KEY_ALIAS
                keyPassword SAMIZDAT_UPLOAD_KEY_PASSWORD
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (config) => {
    let gradle = config.modResults.contents;
    if (gradle.includes('SAMIZDAT_UPLOAD_STORE_FILE')) return config;

    const withConfig = gradle.replace(
      /(signingConfigs\s*\{\s*debug\s*\{[^}]*\})/,
      `$1${RELEASE_SIGNING_CONFIG}`,
    );
    const withRelease = withConfig.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/,
      '$1signingConfig signingConfigs.release',
    );
    if (withConfig === gradle || withRelease === withConfig) {
      throw new Error('with-release-signing: android/app/build.gradle no longer matches the expected template');
    }
    config.modResults.contents = withRelease;
    return config;
  });
};
