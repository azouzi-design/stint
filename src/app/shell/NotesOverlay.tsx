import { lazy, Suspense, useLayoutEffect, useRef } from 'react'
import { Dialog } from 'radix-ui'
import { useNotes } from '@/data'
import { NOTES_DIALOG_ATTR, NotesMenu, resolveSelectedNote } from '@/features/notes-view'
import { IconButton } from '@/ui/IconButton'
import { CrossLargeIcon } from '@/ui/icons/CrossLargeIcon'
import { TextEditIcon } from '@/ui/icons/TextEditIcon'
import { useScope } from '../shortcuts/hooks'
import { closePanel, usePanel, useSelectedNoteId } from '../view/hooks'
import { MAIN_ID } from './ids'
import { PanelBoundary } from './PanelBoundary'

const NotesView = lazy(() => import('@/features/notes-view/NotesView'))

/** The grid item of a note, when one is on screen. */
const noteOnGrid = (id: string): HTMLElement | undefined =>
  [...document.querySelectorAll<HTMLElement>(`[data-item="${CSS.escape(id)}"]`)].find((element) =>
    element.checkVisibility(),
  )

/** The Notes dialog, open while `panel` is `notes`. It holds the `notes` scope, so app keys stay quiet behind it. */
export function NotesOverlay() {
  const open = usePanel() === 'notes'
  const notes = useNotes()
  const selectedId = useSelectedNoteId()
  const content = useRef<HTMLDivElement>(null)
  useScope('notes', open)

  // The note that was selected as the dialog opened: where focus returns on close.
  const openedOn = useRef<string | undefined>(undefined)
  const wasOpen = useRef(false)
  useLayoutEffect(() => {
    if (open && !wasOpen.current) openedOn.current = resolveSelectedNote(notes, selectedId).note?.id
    wasOpen.current = open
  }, [notes, open, selectedId])

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && closePanel()}>
      <Dialog.Portal>
        <div className="fixed inset-0 z-50 grid grid-rows-1 place-items-center bg-inverse/20 p-16">
          <Dialog.Content
            ref={content}
            {...{ [NOTES_DIALOG_ATTR]: '' }}
            aria-describedby={undefined}
            onOpenAutoFocus={(event) => {
              // The body focuses its selected row once it has loaded; until then the dialog holds focus.
              event.preventDefault()
              content.current?.focus()
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault()
              const id = openedOn.current
              openedOn.current = undefined
              setTimeout(() => {
                const target = (id === undefined ? undefined : noteOnGrid(id)) ?? document.getElementById(MAIN_ID)
                target?.focus({ preventScroll: true })
              })
            }}
            className="flex h-660 max-h-full min-h-0 w-full max-w-1108 flex-col gap-6 overflow-hidden rounded-16 border border-border bg-background p-6 text-foreground shadow-overlay outline-hidden state-open:animate-popup-in state-closed:animate-popup-out"
          >
            <div className="flex h-36 shrink-0 items-center gap-6">
              <div className="flex min-w-0 flex-1 items-center gap-8 px-10">
                <span aria-hidden className="flex size-18 shrink-0 *:size-full">
                  <TextEditIcon />
                </span>
                <Dialog.Title className="truncate text-14 font-semibold">Notes</Dialog.Title>
              </div>
              <NotesMenu />
              <Dialog.Close asChild>
                <IconButton
                  variant="ghost"
                  aria-label="Close Notes"
                  className="w-38 text-foreground-secondary"
                  icon={<CrossLargeIcon />}
                />
              </Dialog.Close>
            </div>
            <div className="flex min-h-0 flex-1 gap-6">
              <PanelBoundary onClose={closePanel}>
                <Suspense fallback={null}>
                  <NotesView />
                </Suspense>
              </PanelBoundary>
            </div>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
