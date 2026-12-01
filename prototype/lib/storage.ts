// Where the calendar is saved in this browser: IndexedDB. localStorage holds only about 5 MB,
// which years of items would outgrow (and then saving fails silently).
// Data saved by older versions in localStorage is read once, then moved here on the next save.
// If IndexedDB isn't available (some private modes), localStorage is used instead.
import { del, get, set } from 'idb-keyval'
import type { StateStorage } from 'zustand/middleware'

const local = {
  get: (name: string) => {
    try {
      return localStorage.getItem(name)
    } catch {
      return null
    }
  },
  set: (name: string, value: string) => {
    try {
      localStorage.setItem(name, value)
    } catch {
      /* full or blocked: nothing more we can do */
    }
  },
  remove: (name: string) => {
    try {
      localStorage.removeItem(name)
    } catch {
      /* blocked */
    }
  },
}

let idbWorks = true
const moved = new Set<string>()

export const idbStorage: StateStorage = {
  getItem: async (name) => {
    if (idbWorks) {
      try {
        const saved = await get<string>(name)
        if (saved !== undefined) return saved
      } catch {
        idbWorks = false
      }
    }
    return local.get(name)
  },
  setItem: async (name, value) => {
    if (idbWorks) {
      try {
        await set(name, value)
        if (!moved.has(name)) {
          moved.add(name)
          local.remove(name) // the old copy, now in IndexedDB
        }
        return
      } catch {
        idbWorks = false
      }
    }
    local.set(name, value)
  },
  removeItem: async (name) => {
    if (idbWorks) await del(name).catch(() => {})
    local.remove(name)
  },
}
