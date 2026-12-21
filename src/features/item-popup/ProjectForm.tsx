import { useState, type FormEvent } from 'react'
import { PROJECT_COLORS, PROJECT_NAME_MAX, type Project, type ProjectColorKey } from '@/data'
import { Button } from '@/ui/Button'
import { TextField } from '@/ui/fields'
import { TrashCanIcon } from '@/ui/icons/TrashCanIcon'
import { cn } from '@/lib/utils'
import { projectColor } from './project-color'

export type ProjectFormProps = {
  /** The project being edited, or undefined to create one. */
  readonly project: Project | undefined
  /** The name already typed in the search field, offered as the new project's name. */
  readonly initialName: string
  readonly onSubmit: (name: string, colorKey: ProjectColorKey) => void
  readonly onDelete: () => void
  readonly onCancel: () => void
}

/** Name and color of one project, to create it or to rename, recolor or delete it. */
export function ProjectForm({ project, initialName, onSubmit, onDelete, onCancel }: ProjectFormProps) {
  const [name, setName] = useState(project?.name ?? initialName)
  const [colorKey, setColorKey] = useState<ProjectColorKey>(project?.colorKey ?? 'blue')
  const empty = name.trim() === ''

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!empty) onSubmit(name, colorKey)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-8 p-4" aria-label={project === undefined ? 'Create project' : 'Edit project'}>
      <TextField
        autoFocus
        aria-label="Project name"
        placeholder="Project name"
        maxLength={PROJECT_NAME_MAX}
        value={name}
        onChange={(change) => setName(change.target.value)}
        data-nav
      />
      <div role="radiogroup" aria-label="Color" className="flex flex-wrap gap-4">
        {PROJECT_COLORS.map((key) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={key === colorKey}
            aria-label={key}
            data-nav
            onClick={() => setColorKey(key)}
            className={cn(
              'flex size-24 items-center justify-center rounded-full outline-hidden focus-visible:shadow-focus',
              key === colorKey && 'bg-muted',
            )}
          >
            <span className="block size-12 rounded-full" style={{ backgroundColor: projectColor(key) }} />
          </button>
        ))}
      </div>
      <div className="flex items-center gap-4">
        {project !== undefined && (
          <Button variant="ghost" icon={<TrashCanIcon />} onClick={onDelete} data-nav className="text-destructive">
            Delete
          </Button>
        )}
        <span className="flex-1" />
        <Button variant="ghost" onClick={onCancel} data-nav>
          Cancel
        </Button>
        <Button type="submit" variant="inverse" disabled={empty} data-nav>
          {project === undefined ? 'Create' : 'Save'}
        </Button>
      </div>
    </form>
  )
}
