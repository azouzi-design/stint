import { lazy, Suspense } from 'react'
import { Dialog } from 'radix-ui'
import { IconButton } from '@/ui/IconButton'
import { CrossLargeIcon } from '@/ui/icons'
import { useScope } from '../shortcuts/hooks'
import { closePanel, usePanel } from '../view/hooks'
import { MAIN_ID } from './ids'
import { PanelBoundary } from './PanelBoundary'

const NotesBody = lazy(() => import('./stubs/NotesBodyStub'))

/** The Notes dialog, open while `panel` is `notes`. It holds the `notes` scope, so app keys stay quiet behind it. */
export function NotesOverlay() {
  const open = usePanel() === 'notes'
  useScope('notes', open)

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && closePanel()}>
      <Dialog.Portal>
        <div className="fixed inset-0 z-50 grid place-items-center bg-inverse/20 p-16">
          <Dialog.Content
            aria-describedby={undefined}
            onCloseAutoFocus={() => {
              // With nothing to return to, focus lands on the calendar instead of the page.
              setTimeout(() => {
                if (document.activeElement === document.body || document.activeElement === null) {
                  document.getElementById(MAIN_ID)?.focus()
                }
              })
            }}
            className="flex max-h-full w-full max-w-popup-md flex-col overflow-hidden rounded-16 border border-border bg-background shadow-overlay outline-hidden state-open:animate-popup-in state-closed:animate-popup-out"
          >
            <div className="flex h-52 shrink-0 items-center justify-between gap-8 pr-8 pl-16">
              <Dialog.Title className="truncate text-14 font-semibold">Notes</Dialog.Title>
              <Dialog.Close asChild>
                <IconButton variant="ghost" aria-label="Close Notes" icon={<CrossLargeIcon />} />
              </Dialog.Close>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <PanelBoundary onClose={closePanel}>
                <Suspense fallback={null}>
                  <NotesBody />
                </Suspense>
              </PanelBoundary>
            </div>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
