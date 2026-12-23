import type { ConfigContext, ExpoConfig } from 'expo/config';

// Release builds are fully offline, enforced by the OS: Android never grants
// the INTERNET permission. Development builds keep it because Metro needs it.
// Set SAMIZDAT_RELEASE=1 when building a release.
const isRelease = process.env.SAMIZDAT_RELEASE === '1';

// Two plugins write the camera permission text, so both must use the same one. Turning it off in
// expo-image-picker would block the camera on Android and break duel code scanning.
const cameraPermission = 'Samizdat uses the camera to scan duel codes from the other player.';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'samizdat',
  slug: 'samizdat',
  version: '1.0.1',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'samizdat',
  userInterfaceStyle: 'automatic',
  ios: {
    icon: './assets/expo.icon',
  },
  android: {
    package: 'io.github.stomatopoda_arcade.samizdat',
    versionCode: 2,
    adaptiveIcon: {
      backgroundColor: '#C8321E',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    ...(isRelease ? { blockedPermissions: ['android.permission.INTERNET'] } : {}),
  },
  web: {
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    './plugins/with-release-signing',
    [
      'expo-camera',
      {
        cameraPermission,
        // Duels only scan QR codes: no video recording, so no microphone.
        microphonePermission: false,
        recordAudioAndroid: false,
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Samizdat opens your photos so you can choose art for sets you build.',
        cameraPermission,
        microphonePermission: false,
      },
    ],
    [
      'expo-splash-screen',
      {
        backgroundColor: '#C8321E',
        image: './assets/images/splash-icon.png',
        imageWidth: 140,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
