import { useSyncExternalStore, type ReactNode } from 'react'
import css from '@/index.css?raw'
import { parseThemeTokens, type ThemeToken, type TokenGroup } from './parse-theme'

const TOKENS = parseThemeTokens(css)

const byGroup = (group: TokenGroup): readonly ThemeToken[] => TOKENS.filter((token) => token.group === group)

const subscribe = () => () => {}

/** Reads a token's live value from the page, so the page cannot drift from the CSS. */
function useTokenValue(name: string): string {
  return useSyncExternalStore(
    subscribe,
    () => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim(),
    () => '',
  )
}

function Section({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <section className="flex flex-col gap-12">
      <h2 className="text-14 font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function TokenLabel({ name }: { readonly name: string }) {
  const value = useTokenValue(name)
  return (
    <div className="flex min-w-0 flex-col">
      <code className="truncate text-12 font-medium">{name}</code>
      <span className="truncate text-12 text-foreground-tertiary">{value}</span>
    </div>
  )
}

function ColorSwatch({ name }: { readonly name: string }) {
  return (
    <div className="flex items-center gap-8">
      <span
        className="size-36 shrink-0 rounded-8 border border-border"
        style={{ background: `var(--${name})` }}
      />
      <TokenLabel name={name} />
    </div>
  )
}

const gridClass = 'grid grid-cols-4 gap-12'

/** Shows every v2 token by name and live value, read from src/index.css. */
export function Foundations() {
  return (
    <div className="flex flex-col gap-32 bg-background p-24 text-foreground">
      <Section title="Color">
        <div className={gridClass}>
          {byGroup('color').map((token) => (
            <ColorSwatch key={token.name} name={token.name} />
          ))}
        </div>
      </Section>

      <Section title="Type">
        <div className="flex flex-col gap-8">
          {byGroup('text').map((token) => (
            <div key={token.name} className="flex items-baseline gap-16">
              <span style={{ fontSize: `var(--${token.name})` }}>Plan your week, then do the work</span>
              <TokenLabel name={token.name} />
            </div>
          ))}
          {byGroup('font').map((token) => (
            <TokenLabel key={token.name} name={token.name} />
          ))}
        </div>
      </Section>

      <Section title="Radius">
        <div className={gridClass}>
          {byGroup('radius').map((token) => (
            <div key={token.name} className="flex items-center gap-8">
              <span
                className="size-36 shrink-0 border border-foreground-tertiary bg-muted"
                style={{ borderRadius: `var(--${token.name})` }}
              />
              <TokenLabel name={token.name} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Shadow">
        <div className={gridClass}>
          {byGroup('shadow').map((token) => (
            <div key={token.name} className="flex items-center gap-12">
              <span className="size-48 shrink-0 rounded-12 bg-background" style={{ boxShadow: `var(--${token.name})` }} />
              <TokenLabel name={token.name} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Spacing and sizes">
        <p className="text-13 text-foreground-tertiary">
          One base: any number N in a spacing or size class means N px (p-10, h-36, size-18).
        </p>
        <div className="flex flex-col gap-6">
          {[2, 4, 6, 8, 10, 12, 16].map((step) => (
            <div key={step} className="flex items-center gap-12">
              <span className="h-12 bg-foreground-tertiary" style={{ width: `calc(var(--spacing) * ${step})` }} />
              <code className="text-12 font-medium">{step}</code>
            </div>
          ))}
          {[...byGroup('spacing'), ...byGroup('container'), ...byGroup('animate')].map((token) => (
            <TokenLabel key={token.name} name={token.name} />
          ))}
        </div>
      </Section>
    </div>
  )
}
