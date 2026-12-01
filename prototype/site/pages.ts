// Which public page a path is (kept out of Shell.tsx: a file exporting components should export
// only components, so React Fast Refresh can hot-update it).
export type SitePage = 'guide' | 'privacy' | 'terms' | 'homepage'

/** The public page at this path, or null (the app). */
export function sitePageFor(pathname: string): SitePage | null {
  const p = pathname.replace(/\/$/, '')
  return p === '/guide' || p === '/privacy' || p === '/terms' || p === '/homepage' ? (p.slice(1) as SitePage) : null
}
