import { GuidePage } from './Guide'
import { HomePage } from './Home'
import { LegalPage } from './Legal'
import type { SitePage } from './pages'

export function SitePageView({ page }: { page: SitePage }) {
  if (page === 'homepage') return <HomePage />
  return page === 'guide' ? <GuidePage /> : <LegalPage page={page} />
}
