/** Live local Supabase tests. Run via `npm run test:integration` (see scripts/run-integration-tests.mjs). */
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/integration/**/*.test.ts'],
  transform: {
    '^.+\\.[jt]sx?$': ['babel-jest', { presets: ['babel-preset-expo'] }],
  },
  transformIgnorePatterns: ['/node_modules/(?!(@supabase)/)'],
  moduleNameMapper: {
    '^@/src/(.*)$': '<rootDir>/frontend/$1',
    '^@/(.*)$': '<rootDir>/$1',
  },
  testTimeout: 60000,
};
