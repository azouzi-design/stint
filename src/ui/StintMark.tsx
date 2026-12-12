import { a11yProps } from './icons/a11y'
import { DEFAULT_ICON_SIZE } from './icons/sizes'
import type { IconProps } from './icons/Icon'

type StintMarkProps = Omit<IconProps, 'filled'>

// The Stint logomark (Figma: logomark-stint). A brand mark, not a Central icon, so it is written by hand
// and never touched by `npm run icons:sync`. Forty pixels on a 9 by 9 grid inside a 12 unit box.
const PIXELS = 'M1.5 1.5h1v1h-1zM3.5 1.5h1v1h-1zM4.5 1.5h1v1h-1zM6.5 1.5h1v1h-1zM7.5 1.5h1v1h-1zM9.5 1.5h1v1h-1zM2.5 2.5h1v1h-1zM4.5 2.5h1v1h-1zM5.5 2.5h1v1h-1zM6.5 2.5h1v1h-1zM8.5 2.5h1v1h-1zM1.5 3.5h1v1h-1zM3.5 3.5h1v1h-1zM7.5 3.5h1v1h-1zM9.5 3.5h1v1h-1zM1.5 4.5h1v1h-1zM2.5 4.5h1v1h-1zM8.5 4.5h1v1h-1zM9.5 4.5h1v1h-1zM2.5 5.5h1v1h-1zM8.5 5.5h1v1h-1zM1.5 6.5h1v1h-1zM2.5 6.5h1v1h-1zM8.5 6.5h1v1h-1zM9.5 6.5h1v1h-1zM1.5 7.5h1v1h-1zM3.5 7.5h1v1h-1zM7.5 7.5h1v1h-1zM9.5 7.5h1v1h-1zM2.5 8.5h1v1h-1zM4.5 8.5h1v1h-1zM5.5 8.5h1v1h-1zM6.5 8.5h1v1h-1zM8.5 8.5h1v1h-1zM1.5 9.5h1v1h-1zM3.5 9.5h1v1h-1zM4.5 9.5h1v1h-1zM6.5 9.5h1v1h-1zM7.5 9.5h1v1h-1zM9.5 9.5h1v1h-1z'

/** The Stint logomark. Takes the same `size`, color and accessibility rules as an icon; same props as an icon without `filled`. */
export function StintMark({ size = DEFAULT_ICON_SIZE, ...props }: StintMarkProps) {
  return (
    <svg {...a11yProps(props)} {...props} viewBox="0 0 12 12" fill="currentColor" width={size} height={size}>
      <path d={PIXELS} />
    </svg>
  )
}
