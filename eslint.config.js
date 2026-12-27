const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      'dist/*',
      'backend/functions/**',
      'database/**',
      'node_modules/**',
      '.expo/**',
      'components/**',
      'constants/**',
    ],
  },
]);