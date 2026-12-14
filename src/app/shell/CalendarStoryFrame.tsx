import { useEffect, type ReactNode } from 'react'
import { STORY_NOW } from '@/data/story-fixture'
import { NowProvider } from '../clock'
import { startKeyListener } from '../shortcuts/registry'
import { AppShell } from './AppShell'
import { SidePanel } from './SidePanel'
import { useAppShortcuts } from './useAppShortcuts'

/** Story frame for a calendar view: the real card and side panel, the real key listener and a clock fixed at `STORY_NOW`. */
export function CalendarStoryFrame({ children }: { readonly children: ReactNode }) {
  useEffect(() => startKeyListener(), [])
  useAppShortcuts()
  return (
    <NowProvider now={STORY_NOW}>
      <AppShell calendar={children} sidePanel={<SidePanel />} bottomBar={null} />
    </NowProvider>
  )
}
