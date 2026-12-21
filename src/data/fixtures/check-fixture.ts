import { isDateKey, mondayOf, type DateKey } from '@/lib/dates'
import { isRoutineScheduled } from '../routines'
import { placementLabel, type Fixture, type Item, type RoutineRule, type StintItem } from '../types'

const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/

function labelOf(item: Item): string {
  return `${item.type} ${item.id}`
}

function duplicates(values: readonly string[]): readonly string[] {
  return values.filter((value, index) => values.indexOf(value) !== index)
}

function itemProblems(item: Item, fixture: Fixture, rules: ReadonlyMap<string, RoutineRule>): readonly string[] {
  const label = labelOf(item)
  const problems: string[] = []
  const projectIds = fixture.projects.map((project) => project.id)

  if (item.projectId !== null && !projectIds.includes(item.projectId)) {
    problems.push(`${label}: projectId ${item.projectId} names no project`)
  }

  if (item.id.includes(':') && item.type !== 'routine') problems.push(`${label}: a stored id holds no ':'`)

  const placement = item.placement
  if (placement.kind === 'day' && !isDateKey(placement.date)) problems.push(`${label}: bad date ${placement.date}`)
  if (placement.kind === 'plan') {
    const goodKey =
      placement.scope === 'week'
        ? isDateKey(placement.key) && mondayOf(placement.key) === placement.key
        : MONTH_KEY.test(placement.key)
    if (!goodKey) problems.push(`${label}: bad ${placement.scope} key ${placement.key}`)
    const expected = item.type === 'goal' ? 'goals' : item.type === 'note' ? 'notes' : item.type === 'task' ? 'backlog' : null
    if (expected === null || placement.section !== expected) {
      problems.push(`${label}: a ${item.type} cannot sit in the plan ${placement.section} section`)
    }
  }
  if (placement.kind === 'stint') {
    const stint = fixture.items.find((other) => other.type === 'stint' && other.id === placement.stintId)
    if (stint === undefined) problems.push(`${label}: stint ${placement.stintId} does not exist`)
  }

  if ('startMin' in item) {
    if (item.startMin === null) {
      if (placement.kind === 'day') problems.push(`${label}: a day item needs a time`)
    } else {
      if (!Number.isInteger(item.startMin) || item.startMin < 0 || item.startMin > 1439) {
        problems.push(`${label}: startMin ${item.startMin} is outside 0 to 1439`)
      }
      if (placement.kind !== 'day') problems.push(`${label}: only day items have a startMin`)
    }
  }

  switch (item.type) {
    case 'event':
      problems.push(...endProblems(label, item.startMin, item.endMin))
      break
    case 'stint':
      problems.push(...stintProblems(item, label))
      break
    case 'routine': {
      const rule = rules.get(item.ruleId)
      if (rule === undefined) problems.push(`${label}: rule ${item.ruleId} does not exist`)
      else if (!isRoutineScheduled(rule, item.ruleDate)) {
        problems.push(`${label}: rule ${item.ruleId} does not schedule ${item.ruleDate}`)
      }
      if (rule !== undefined && (item.text !== rule.text || item.repeat !== rule.repeat || item.remind !== rule.remind)) {
        problems.push(`${label}: does not match the text, repeat and remind of rule ${item.ruleId}`)
      }
      break
    }
    case 'process':
      if (item.progress < 0 || item.progress > 100) problems.push(`${label}: progress ${item.progress} is outside 0 to 100`)
      if ((item.progress === 100) !== (item.doneOn !== null)) {
        problems.push(`${label}: doneOn must be set exactly when progress is 100`)
      }
      if (item.doneOn !== null && item.doneOn < item.placement.date) problems.push(`${label}: done before it started`)
      item.pauses.forEach((pause, index) => {
        const before = item.pauses[index - 1]
        if (pause.from < item.placement.date) problems.push(`${label}: a pause starts before the start day`)
        if (pause.to !== null && pause.to < pause.from) problems.push(`${label}: a pause ends before it starts`)
        if (before !== undefined && (before.to === null || before.to > pause.from)) {
          problems.push(`${label}: pauses must be in order and not overlap`)
        }
      })
      break
    case 'task':
    case 'note':
    case 'reminder':
    case 'goal':
      break
    default: {
      const unreachable: never = item
      return unreachable
    }
  }
  return problems
}

