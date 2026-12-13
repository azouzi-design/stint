import { useEffect } from 'react'
import { WeekGrid } from '@/features/week-grid'
import { NowProvider } from './clock'
import { useView } from './view/hooks'
import { AppShell } from './shell/AppShell'
import { AccountMenuStub } from './shell/stubs/AccountMenuStub'
import { BottomBar } from './shell/BottomBar'
import { CalendarPlaceholder } from './shell/CalendarPlaceholder'
import { DateRangeStub } from './shell/stubs/DateRangeStub'
import { NotesOverlay } from './shell/NotesOverlay'
import { SidePanel } from './shell/SidePanel'
import { StintBarStub } from './shell/stubs/StintBarStub'
import { useAppShortcuts } from './shell/useAppShortcuts'
import { startKeyListener } from './shortcuts/registry'

/** The composition root: starts the one key listener, fills every shell slot and attaches the app wide shortcuts. */
export default function App() {
  useEffect(() => startKeyListener(), [])
  useAppShortcuts()
  const view = useView()
  return (
    <NowProvider>
      <AppShell
        calendar={view === 'week' ? <WeekGrid /> : <CalendarPlaceholder />}
        sidePanel={<SidePanel />}
        overlay={<NotesOverlay />}
        bottomBar={
          <BottomBar
            dateRange={(control) => <DateRangeStub {...control} />}
            stintSlot={<StintBarStub />}
            account={(control) => <AccountMenuStub {...control} />}
          />
        }
      />
    </NowProvider>
  )
}
