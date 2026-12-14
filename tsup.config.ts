import { defineConfig } from 'tsup';

// One ESM and one CommonJS build. The JSON data files are bundled in, so the package has no runtime dependencies.
export default defineConfig({
  entry: ['src/index.ts', 'src/tools/*.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  splitting: true,
  sourcemap: true,
  clean: true,
  target: 'es2022',
});
