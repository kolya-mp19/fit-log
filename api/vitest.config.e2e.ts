import { randomBytes } from 'node:crypto';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    env: { JWT_SECRET: randomBytes(32).toString('hex') },
    root: './',
    include: ['**/*.e2e-spec.ts'],
  },
});
