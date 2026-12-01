// The website homepage (/homepage): what Stint is, with a way in. Public, no sign-in.
// Google reviews this page for the sign-in screen, so keep the Privacy Policy and Terms linked in the footer.
import type { ReactNode } from 'react'
import Logomark from '@/assets/brand/logomark-stint.svg?react'
import { Mail } from './Shell'

const button =
  'inline-flex h-36 items-center justify-center rounded-8 px-16 text-[0.929rem] font-medium transition-colors'

export function HomePage() {
  return (
    <div className="min-h-screen bg-background font-geist text-foreground">
      <header className="mx-auto flex max-w-[56rem] items-center justify-between gap-12 px-16 pt-24">
        <a href="/homepage" className="flex items-center gap-8 text-[0.929rem] font-medium text-foreground">
          <Logomark className="size-20" aria-hidden />
          Stint
        </a>
        <nav className="flex items-center gap-16 text-[0.857rem]">
          <a href="/guide" className="text-foreground-tertiary hover:text-foreground">
            Guide
          </a>
          <a href="/" className={`${button} h-32 bg-foreground text-background hover:bg-neutral-80`}>
            Open Stint
          </a>
        </nav>
      </header>

      <main className="mx-auto max-w-[56rem] px-16">
        <section className="pt-64 pb-48 sm:pt-96">
          <h1 className="max-w-[48rem] text-[2.286rem] leading-[1.15] font-medium tracking-[-0.02em] sm:text-[3rem]">
            Plan your month. Then focus on it.
          </h1>
          <p className="mt-20 max-w-[36rem] text-[1.143rem] leading-[1.55] text-foreground-secondary">
            Stint is a calendar for your tasks, goals and notes, with a focus timer built in. Write down what matters,
            start a timed session, and your calendar becomes the history of what you got done.
          </p>
          <div className="mt-32 flex flex-wrap items-center gap-12">
            <a href="/" className={`${button} bg-foreground text-background hover:bg-neutral-80`}>
              Open Stint
            </a>
            <a href="/guide" className={`${button} border border-border text-foreground hover:bg-muted`}>
              Read the guide
            </a>
          </div>
          <p className="mt-12 text-[0.857rem] text-foreground-tertiary">Free to use. Sign in with Google or an email code.</p>
        </section>

        <section aria-labelledby="features" className="pb-64">
          <h2 id="features" className="sr-only">
            What you can do with Stint
          </h2>
          <div className="grid gap-16 sm:grid-cols-2 lg:grid-cols-3">
            <Feature title="Plan in your calendar">
              Click a day and type. Every week and month also has room for goals, notes and a backlog.
            </Feature>
            <Feature title="Type to add anything">
              Tasks, notes, events (<Code>5pm 1h Call Jon</Code>), routines that repeat, and ongoing work tracked by
              percent done.
            </Feature>
            <Feature title="Projects, in color">
              Group what belongs together and see it at a glance, across days, weeks and months.
            </Feature>
            <Feature title="Timed focus sessions">
              Start a countdown in two keystrokes, or just count up. The timer lives in the navbar and the tab title, and
              you get a chime when time’s up.
            </Feature>
            <Feature title="Your history, kept automatically">
              Finished sessions are saved in the day they happened, so looking back at your calendar shows what you
              worked on.
            </Feature>
            <Feature title="In sync everywhere">
              Sign in on your computer and your phone and your calendar is the same on both.
            </Feature>
          </div>
        </section>

        <section className="mb-80 rounded-12 border border-border p-24 sm:p-32">
          <h2 className="text-[1.429rem] font-medium tracking-[-0.01em]">Start your first session</h2>
          <p className="mt-8 max-w-[32rem] text-[1rem] leading-[1.6] text-foreground-secondary">
            No setup. Open Stint, sign in, and write down what you’re doing today.
          </p>
          <a href="/" className={`${button} mt-20 bg-foreground text-background hover:bg-neutral-80`}>
            Open Stint
          </a>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[56rem] flex-wrap items-center justify-between gap-x-24 gap-y-8 px-16 py-24 text-[0.857rem] text-foreground-tertiary">
          <p>
            Built by Ahmed Azouzi · <Mail />
          </p>
          <nav className="flex gap-16">
            <a href="/guide" className="hover:text-foreground">
              Guide
            </a>
            <a href="/privacy" className="hover:text-foreground">
              Privacy Policy
            </a>
            <a href="/terms" className="hover:text-foreground">
              Terms of Use
            </a>
          </nav>
        </div>
      </footer>
    </div>
  )
}

function Feature({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-12 border border-border p-20">
      <h3 className="text-[1rem] font-medium">{title}</h3>
      <p className="mt-8 text-[0.929rem] leading-[1.6] text-foreground-secondary">{children}</p>
    </div>
  )
}

function Code({ children }: { children: ReactNode }) {
  return <code className="rounded-4 bg-muted px-4 py-1 font-mono text-[0.857rem] text-foreground">{children}</code>
}

