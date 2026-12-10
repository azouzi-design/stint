// Compile time checks only, never imported: `tsc -b` fails if these stop being type errors.
import { IconButton } from './IconButton'
import { CloseIcon } from './stories/placeholder-icons'

export function IconButtonWithoutLabel() {
  // @ts-expect-error aria-label is required on an icon only button
  return <IconButton icon={<CloseIcon />} />
}
