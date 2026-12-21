import { useAnnouncement } from './announce'

/** The one polite live region, mounted once in the app shell. */
export function LiveAnnouncer() {
  const { text, count } = useAnnouncement()
  return (
    <div data-announcer aria-live="polite" aria-atomic className="sr-only">
      {/* A trailing space on every other message makes the same words read again. */}
      {text}
      {count % 2 === 0 ? '' : ' '}
    </div>
  )
}
