// Spec 0015 AC-17: a pointer move during a drag or a resize renders the drag layer only, never a day column.
// Runs in the `hooks` project (a real browser, with React Compiler, as the app is built).
import { memo, type ComponentProps } from 'react'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NowProvider } from '@/app/clock'
import { bootScenario } from '@/app/shell/story-helpers'
import { busyDay } from '@/data/fixtures/scenarios'
import { STORY_NOW } from '@/data/story-fixture'
import { WeekGrid } from './WeekGrid'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const counter = vi.hoisted(() => ({ renders: 0 }))

vi.mock('./DayColumn', async (importOriginal) => {
  const original = await importOriginal<typeof import('./DayColumn')>()
  type Props = ComponentProps<typeof original.DayColumn>
  const Counted = memo(function Counted(props: Props) {
    counter.renders += 1
    return <original.DayColumn {...props} />
  })
  return { ...original, DayColumn: Counted }
})

let unmount = () => {}
afterEach(() => unmount())

const pointer = (type: string, x: number, y: number, target: EventTarget = window) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0, pointerId: 1 }))

async function mountGrid() {
  await bootScenario(busyDay)()
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;inset:0;'
  document.body.append(host)
  const root = createRoot(host)
  await act(async () => {
    root.render(
      <NowProvider now={STORY_NOW}>
        <WeekGrid />
      </NowProvider>,
    )
  })
  unmount = () => {
    act(() => root.unmount())
    host.remove()
  }
  return host
}

describe('drag render budget', () => {
  it('renders no day column on pointer moves, across columns', async () => {
    const host = await mountGrid()
    const item = host.querySelector<HTMLElement>('[data-item][data-movable="true"]')
    if (item === null) throw new Error('no movable item')
    item.scrollIntoView({ block: 'center' })
    const box = item.getBoundingClientRect()
    const columns = Array.from(host.querySelectorAll<HTMLElement>('[data-column]')).map((column) => column.getBoundingClientRect())
    await act(async () => {
      pointer('pointerdown', box.left + 10, box.top + 5, item)
      pointer('pointermove', box.left + 20, box.top + 20)
    })
    const before = counter.renders
    expect(before).toBeGreaterThan(0)
    await act(async () => {
      for (let i = 0; i < 20; i += 1) {
        const column = columns[i % columns.length]
        pointer('pointermove', column.left + 20, box.top + 20 + i * 5)
      }
    })
    expect(host.querySelector('[data-dragging]')).not.toBeNull()
    expect(counter.renders - before).toBe(0)
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
  })

  it('renders no day column while resizing', async () => {
    const host = await mountGrid()
    const zone = host.querySelector<HTMLElement>('[data-resize]')
    if (zone === null) throw new Error('no resize zone')
    zone.scrollIntoView({ block: 'center' })
    const box = zone.getBoundingClientRect()
    await act(async () => {
      pointer('pointerdown', box.left + 10, box.top + 3, zone)
      pointer('pointermove', box.left + 10, box.top + 20)
    })
    const before = counter.renders
    expect(before).toBeGreaterThan(0)
    await act(async () => {
      for (let i = 0; i < 20; i += 1) pointer('pointermove', box.left + 10, box.top + 20 + i * 4)
    })
    expect(counter.renders - before).toBe(0)
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
  })
})
