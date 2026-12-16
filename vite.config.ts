/// <reference types="vitest/config" />
// Main app (src/, served at /). The prototype has its own config: vite.prototype.config.ts.
import path from 'node:path';
import { defineConfig } from 'vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import svgr from 'vite-plugin-svgr';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
const dirname = import.meta.dirname;
const alias = { '@': path.resolve(dirname, './src') };

export default defineConfig({
  // React Compiler runs in dev, the production build and Storybook alike (spec 0001).
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss(), svgr()],
  resolve: { alias },
  // The notes editor loads lazily; bundling it up front stops a reload in the middle of a browser test run.
  optimizeDeps: { include: ['@tiptap/react', '@tiptap/starter-kit'] },
  test: {
    projects: [
      {
        extends: true,
        plugins: [
          // Runs the stories defined in the Storybook config as browser tests.
          // See https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
          storybookTest({ configDir: path.join(dirname, '.storybook') }),
        ],
        test: {
          name: 'storybook',
          setupFiles: ['.storybook/vitest.setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            // A desktop window, so layout stories measure the real shell; a story can resize with page.viewport.
            instances: [{ browser: 'chromium', viewport: { width: 1440, height: 880 } }],
          },
        },
      },
      {
        // Hooks that need a real DOM (timers, visibility, focus), compiled like the app. The `.tsx` ending keeps
        // these files out of the Node `unit` project.
        extends: true,
        optimizeDeps: { include: ['react-dom/client'] },
        test: {
          name: 'hooks',
          include: ['src/**/*.browser.test.tsx'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
      {
        // Pure logic in Node. No `extends`: React Compiler and svgr stay out of unit tests.
        resolve: { alias },
        test: {
          name: 'unit',
          environment: 'node',
          // Fixed zone with two clock changes a year, so date tests mean the same everywhere (spec 0004).
          env: { TZ: 'Europe/Paris' },
          include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
        },
      },
    ],
  },
});
