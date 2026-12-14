// Compile time checks only, never imported: `tsc -b` fails if these stop being type errors.
import { IconButton } from './IconButton'
import { CrossLargeIcon } from './icons'

export function IconButtonWithoutLabel() {
  // @ts-expect-error aria-label is required on an icon only button
  return <IconButton icon={<CrossLargeIcon />} />
}
