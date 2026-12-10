import Logomark from '@/assets/brand/logomark-stint.svg?react'

// Placeholder root until the app shell (feature 9) replaces it.
export default function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-12 bg-background text-foreground">
      <Logomark aria-hidden className="size-32" />
      <h1 className="text-14 font-semibold">Stint</h1>
      <p className="text-13 text-foreground-tertiary">The new app is being built here.</p>
    </main>
  )
}
