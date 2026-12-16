import { describe, expect, it } from 'vitest'
import type { StintItem } from '@/data'
import { stintRangeLabel } from './labels'

const finished: StintItem = {
  type: 'stint',
  id: 's1',
  order: 1,
  projectId: null,
  placement: { kind: 'day', date: '2026-12-16' },
  title: null,
  startMin: 540,
  endMin: 590,
  focusedMin: 47,
  status: 'finished',
  notes: null,
}

describe('stintRangeLabel (spec 0011 AC-13)', () => {
  it('reads a finished Stint from start to end', () => {
    expect(stintRangeLabel(finished)).toEqual({ label: '09:00 - 09:50', spoken: '09:00 to 09:50' })
  })

  it('reads a live one up to now', () => {
    const live: StintItem = { ...finished, startMin: 605, endMin: null, status: 'running' }
    expect(stintRangeLabel(live)).toEqual({ label: '10:05 - now', spoken: 'from 10:05' })
  })
})
