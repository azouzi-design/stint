import { useShortcut } from '../shortcuts/hooks'
import { closePanel, goToToday, setView, step, togglePanel, usePanel } from '../view/hooks'

/** Attaches the app wide shortcuts. The bar slots attach their own (`C`, `K`). */
export function useAppShortcuts(): void {
  const panel = usePanel()
  useShortcut('shell.stats', () => togglePanel('stats'))
  useShortcut('shell.plan', () => togglePanel('plan'))
  useShortcut('view.week', () => setView('week'))
  useShortcut('view.month', () => setView('month'))
  useShortcut('view.today', goToToday)
  useShortcut('view.previous', () => step(-1))
  useShortcut('view.next', () => step(1))
  useShortcut('shell.closePanel', closePanel, panel !== null)
}
