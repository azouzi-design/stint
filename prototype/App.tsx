import { lazy, Suspense } from 'react'
import { SignInScreen } from './components/SignIn'
import { useAuth } from './lib/auth'
import { useHydrated } from './store'

// The signed-in app is its own file, downloaded only once someone is signed in: first-time visitors see
// the sign-in screen without downloading the editor, calendar and everything else.
const loadSignedIn = () => import('./SignedIn')
const SignedIn = lazy(loadSignedIn)

// Someone who signed in before has a saved session: start downloading the app right away, alongside the
// session check, instead of after it.
try {
  if (Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k))) void loadSignedIn()
} catch {
  /* storage blocked: it loads once signed in */
}

const Blank = () => <div className="min-h-screen bg-background" />

export default function App() {
  const auth = useAuth((s) => s.status)
  const hydrated = useHydrated() // the saved calendar is loaded (IndexedDB: a moment after start)
  // Stint requires an account ('unavailable' = no database configured: local dev, offline).
  if (auth === 'loading' || !hydrated) return <Blank />
  if (auth === 'signedOut') return <SignInScreen />
  return (
    <Suspense fallback={<Blank />}>
      <SignedIn />
    </Suspense>
  )
}
