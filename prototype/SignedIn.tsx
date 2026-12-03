// The signed-in app: calendar, navbar, focus-session screens and settings.
// Loaded on demand (see App.tsx): the sign-in screen doesn't need any of this code.
import { Calendar } from './components/Calendar'
import { TextMenu } from './components/TextMenu'
import { Navbar } from './components/Navbar'
import { SessionController } from './components/SessionController'
import { SettingsDialog } from './components/Settings'
import { StartOverlay } from './components/StartOverlay'
import { TimeUpOverlay } from './components/TimeUpOverlay'
import { isPhoneOrTablet } from './lib/device'

export default function SignedIn() {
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
        <TextMenu />
      </main>
    </div>
  )
}
