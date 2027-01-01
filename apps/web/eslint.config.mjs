import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Hộp của trình duyệt khác giao diện ứng dụng. Dùng `askDiscard` hoặc `ConfirmAction`.
      'no-alert': 'error',
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    // Báo cáo của test giao diện.
    'test-results/**',
  ]),
]);

export default eslintConfig;
