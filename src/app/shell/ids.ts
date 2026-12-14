import type { PanelName } from '../view/types'

/** The calendar card. Focus goes here when an overlay closes and nothing opened it. */
export const MAIN_ID = 'calendar-main'

/** The bar button that opens a side panel; focus returns to it when the panel closes with focus inside. */
export const panelButtonId = (panel: Exclude<PanelName, 'notes'>): string => `bar-${panel}`
