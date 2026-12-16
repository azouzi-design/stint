// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from "eslint-plugin-storybook";

import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  // `.claude` holds installed agent skills, whose example files are not project code.
  globalIgnores(['dist', '.claude']), {
  files: ['**/*.{ts,tsx}'],
  extends: [
    js.configs.recommended,
    tseslint.configs.recommended,
    reactHooks.configs.flat.recommended,
    reactRefresh.configs.vite,
  ],
  languageOptions: {
    globals: globals.browser,
  },
}, {
  // Screens and design system parts read data through the hooks in `src/data`, never a store (spec 0004).
  files: ['src/features/**/*.{ts,tsx}', 'src/ui/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-imports': ['error', {
      patterns: [
        { group: ['**/data/data-store', '**/data/session-store'], message: 'Read data through the hooks in @/data, not a store.' },
        { group: ['**/app/view/view-store', '**/app/shortcuts/registry'], message: 'Use the hooks exported from @/app, not the view store or the registry (spec 0005).' },
      ],
    }],
  },
}, ...storybook.configs["flat/recommended"]])
