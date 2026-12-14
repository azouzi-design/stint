import type { Preview } from '@storybook/react-vite'
import '../src/index.css'

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },

    a11y: {
      // Every a11y violation fails the story tests.
      test: 'error',
      config: {
        rules: [
          // Known exception, chosen to match Figma: gray `icon` text is below 4.5:1.
          // See "Known accessibility exceptions" in design.md (spec 0002).
          { id: 'color-contrast', enabled: false },
        ],
      },
    },
  },
}

export default preview
