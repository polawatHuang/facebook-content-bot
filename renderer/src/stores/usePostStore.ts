import { create } from 'zustand'
import { invoke } from '../lib/utils'
import type { Post, PostStats } from '../lib/ipc-types'

interface PostStore {
  posts: Post[]
  currentPost: Post | null
  stats: PostStats | null
  loading: boolean
  error: string | null
  fetchPosts: (filters?: { status?: string; pageId?: string; search?: string }) => Promise<void>
  fetchStats: () => Promise<void>
  setCurrentPost: (post: Post | null) => void
  deletePost: (id: string) => Promise<void>
  pausePost: (id: string) => Promise<void>
  resumePost: (id: string) => Promise<void>
  duplicatePost: (id: string) => Promise<void>
}

export const usePostStore = create<PostStore>((set, get) => ({
  posts: [],
  currentPost: null,
  stats: null,
  loading: false,
  error: null,

  fetchPosts: async (filters) => {
    set({ loading: true, error: null })
    try {
      const posts = await invoke<Post[]>('posts:list', filters)
      set({ posts, loading: false })
    } catch (e) {
      set({ error: String(e), loading: false })
    }
  },

  fetchStats: async () => {
    try {
      const stats = await invoke<PostStats>('posts:stats')
      set({ stats })
    } catch { /* silent */ }
  },

  setCurrentPost: (post) => set({ currentPost: post }),

  deletePost: async (id) => {
    await invoke('posts:delete', { id })
    set((s) => ({ posts: s.posts.filter((p) => p.id !== id) }))
    get().fetchStats()
  },

  pausePost: async (id) => {
    const post = await invoke<Post>('posts:pause', { id })
    set((s) => ({ posts: s.posts.map((p) => (p.id === id ? post : p)) }))
  },

  resumePost: async (id) => {
    const post = await invoke<Post>('posts:resume', { id })
    set((s) => ({ posts: s.posts.map((p) => (p.id === id ? post : p)) }))
  },

  duplicatePost: async (id) => {
    const copy = await invoke<Post>('posts:duplicate', { id })
    set((s) => ({ posts: [copy, ...s.posts] }))
  },
}))
