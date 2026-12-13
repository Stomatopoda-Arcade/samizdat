// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended');

// Samizdat is fully offline: networking APIs are banned in app code.
const NETWORK_MESSAGE = 'Samizdat is fully offline and must not make network requests.';
const NETWORK_GLOBALS = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'];

module.exports = defineConfig([
  expoConfig,
  eslintPluginPrettierRecommended,
  {
    ignores: ['dist/*', '.expo/*', 'node_modules/*', 'coverage/*'],
  },
  {
    files: ['app/**/*.{js,jsx,ts,tsx}', 'src/**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...NETWORK_GLOBALS.map((name) => ({ name, message: NETWORK_MESSAGE })),
      ],
      'no-restricted-properties': [
        'error',
        ...['globalThis', 'window', 'global', 'self'].flatMap((object) =>
          NETWORK_GLOBALS.map((property) => ({ object, property, message: NETWORK_MESSAGE })),
        ),
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'expo/fetch', message: NETWORK_MESSAGE },
            { name: 'expo-updates', message: NETWORK_MESSAGE },
            { name: 'expo-web-browser', message: NETWORK_MESSAGE },
            { name: 'axios', message: NETWORK_MESSAGE },
          ],
        },
      ],
    },
  },
  {
    // jest.mock factories are hoisted above imports, so they load modules with require().
    files: ['**/__tests__/**/*.{ts,tsx}'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
]);
