/** Offline database tests: real migrations applied to PGlite (no Docker). */
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/db/**/*.test.ts'],
  transform: {
    '^.+\\.[jt]sx?$': ['babel-jest', { presets: ['babel-preset-expo'] }],
  },
  moduleNameMapper: {
    '^@/src/(.*)
  },
  testTimeout: 30000,
};: '<rootDir>/frontend/$1',
    '^@/(.*)
  },
  testTimeout: 30000,
};: '<rootDir>/$1',
  },
  testTimeout: 30000,
};