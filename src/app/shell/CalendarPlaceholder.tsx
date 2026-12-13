import { useRangeLabel, useView } from '../view/hooks'

/** Stands in for the week and month views (features 10 and 11): names the view and the range it will show. */
export function CalendarPlaceholder() {
  const view = useView()
  const label = useRangeLabel()
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4">
      <p className="text-14 font-semibold">{view === 'week' ? 'Week view' : 'Month view'}</p>
      <p className="text-13 text-foreground-tertiary">{label}</p>
    </div>
  )
}
