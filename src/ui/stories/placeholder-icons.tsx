// Stories only stand ins until the Central icon set lands (feature 7). Never ship these.
import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

const base = {
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

export const PlusIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M8 3v10M3 8h10" />
  </svg>
)

export const CalendarIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
    <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
  </svg>
)

export const CheckIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" />
    <path d="m5.5 8 2 2 3-4" />
  </svg>
)

export const NoteIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M3 4h10M3 8h10M3 12h6" />
  </svg>
)

export const HeartIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M8 13.5S2.5 10.3 2.5 6.2A2.7 2.7 0 0 1 8 4.8a2.7 2.7 0 0 1 5.5 1.4c0 4.1-5.5 7.3-5.5 7.3Z" />
  </svg>
)

export const DotsIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M3.5 8h.01M8 8h.01M12.5 8h.01" strokeWidth={2.5} />
  </svg>
)

export const CloseIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="m4 4 8 8M12 4l-8 8" />
  </svg>
)

export const LinkIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M7 9a2.5 2.5 0 0 0 3.5 0l2-2A2.5 2.5 0 0 0 9 3.5l-.5.5M9 7a2.5 2.5 0 0 0-3.5 0l-2 2A2.5 2.5 0 0 0 7 12.5l.5-.5" />
  </svg>
)

export const OpenIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" />
    <path d="M6.5 9.5 10 6M7 6h3v3" />
  </svg>
)

export const HourglassIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M4 2.5h8M4 13.5h8M5 2.5c0 3 6 3 6 5.5s-6 2.5-6 5.5M11 2.5c0 3-6 3-6 5.5s6 2.5 6 5.5" />
  </svg>
)

export const RepeatIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <path d="M3 7V6a2 2 0 0 1 2-2h7l-2-2M13 9v1a2 2 0 0 1-2 2H4l2 2" />
  </svg>
)

export const StintIcon = (props: IconProps) => (
  <svg {...base} {...props}>
    <circle cx="8" cy="8" r="5.5" />
    <path d="M8 5v3l2 1.5" />
  </svg>
)
