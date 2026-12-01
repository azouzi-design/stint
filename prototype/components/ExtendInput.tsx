import { useState } from 'react'
import { parseDuration } from '../lib/session'
import { useStore } from '../store'

/** Time's up: type any duration ("20", "20m", "1.5h") and press Enter to keep going. */
export function ExtendInput() {
  const [text, setText] = useState('')
  const minutes = parseDuration(text)

  return (
    <form
      className="flex h-28 items-center rounded-6 bg-muted pr-2 pl-8 focus-within:ring-1 focus-within:ring-neutral-40"
      onSubmit={(e) => {
        e.preventDefault()
        if (minutes) useStore.getState().extendSession(minutes)
      }}
    >
      <span className="text-[0.857rem] font-medium text-foreground-tertiary">+</span>
      <input
        data-extend-input
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, 6))}
        onKeyDown={(e) => e.key === 'Escape' && e.currentTarget.blur()}
        placeholder="e.g. 20m"
        aria-label="Extend by (minutes, or hours with h)"
        title="Extend by: type minutes (20) or hours (1.5h), then Enter"
        autoComplete="off"
        className="w-[4.5rem] min-w-0 bg-transparent px-4 text-[0.857rem] text-foreground tabular-nums outline-none placeholder:text-muted-foreground"
      />
      <button
        type="submit"
        disabled={!minutes}
        className="flex h-24 items-center rounded-4 px-6 text-[0.857rem] font-medium text-foreground-secondary enabled:hover:bg-background enabled:hover:text-foreground disabled:text-neutral-30"
      >
        Extend
      </button>
    </form>
  )
}
