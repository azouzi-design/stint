/** The pulsing dot of time's up; still when the reader asks for less motion. */
export function TimeUpDot({ className }: { readonly className: string }) {
  return <span aria-hidden className={`size-8 shrink-0 animate-pulse rounded-full motion-reduce:animate-none ${className}`} />
}
