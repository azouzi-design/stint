import { useProject, useProjects } from '@/data'
import { Checkmark1Icon } from '@/ui/icons/Checkmark1Icon'
import { Heart2Icon } from '@/ui/icons/Heart2Icon'
import { IconButton } from '@/ui/IconButton'
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from '@/ui/Menu'

export type ProjectHeartProps = {
  readonly projectId: string | null
  readonly onChange: (projectId: string | null) => void
}

/** The radio value of the `No project` row; no project id is empty. */
const NONE = ''

const colorOf = (colorKey: string): string => `var(--color-project-${colorKey})`

function Dot({ color }: { readonly color: string }) {
  return <span className="m-auto block size-8 rounded-full" style={{ backgroundColor: color }} />
}

/** The heart of an item popup: it shows the item's project and picks another. */
export function ProjectHeart({ projectId, onChange }: ProjectHeartProps) {
  const projects = useProjects()
  const project = useProject(projectId)
  const label =
    project === undefined ? 'Add to a project' : `Project: ${project.deleted ? '~deleted-' : ''}${project.name}`
  return (
    <Menu>
      <MenuTrigger asChild>
        <IconButton
          variant={project === undefined ? 'muted' : 'ghost'}
          aria-label={label}
          icon={<Heart2Icon filled={project !== undefined} />}
          className={project?.deleted === true ? 'text-muted-foreground' : undefined}
          style={project === undefined || project.deleted ? undefined : { color: colorOf(project.colorKey) }}
        />
      </MenuTrigger>
      <MenuContent align="end" aria-label="Project" aria-labelledby={undefined}>
        <MenuRadioGroup value={projectId ?? NONE} onValueChange={(value) => onChange(value === NONE ? null : value)}>
          {project?.deleted === true && (
            <MenuRadioItem value={project.id} disabled checkIcon={<Checkmark1Icon />}>
              ~deleted-{project.name}
            </MenuRadioItem>
          )}
          {projectId !== null && (
            <MenuRadioItem value={NONE} checkIcon={<Checkmark1Icon />}>
              No project
            </MenuRadioItem>
          )}
          {projects
            .filter((candidate) => !candidate.deleted)
            .map((candidate) => (
              <MenuRadioItem
                key={candidate.id}
                value={candidate.id}
                icon={<Dot color={colorOf(candidate.colorKey)} />}
                checkIcon={<Checkmark1Icon />}
              >
                {candidate.name}
              </MenuRadioItem>
            ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  )
}
