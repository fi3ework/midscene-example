import 'dotenv/config';
import { defineConfig } from '@rstest/core';
import MidsceneReporter from './src/reporter';

export default defineConfig({
  include: ['e2e/**/*.test.ts'],
  testTimeout: 1800_000,
  hookTimeout: 60_000,
  reporters: ['default', new MidsceneReporter()],
});
