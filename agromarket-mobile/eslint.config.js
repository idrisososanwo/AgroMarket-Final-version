// eslint.config.js for Expo SDK 58 / Flat Config
const expoConfig = require('eslint-config-expo/flat');

module.exports = [
  ...expoConfig,
  {
    ignores: ['node_modules/**', '.expo/**', 'dist/**', 'assets/**'],
  },
];
