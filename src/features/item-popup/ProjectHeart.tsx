import { useState, type KeyboardEvent } from 'react'
import { Popover } from 'radix-ui'
import { createProject, deleteProject, updateProject, useProject, useProjects } from '@/data'
import { Heart2Icon } from '@/ui/icons/Heart2Icon'
import { IconButton } from '@/ui/IconButton'
import { ProjectForm } from './ProjectForm'
import { projectColor } from './project-color'
import { ProjectList } from './ProjectList'

export type ProjectHeartProps = {
  readonly projectId: string | null
  readonly onChange: (projectId: string | null) => void
}

type Mode =
  | { readonly kind: 'list' }
  | { readonly kind: 'create'; readonly typedName: string }
  | { readonly kind: 'edit'; readonly projectId: string }

const LIST: Mode = { kind: 'list' }

/** Up and Down move focus between the controls of the picker (the ones marked `data-nav`). */
function moveFocus(event: KeyboardEvent<HTMLElement>): void {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-nav]:not(:disabled)')]
  const at = controls.indexOf(document.activeElement as HTMLElement)
  if (at === -1) return
  event.preventDefault()
  const next = event.key === 'ArrowDown' ? Math.min(at + 1, controls.length - 1) : Math.max(at - 1, 0)
  controls[next]?.focus()
}

/** The heart of an item popup: it shows the item's project, picks another, and creates, edits or deletes projects. */
export function ProjectHeart({ projectId, onChange }: ProjectHeartProps) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<Mode>(LIST)
  const projects = useProjects()
  const project = useProject(projectId)
  const editing = mode.kind === 'edit' ? projects.find((candidate) => candidate.id === mode.projectId) : undefined
  const label =
    project === undefined ? 'Add to a project' : `Project: ${project.deleted ? '~deleted-' : ''}${project.name}`

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    setMode(LIST)
  }
  const pick = (id: string | null) => {
    onChange(id)
    handleOpenChange(false)
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange} modal={false}>
      <Popover.Trigger asChild>
        <IconButton
          variant={project === undefined ? 'muted' : 'ghost'}
          aria-label={label}
          icon={<Heart2Icon filled={project !== undefined} />}
          className={project?.deleted === true ? 'text-muted-foreground' : undefined}
          style={project === undefined || project.deleted ? undefined : { color: projectColor(project.colorKey) }}
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={4}
          collisionPadding={8}
          aria-label="Project"
          onKeyDown={moveFocus}
          // Esc in the create or edit form goes back to the list first, then closes.
          onEscapeKeyDown={(event) => {
            if (mode.kind === 'list') return
            event.preventDefault()
            setMode(LIST)
          }}
          className="z-50 w-232 rounded-16 border border-border bg-background text-foreground shadow-overlay outline-hidden origin-(--radix-popover-content-transform-origin) state-open:animate-popup-in state-closed:animate-popup-out"
        >
          {mode.kind === 'list' && (
            <ProjectList
              projects={projects}
              current={project}
              onPick={pick}
              onEdit={(id) => setMode({ kind: 'edit', projectId: id })}
              onCreate={(typedName) => setMode({ kind: 'create', typedName })}
            />
          )}
          {mode.kind === 'create' && (
            <ProjectForm
              project={undefined}
              initialName={mode.typedName}
              onSubmit={(name, colorKey) => {
                const id = createProject(name, colorKey)
                if (id !== undefined) pick(id)
              }}
              onDelete={() => undefined}
              onCancel={() => setMode(LIST)}
            />
          )}
          {mode.kind === 'edit' && editing !== undefined && (
            <ProjectForm
              key={editing.id}
              project={editing}
              initialName=""
              onSubmit={(name, colorKey) => {
                updateProject(editing.id, { name, colorKey })
                setMode(LIST)
              }}
              onDelete={() => {
                deleteProject(editing.id)
                setMode(LIST)
              }}
              onCancel={() => setMode(LIST)}
            />
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
