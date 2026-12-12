import type { ReactNode, SVGProps } from 'react'
import { a11yProps } from './a11y'
import { DEFAULT_ICON_SIZE, type IconSize } from './sizes'

/** Props every Central icon takes: `size` and `filled`, plus any SVG prop that does not set the drawing itself. */
export type IconProps = Omit<
  SVGProps<SVGSVGElement>,
  'width' | 'height' | 'viewBox' | 'fill' | 'stroke' | 'strokeWidth' | 'children'
> & {
  readonly size?: IconSize
  readonly filled?: boolean
}

type IconSvgProps = IconProps & {
  readonly outline: ReactNode
  readonly solid: ReactNode
}

/**
 * The one wrapper behind every generated icon. The box is always 24 units and the stroke 2 units,
 * so the browser scales the stroke with the size (size / 12 px). No `vector-effect`.
 */
export function IconSvg({ filled = false, size = DEFAULT_ICON_SIZE, outline, solid, ...props }: IconSvgProps) {
  return (
    <svg {...a11yProps(props)} {...props} viewBox="0 0 24 24" fill="none" width={size} height={size}>
      {filled ? (
        <g fill="currentColor">{solid}</g>
      ) : (
        <g stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          {outline}
        </g>
      )}
    </svg>
  )
}
