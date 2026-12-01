import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/index.css'
import './prototype.css'
import App from './App'
import { initAuth } from './lib/auth'
import { sitePageFor } from './site/pages'
import { SitePageView } from './site/SitePageView'

// /guide, /privacy and /terms are their own built pages; this covers hosts that send them here instead.
const sitePage = sitePageFor(location.pathname)

if (!sitePage) initAuth() // signed in: "My calendar" syncs with the database (across devices)

createRoot(document.getElementById('root')!).render(
  <StrictMode>{sitePage ? <SitePageView page={sitePage} /> : <App />}</StrictMode>,
)
