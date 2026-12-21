import { useState } from 'react'
import { timeUpInstant, useStint } from '@/data'
import { STORY_NOW } from '@/data/story-fixture'
import App from '../App'

/**
 * The app on a clock a story moves by hand, for flows where time passes. The buttons sit over the app's frame and
 * are for stories only; play functions use `fireEvent.click` on them, so focus and open popups are left alone.
 */
export function FakeClockFrame() {
  const [now, setNow] = useState(STORY_NOW)
  const live = useStint()
  const advance = (ms: number) => setNow((at) => new Date(at.getTime() + ms))
  const toTimeUp = () => {
    const instant = live === undefined ? undefined : timeUpInstant(live.clock)
    if (instant !== undefined) setNow(new Date(instant))
  }
  return (
    <>
      <App now={now} />
      <div data-modal-screen className="fixed top-0 left-0 z-60 flex gap-4 text-12 opacity-60">
        <button type="button" onClick={() => advance(1000)}>
          Advance 1 second
        </button>
        <button type="button" onClick={() => advance(60_000)}>
          Advance 1 minute
        </button>
        <button type="button" onClick={toTimeUp}>
          Advance to time&apos;s up
        </button>
      </div>
    </>
  )
}
