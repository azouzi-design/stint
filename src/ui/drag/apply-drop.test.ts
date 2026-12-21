import { beforeEach, describe, expect, it } from 'vitest'
import { loadFixture, type EventItem } from '@/data'
// The test seeds and reads the store directly, like the tests inside src/data do.
// eslint-disable-next-line no-restricted-imports
import { useDataStore } from '@/data/data-store'
import { stintDetails } from '@/data/fixtures/scenarios'
import { useAnnouncement } from '../announce'
import { applyDrop } from './apply-drop'

const NOW = new Date(2026, 11, 16, 10, 30)
const said = () => useAnnouncement.getState().text

beforeEach(() => {
  loadFixture(stintDetails(NOW), NOW)
  useAnnouncement.setState({ text: '', count: 0 })
})

describe('applyDrop (AC-16)', () => {
  it('does nothing and says nothing for a cancelled drag', () => {
    const before = useDataStore.getState().items
    expect(applyDrop({ kind: 'cancel' }, false)).toBeUndefined()
    expect(useDataStore.getState().items).toBe(before)
    expect(said()).toBe('')
  })

  it('says why a running Stint cannot be moved, and returns nothing', () => {
    const live = useDataStore
      .getState()
      .items.find((item) => item.type === 'stint' && item.status === 'running')
    if (live === undefined || live.placement.kind !== 'day')
      throw new Error('fixture has no running Stint')
    const ref = { date: live.placement.date, id: live.id }
    expect(
      applyDrop(
        {
          kind: 'move',
          ref,
          target: { date: live.placement.date, startMin: 60 },
        },
        false,
      ),
    ).toBeUndefined()
    expect(said()).toBe('A running Stint stays where it is')
  })

  it('moves an event and says where it landed', () => {
    const event = useDataStore
      .getState()
      .items.find((item) => item.type === 'event' && item.repeat == null)
    if (event === undefined || event.placement.kind !== 'day')
      throw new Error('fixture has no plain event')
    const ref = { date: event.placement.date, id: event.id }
    const shown = applyDrop(
      {
        kind: 'move',
        ref,
        target: { date: event.placement.date, startMin: 780 },
      },
      false,
    )
    expect(shown).toEqual(ref)
    expect(said()).toMatch(/^Moved to .*, 13:00$/)
  })

  it('says the item is gone when it no longer exists', () => {
    const ref = { date: '2026-12-16', id: 'missing' }
    expect(
      applyDrop({ kind: 'resize', ref, endMin: 700 }, false),
    ).toBeUndefined()
    expect(said()).toBe('That item is gone')
  })
})

describe('applyDrop says what happened (AC-16)', () => {
  const plain = () => {
    const event = useDataStore
      .getState()
      .items.find((item): item is EventItem => item.type === 'event' && item.repeat == null)
    if (event === undefined || event.placement.kind !== 'day') throw new Error('fixture has no plain event')
    return { event, date: event.placement.date, ref: { date: event.placement.date, id: event.id } }
  }

  it('speaks the clamped end, not the requested one, at the end of the day', () => {
    const { ref } = plain()
    applyDrop({ kind: 'resize', ref, endMin: 5000 }, false)
    expect(said()).toBe('Ends at 24:00')
  })

  it('says No change for a resize that stays where it is', () => {
    const { event, ref } = plain()
    applyDrop({ kind: 'resize', ref, endMin: event.endMin }, false)
    expect(said()).toBe('No change')
  })

  it('says No change for a drop on the same slot', () => {
    const { event, date, ref } = plain()
    applyDrop({ kind: 'move', ref, target: { date, startMin: event.startMin } }, false)
    expect(said()).toBe('No change')
  })

  it('speaks the clamped start for a move past midnight', () => {
    const { date, ref } = plain()
    applyDrop({ kind: 'move', ref, target: { date, startMin: 5000 } }, false)
    expect(said()).toMatch(/, 23:\d\d$|, 2[0-3]:\d\d$/)
    expect(said()).not.toMatch(/, 24:/)
  })
})
