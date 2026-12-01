import { Calendar } from './components/Calendar'
import { Navbar } from './components/Navbar'
import { SessionController } from './components/SessionController'
import { SettingsDialog } from './components/Settings'
import { StartOverlay } from './components/StartOverlay'
import { SignInScreen } from './components/SignIn'
import { TimeUpOverlay } from './components/TimeUpOverlay'
import { useAuth } from './lib/auth'
import { isPhoneOrTablet } from './lib/device'
import { useHydrated } from './store'

export default function App() {
  const auth = useAuth((s) => s.status)
  const hydrated = useHydrated() // the saved calendar is loaded (IndexedDB: a moment after start)
  // Stint requires an account ('unavailable' = no database configured: local dev, offline).
  if (auth === 'loading' || !hydrated) return <div className="min-h-screen bg-background" />
  if (auth === 'signedOut') return <SignInScreen />
  return (
    <div className="min-h-screen bg-background font-geist text-foreground">
      <SessionController />
      {/* Phones and tablets: no starting, no time's-up controls (sessions are computer-only). */}
      {!isPhoneOrTablet && <StartOverlay />}
      {!isPhoneOrTablet && <TimeUpOverlay />}
      <SettingsDialog />
      <Navbar />
      <main>
        <Calendar />
      </main>
    </div>
  )
}
