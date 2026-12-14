import type { ItemIconKey } from '@/lib/calendar-item'
import { Bell2Icon } from '@/ui/icons/Bell2Icon'
import { Calendar1Icon } from '@/ui/icons/Calendar1Icon'
import { CircleCheckIcon } from '@/ui/icons/CircleCheckIcon'
import { LoaderIcon } from '@/ui/icons/LoaderIcon'
import { SquareCheckIcon } from '@/ui/icons/SquareCheckIcon'
import { SquarePlaceholderIcon } from '@/ui/icons/SquarePlaceholderIcon'
import { TextEditIcon } from '@/ui/icons/TextEditIcon'
import { StintMark } from '@/ui/StintMark'

/** The 14 px icon an item shows in a block or row. */
export function ItemIcon({ icon }: { readonly icon: ItemIconKey }) {
  switch (icon) {
    case 'stint':
      return <StintMark size={14} />
    case 'event':
      return <Calendar1Icon size={14} />
    case 'task-open':
      return <SquarePlaceholderIcon size={14} />
    case 'task-done':
      return <SquareCheckIcon size={14} />
    case 'process-running':
      return <LoaderIcon size={14} />
    case 'process-done':
    case 'goal':
      return <CircleCheckIcon size={14} />
    case 'note':
      return <TextEditIcon size={14} />
    case 'reminder':
      return <Bell2Icon size={14} />
    default: {
      const unreachable: never = icon
      return unreachable
    }
  }
}