function endProblems(label: string, startMin: number, endMin: number): readonly string[] {
  if (!Number.isInteger(endMin) || endMin < 1 || endMin > 1440) return [`${label}: endMin ${endMin} is outside 1 to 1440`]
  return endMin > startMin ? [] : [`${label}: endMin ${endMin} is not after startMin ${startMin}`]
}

function stintProblems(item: StintItem, label: string): readonly string[] {
  if (item.status === 'finished') {
    if (item.endMin === null) return [`${label}: a finished Stint needs endMin`]
    const length = item.endMin - item.startMin
    return [
      ...endProblems(label, item.startMin, item.endMin),
      ...(Number.isInteger(item.focusedMin) && item.focusedMin >= 0 && item.focusedMin <= length
        ? []
        : [`${label}: focusedMin ${item.focusedMin} is outside 0 to ${length}`]),
    ]
  }
  return [
    ...(item.endMin === null ? [] : [`${label}: a ${item.status} Stint has no endMin`]),
    ...(item.focusedMin === 0 ? [] : [`${label}: a ${item.status} Stint stores focusedMin 0`]),
  ]
}

function clockProblems(fixture: Fixture): readonly string[] {
  const live = fixture.items.filter((item): item is StintItem => item.type === 'stint' && item.status !== 'finished')
  const { clock } = fixture
  const problems: string[] = []
  if (live.length > 1) problems.push(`${live.length} Stints are running or paused, at most one is allowed`)
  if (live.length === 1 && (clock === null || clock.stintId !== live[0].id)) {
    problems.push(`the ${live[0].status} Stint ${live[0].id} needs exactly one clock with its id`)
  }
  if (clock === null) return problems
  if (live.length === 0) problems.push(`clock for ${clock.stintId} has no running or paused Stint`)
  const started = Date.parse(clock.startedAt)
  if (!Number.isFinite(started)) problems.push('clock startedAt is not an ISO instant')
  if (clock.pausedMs < 0) problems.push('clock pausedMs is negative')
  const paused = live.length === 1 && live[0].status === 'paused'
  if (paused !== (clock.pausedAt !== null)) problems.push('clock pausedAt is set exactly when the Stint is paused')
  if (clock.pausedAt !== null) {
    const pausedAt = Date.parse(clock.pausedAt)
    if (!Number.isFinite(pausedAt) || pausedAt - started < clock.pausedMs) {
      problems.push('clock pausedMs is more than the elapsed time')
    }
  }
  return problems
}

/** Lists everything wrong with a fixture; an empty list means it is valid. */
export function checkFixture(fixture: Fixture): readonly string[] {
  const rules: ReadonlyMap<string, RoutineRule> = new Map(fixture.rules.map((rule) => [rule.id, rule]))
  const ids = [...fixture.items.map((item) => item.id), ...fixture.rules.map((rule) => rule.id), ...fixture.projects.map((p) => p.id)]
  // Routine copies all carry the same order and sort by their rule, so they are left out.
  const orders = fixture.items
    .filter((item) => item.type !== 'routine')
    .map((item) => `${placementLabel(item.placement)} #${item.order}`)
  const emptyDays: readonly DateKey[] = fixture.emptyDays

  return [
    ...duplicates(ids).map((id) => `id ${id} is used more than once`),
    ...duplicates(orders).map((order) => `order is not unique: ${order}`),
    ...fixture.items.flatMap((item) => itemProblems(item, fixture, rules)),
    ...fixture.rules.flatMap((rule) => [
      ...(isDateKey(rule.startDate) ? [] : [`rule ${rule.id}: bad startDate`]),
      ...(rule.endDate !== null && rule.endDate < rule.startDate ? [`rule ${rule.id}: ends before it starts`] : []),
      ...(rule.anchorDate !== null && (!isDateKey(rule.anchorDate) || rule.anchorDate > rule.startDate)
        ? [`rule ${rule.id}: anchorDate is not on or before startDate`]
        : []),
      ...(rule.skip.every(isDateKey) ? [] : [`rule ${rule.id}: bad skip date`]),
      ...(rule.projectId === null || fixture.projects.some((p) => p.id === rule.projectId)
        ? []
        : [`rule ${rule.id}: projectId ${rule.projectId} names no project`]),
    ]),
    ...clockProblems(fixture),
    ...emptyDays.flatMap((date) => [
      ...(isDateKey(date) ? [] : [`emptyDays: bad date ${date}`]),
      ...(fixture.items.some((item) => item.placement.kind === 'day' && item.placement.date === date)
        ? [`emptyDays: ${date} has stored items`]
        : []),
    ]),
  ]
}
