import { create } from 'zustand'
import { invoke } from '../lib/utils'
import type { Page } from '../lib/ipc-types'

interface PageStore {
  pages: Page[]
  detecting: boolean
  fetchPages: () => Promise<void>
  detectPages: () => Promise<void>
}

export const usePageStore = create<PageStore>((set) => ({
  pages: [],
  detecting: false,

  fetchPages: async () => {
    try {
      const pages = await invoke<Page[]>('pages:list')
      set({ pages })
    } catch { /* silent */ }
  },

  detectPages: async () => {
    set({ detecting: true })
    try {
      const pages = await invoke<Page[]>('pages:detect')
      set({ pages, detecting: false })
    } catch {
      set({ detecting: false })
    }
  },
}))
