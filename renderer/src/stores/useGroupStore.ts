import { create } from 'zustand'
import { invoke } from '../lib/utils'
import type { Group } from '../lib/ipc-types'

interface GroupStore {
  groups: Group[]
  detecting: boolean
  fetchGroups: (search?: string) => Promise<void>
  detectGroups: () => Promise<void>
  deleteGroup: (id: string) => Promise<void>
}

export const useGroupStore = create<GroupStore>((set) => ({
  groups: [],
  detecting: false,

  fetchGroups: async (search) => {
    try {
      const groups = await invoke<Group[]>('groups:list', { search })
      set({ groups })
    } catch { /* silent */ }
  },

  detectGroups: async () => {
    set({ detecting: true })
    try {
      const groups = await invoke<Group[]>('groups:detect')
      set({ groups, detecting: false })
    } catch {
      set({ detecting: false })
    }
  },

  deleteGroup: async (id) => {
    await invoke('groups:delete', { id })
    set((s) => ({ groups: s.groups.filter((g) => g.id !== id) }))
  },
}))
