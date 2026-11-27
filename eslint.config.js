const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  ...expo,
  { ignores: ['coverage/**', 'dist/**', 'owner-web/dist/**'] },
  {
    // All user-facing text comes from src/i18n/locales through t(). Props like hrefs and testIDs are allowed.
    files: ['app/**/*.{js,jsx,ts,tsx}', 'src/features/**/*.{js,jsx,ts,tsx}'],
    ignores: ['**/__tests__/**', '**/*.test.{js,jsx,ts,tsx}'],
    rules: { 'react/jsx-no-literals': ['error', { noStrings: true, ignoreProps: true }] },
  },
]);
