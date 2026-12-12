// Compile time checks only, never imported: `tsc -b` fails if these stop being type errors.
import { IconSvg } from './Icon'

const shapes = <path d="M12 3V21" />

export function IconSizeOutsideTheScale() {
  // @ts-expect-error only 12, 14, 16, 18, 20 and 24 are drawn
  return <IconSvg size={13} outline={shapes} solid={shapes} />
}

export function IconStrokeWidthOverride() {
  // @ts-expect-error the wrapper owns the stroke width
  return <IconSvg strokeWidth={4} outline={shapes} solid={shapes} />
}

export function IconViewBoxOverride() {
  // @ts-expect-error the wrapper owns the box
  return <IconSvg viewBox="0 0 16 16" outline={shapes} solid={shapes} />
}

export function IconChildrenOverride() {
  // @ts-expect-error the shapes come from the icon, not the caller
  return <IconSvg outline={shapes} solid={shapes}>{shapes}</IconSvg>
}
