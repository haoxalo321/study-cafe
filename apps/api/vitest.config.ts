import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts'],
    // Chỉ chạy khi có `--coverage`. `include` để file chưa có test nào vẫn hiện 0%.
    coverage: {
      include: ['src/**/*.ts'],
      exclude: ['src/generated/**', '**/__tests__/**', '**/*.module.ts', '**/index.ts', 'src/main.ts'],
      reporter: ['text-summary', 'html', 'json-summary'],
    },
  },
});
