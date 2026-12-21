import { create } from 'zustand'

interface Announcement {
  readonly text: string
  /** Changes with every call, so the same words twice are announced twice. */
  readonly count: number
}

/** The last thing said, read by the `LiveAnnouncer` region. */
export const useAnnouncement = create<Announcement>()(() => ({ text: '', count: 0 }))

/** Says `text` aloud through the polite live region of the app shell. */
export function announce(text: string): void {
  useAnnouncement.setState((state) => ({ text, count: state.count + 1 }))
}
