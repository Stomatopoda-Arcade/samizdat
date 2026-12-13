// https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The bundled demo set (assets/sets/demo.zip) is loaded with expo-asset.
config.resolver.assetExts.push('zip');

module.exports = config;
