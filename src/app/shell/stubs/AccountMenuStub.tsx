import { useUser } from '@/data'
import { initialsOf } from '@/lib/initials'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/ui/Menu'
import { SettingsGear1Icon } from '@/ui/icons'
import { useScope } from '../../shortcuts/hooks'
import type { OverlayControl } from '../BottomBar'

/** The avatar and its menu. Feature 24 fills in Settings and sign out. */
export function AccountMenuStub({ open, onOpenChange }: OverlayControl) {
  const user = useUser()
  useScope('account-menu', open)
  if (user === null) return null

  return (
    <Menu open={open} onOpenChange={onOpenChange}>
      <MenuTrigger asChild>
        <button
          type="button"
          aria-label={`Account menu, ${user.name}`}
          className="flex size-36 shrink-0 items-center justify-center rounded-full border border-border bg-background text-12 font-medium text-foreground shadow-sm outline-hidden select-none not-aria-expanded:hover:bg-border focus-visible:shadow-focus aria-expanded:bg-border"
        >
          {initialsOf(user.name, user.email)}
        </button>
      </MenuTrigger>
      <MenuContent align="end" side="top">
        <MenuItem icon={<SettingsGear1Icon />} disabled>
          Settings
          <span className="ml-8 text-foreground-tertiary">Coming soon</span>
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}
