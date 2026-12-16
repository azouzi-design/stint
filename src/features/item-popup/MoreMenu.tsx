import type { ReactNode } from 'react'
import { IconButton } from '@/ui/IconButton'
import { DotGrid1x3HorizontalIcon } from '@/ui/icons/DotGrid1x3HorizontalIcon'
import { Menu, MenuContent, MenuTrigger } from '@/ui/Menu'

/** The `⋯` button of a popup header and its menu. */
export function MoreMenu({ children }: { readonly children: ReactNode }) {
  return (
    <Menu>
      <MenuTrigger asChild>
        <IconButton aria-label="More actions" className="text-foreground-secondary" icon={<DotGrid1x3HorizontalIcon />} />
      </MenuTrigger>
      <MenuContent align="end">{children}</MenuContent>
    </Menu>
  )
}
