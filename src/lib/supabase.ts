import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/** Builds the client from the env values, or returns null when either is missing. */
export function createSupabase(url?: string, anonKey?: string): SupabaseClient | null {
  return url && anonKey ? createClient(url, anonKey) : null
}

// Null without `.env.local`: the main app must boot (on fixtures) with no settings.
// Nothing calls it in Phase 1; feature 26 wires sign in.
export const supabase = createSupabase(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)
