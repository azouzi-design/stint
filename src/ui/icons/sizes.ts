/** The pixel sizes an icon may be drawn at (design.md, Icons). */
export const ICON_SIZES = [12, 14, 16, 18, 20, 24] as const

export type IconSize = (typeof ICON_SIZES)[number]

export const DEFAULT_ICON_SIZE: IconSize = 16
