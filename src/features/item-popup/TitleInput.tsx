import type { Ref } from 'react'
import { TEXT_MAX } from './shared'

export type TitleInputProps = {
  readonly ref: Ref<HTMLInputElement>
  readonly 'aria-label': string
  readonly placeholder: string
  readonly value: string
  readonly onChange: (value: string) => void
}

/** The editable name in a popup header, saved as typed. */
export function TitleInput({ ref, placeholder, value, onChange, ...props }: TitleInputProps) {
  return (
    <input
      ref={ref}
      data-title=""
      type="text"
      aria-label={props['aria-label']}
      autoComplete="off"
      maxLength={TEXT_MAX}
      placeholder={placeholder}
      value={value}
      onChange={(change) => onChange(change.target.value)}
      className="min-w-0 flex-1 truncate rounded-4 bg-transparent text-14 font-semibold outline-hidden placeholder:text-icon focus-visible:shadow-focus"
    />
  )
}
