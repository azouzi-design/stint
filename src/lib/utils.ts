import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// tailwind-merge does not know the v2 tokens (src/index.css). Without this it reads
// `text-12` as a color and drops it next to `text-icon`. Telling it the size, radius
// and shadow names keeps each in its own group so they merge correctly.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['12', '13', '14'],
      radius: ['4', '8', '12', '16', 'full'],
      shadow: ['sm', 'overlay', 'focus'],
    },
  },
})

/** Joins class names and resolves Tailwind conflicts, aware of the v2 tokens. */
export function cn(...inputs: readonly ClassValue[]) {
  return twMerge(clsx(inputs))
}
