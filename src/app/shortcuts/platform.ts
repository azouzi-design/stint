import { isApplePlatform } from '@/lib/keyshortcuts'

type NavigatorWithPlatform = Navigator & { readonly userAgentData?: { readonly platform?: string } }

/** True on an Apple platform. Reads `userAgentData.platform` when the browser has it, else `navigator.platform`. */
export function detectApplePlatform(nav: NavigatorWithPlatform | undefined): boolean {
  if (nav === undefined) return false
  return isApplePlatform(nav.userAgentData?.platform ?? nav.platform ?? '')
}

/** Read once at boot (spec 0005): the platform does not change while the app runs. */
export const IS_APPLE: boolean = detectApplePlatform(typeof navigator === 'undefined' ? undefined : navigator)
