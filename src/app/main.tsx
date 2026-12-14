import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/index.css'
import App from './App'
import { startMidnightTimer } from './midnight'
import { createBrowserHistory } from './view/history-adapter'
import { startUrlSync } from './view/url-sync'

startMidnightTimer()
// Before the first render, so the page opens on the view, day and panel in the address bar.
startUrlSync(createBrowserHistory())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
