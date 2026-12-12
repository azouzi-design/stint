import type { SVGProps } from 'react'

/** No name means decorative (hidden from screen readers); `aria-label` or `aria-labelledby` makes it an image. */
export function a11yProps(props: SVGProps<SVGSVGElement>): SVGProps<SVGSVGElement> {
  const named = props['aria-label'] !== undefined || props['aria-labelledby'] !== undefined
  return named ? { role: 'img' } : { 'aria-hidden': true, focusable: false }
}
