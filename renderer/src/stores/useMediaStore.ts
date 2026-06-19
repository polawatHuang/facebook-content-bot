import { create } from 'zustand'
import { invoke } from '../lib/utils'
import type { Media, MediaFolder } from '../lib/ipc-types'

interface MediaStore {
  mediaItems: Media[]
  folders: MediaFolder[]
  selectedIds: string[]
  currentFolderId: string | null
  loading: boolean
  fetchMedia: (filters?: { folderId?: string; type?: string; search?: string }) => Promise<void>
  fetchFolders: () => Promise<void>
  uploadMedia: (filePaths?: string[]) => Promise<Media[]>
  deleteMedia: (id: string) => Promise<void>
  setCurrentFolder: (id: string | null) => void
  toggleSelect: (id: string) => void
  clearSelection: () => void
}

export const useMediaStore = create<MediaStore>((set, get) => ({
  mediaItems: [],
  folders: [],
  selectedIds: [],
  currentFolderId: null,
  loading: false,

  fetchMedia: async (filters) => {
    set({ loading: true })
    try {
      const items = await invoke<Media[]>('media:list', {
        ...filters,
        folderId: filters?.folderId ?? get().currentFolderId ?? undefined,
      })
      set({ mediaItems: items, loading: false })
    } catch {
      set({ loading: false })
    }
  },

  fetchFolders: async () => {
    try {
      const folders = await invoke<MediaFolder[]>('media:folders:list')
      set({ folders })
    } catch { /* silent */ }
  },

  uploadMedia: async (filePaths) => {
    const items = await invoke<Media[]>('media:upload', {
      filePaths,
      folderId: get().currentFolderId,
    })
    set((s) => ({ mediaItems: [...items, ...s.mediaItems] }))
    return items
  },

  deleteMedia: async (id) => {
    await invoke('media:delete', { id })
    set((s) => ({ mediaItems: s.mediaItems.filter((m) => m.id !== id) }))
  },

  setCurrentFolder: (id) => {
    set({ currentFolderId: id })
    get().fetchMedia({ folderId: id ?? undefined })
  },

  toggleSelect: (id) =>
    set((s) => ({
      selectedIds: s.selectedIds.includes(id)
        ? s.selectedIds.filter((i) => i !== id)
        : [...s.selectedIds, id],
    })),

  clearSelection: () => set({ selectedIds: [] }),
}))
