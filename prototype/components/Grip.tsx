import GripIcon from 'pixelarticons/svg/more-vertical.svg?react'
import { cn } from '@/lib/utils'

/** The drag handle in a line's left margin: shown while the line is hovered (always on touch).
 *  Wider than its icon, so it's easy to grab. The line gives its group the name "sort". */
export function Grip({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      title="Drag to move"
      className={cn(
        'absolute top-0 left-0 flex h-24 w-20 cursor-grab items-center justify-center text-icon opacity-0 transition-opacity duration-300 ease-out motion-reduce:transition-none group-hover/sort:opacity-100 pointer-coarse:opacity-60',
        className,
      )}
      {...props}
    >
      <GripIcon className="size-12" />
    </span>
  )
}
