import js from '@eslint/js'
import ts from 'typescript-eslint'
import globals from 'globals'
export default ts.config(
  { ignores: ['dist/**', 'node_modules/**', 'test-results/**', 'review/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    files: ['**/*.{js,ts,tsx,mjs}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }] },
  },
)
