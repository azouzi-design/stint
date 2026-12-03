// The user guide (/guide): the basics and quick fixes. Linked from the navbar (Guide).
// Keep it in step with MVP-SPECS.md when a basic behavior changes.
import type { ReactNode } from 'react'
import { Mail, SiteShell } from './Shell'

export function GuidePage() {
  return (
    <SiteShell page="guide">
      <article>
        <h1>Getting started with Stint</h1>
        <p className="doc-updated">Stint is early: this guide covers what you need today.</p>
        <p>
          Stint is a calendar for planning your month and a timer for working on it in Stints (timed focus). Sign in on any
          device and your calendar is there, in sync.
        </p>
        <Contents />
        <Basics />
        <Help />
      </article>
    </SiteShell>
  )
}

function Contents() {
  return (
    <ol className="guide-toc">
      <li>
        <a href="#basics">The basics</a>
      </li>
      <li>
        <a href="#help">If something’s not working</a>
      </li>
    </ol>
  )
}

// ─── 1. Basics ─────────────────────────────────────────────────────────

function Basics() {
  return (
    <section id="basics">
      <h2>1. The basics</h2>
      <div className="guide-cards">
        <Card title="Plan in your calendar">
          Click a row of a day and type: that’s a task. Click it again (or press <Kbd>Enter</Kbd>) to pick something
          else. While writing, <Kbd>Enter</Kbd> starts the next row. Each week and month also has room for goals, notes
          and a backlog: on a computer, in the Plan panel (hover the Plan tab on the right edge, or press <Kbd>P</Kbd>
          to keep it open).
        </Card>
        <Card title="Type / for more">
          <Kbd>/</Kbd> at the start of a row picks what it is: a note, an event, a routine (repeats daily, weekly or
          monthly) or a process (ongoing work, with a % done).
        </Card>
        <Card title="Events: start with a time">
          <code>5pm 1h Call Jon</code> becomes an event from 5 to 6pm. Paste a meeting link at the end to join it in one
          click.
        </Card>
        <Card title="Projects: color what belongs together">
          Type <Kbd>#</Kbd> in a row, or click its dot, to give it a project. Create one right there: a name and a
          color.
        </Card>
        <Card title="Start a Stint">
          Press <Kbd>⌘K</Kbd> on Mac or <Kbd>Ctrl K</Kbd> on Windows, type how long (<code>25</code>,{' '}
          <code>1.5h</code>) and press <Kbd>Enter</Kbd>. Press <Kbd>Tab</Kbd> first to give it a name, if you like. The
          timer counts down in the navbar and the tab title; pause or stop it any time.
        </Card>
        <Card title="Time’s up">
          You get a sound and a notification. Type more time to keep going, or click <strong>Done</strong>. The Stint
          is saved in today’s calendar: looking back at your calendar is your history. Ran longer than you worked? Click
          it and correct its time.
        </Card>
        <Card title="See your focus time">
          On a computer, the Stats panel (the Stats tab on the right edge, or press <Kbd>S</Kbd>) adds up the month’s
          Stints: total focus, a bar for each day, and the time spent on each project.
        </Card>
        <Card title="Move things around">
          Drag any row to another day. Right-click a row to copy, cut or paste it, even into another month.
        </Card>
        <Card title="Everywhere you sign in">
          Your calendar syncs between your computer and your phone. Stints start on your computer.
        </Card>
      </div>
    </section>
  )
}

// ─── 2. Help ───────────────────────────────────────────────────────────

function Help() {
  return (
    <section id="help">
      <h2>2. If something’s not working</h2>
      <Faq q="I don’t get a notification when time’s up">
        In Stint, open the menu → <strong>Settings</strong> and check “Notify me when time’s up”. Then check that your
        computer allows notifications from your browser, and that Do Not Disturb or Focus is off.
      </Faq>
      <Faq q="Something else, or a bug?">
        Email <Mail />. A screenshot helps a lot.
      </Faq>
    </section>
  )
}

// ─── Pieces ────────────────────────────────────────────────────────────

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="guide-card">
      <p className="guide-card-title">{title}</p>
      <p>{children}</p>
    </div>
  )
}

function Kbd({ children }: { children: ReactNode }) {
  return <kbd>{children}</kbd>
}

function Faq({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="guide-faq">
      <summary>{q}</summary>
      <p>{children}</p>
    </details>
  )
}
