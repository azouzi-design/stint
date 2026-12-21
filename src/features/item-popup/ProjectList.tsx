import { useState } from 'react'
import { searchProjects, type Project } from '@/data'
import { Button } from '@/ui/Button'
import { TextField } from '@/ui/fields'
import { Checkmark1Icon } from '@/ui/icons/Checkmark1Icon'
import { PencilIcon } from '@/ui/icons/PencilIcon'
import { PlusLargeIcon } from '@/ui/icons/PlusLargeIcon'
import { IconButton } from '@/ui/IconButton'
import { cn } from '@/lib/utils'
import { projectColor } from './project-color'

export type ProjectListProps = {
  readonly projects: readonly Project[]
  /** The item's current project (maybe a deleted one), or undefined. */
  readonly current: Project | undefined
  readonly onPick: (projectId: string | null) => void
  readonly onEdit: (projectId: string) => void
  readonly onCreate: (typedName: string) => void
}

const rowClass = 'flex h-28 min-w-0 flex-1 items-center gap-8 rounded-8 px-8 text-left text-12 outline-hidden hover:bg-muted focus-visible:shadow-focus'

function Dot({ color }: { readonly color: string }) {
  return <span aria-hidden className="block size-8 shrink-0 rounded-full" style={{ backgroundColor: color }} />
}

/** The projects to pick from, with a search field, a pencil per row and `Create project`. */
export function ProjectList({ projects, current, onPick, onEdit, onCreate }: ProjectListProps) {
  const [query, setQuery] = useState('')
  const shown = searchProjects(projects, query)
  return (
    <div className="flex flex-col gap-4 p-4">
      <TextField
        autoFocus
        aria-label="Search projects"
        placeholder="Search projects"
        value={query}
        onChange={(change) => setQuery(change.target.value)}
        data-nav
      />
      <ul aria-label="Projects" className="flex max-h-192 flex-col gap-2 overflow-y-auto">
        {current?.deleted === true && (
          <li className="flex items-center">
            <button type="button" disabled aria-pressed className={cn(rowClass, 'opacity-50')}>
              <Dot color="var(--color-icon)" />
              <span className="min-w-0 flex-1 truncate">~deleted-{current.name}</span>
              <Checkmark1Icon aria-hidden className="size-14 text-icon" />
            </button>
          </li>
        )}
        {current !== undefined && (
          <li className="flex items-center">
            <button type="button" data-nav className={rowClass} onClick={() => onPick(null)}>
              No project
            </button>
          </li>
        )}
        {shown.map((project) => (
          <li key={project.id} className="group/row flex items-center gap-2">
            <button
              type="button"
              data-nav
              aria-pressed={project.id === current?.id}
              className={rowClass}
              onClick={() => onPick(project.id)}
            >
              <Dot color={projectColor(project.colorKey)} />
              <span className="min-w-0 flex-1 truncate">{project.name}</span>
              {project.id === current?.id && <Checkmark1Icon aria-hidden className="size-14 text-icon" />}
            </button>
            <IconButton
              variant="ghost"
              aria-label={`Edit ${project.name}`}
              icon={<PencilIcon />}
              data-nav
              onClick={() => onEdit(project.id)}
              className="size-28 opacity-0 focus-visible:opacity-100 group-focus-within/row:opacity-100 group-hover/row:opacity-100"
            />
          </li>
        ))}
        {shown.length === 0 && <li className="px-8 py-6 text-12 text-muted-foreground">No project found</li>}
      </ul>
      <Button variant="ghost" icon={<PlusLargeIcon />} data-nav onClick={() => onCreate(query)}>
        Create project
      </Button>
    </div>
  )
}
