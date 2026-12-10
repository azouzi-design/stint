import { describe, expect, it } from 'vitest'
import { createSupabase } from './supabase'

describe('createSupabase', () => {
  it('returns null when the URL or key is missing', () => {
    expect(createSupabase(undefined, undefined)).toBeNull()
    expect(createSupabase('https://example.supabase.co', undefined)).toBeNull()
    expect(createSupabase(undefined, 'key')).toBeNull()
    expect(createSupabase('', '')).toBeNull()
  })

  it('builds a client when both are set', () => {
    expect(createSupabase('https://example.supabase.co', 'key')).not.toBeNull()
  })
})
