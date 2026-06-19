import { create } from 'zustand'
import { invoke } from '../lib/utils'

interface Settings {
  theme: 'dark' | 'light'
  language: 'en' | 'th'
  timezone: string
  chromePath: string
  minimaxApiKey: string
  minimaxBaseUrl: string
  schedulerEnabled: string
  notificationsEnabled: string
}

type SettingsKey = keyof Settings

interface SettingsStore {
  settings: Settings | null
  loading: boolean
  fetchSettings: () => Promise<void>
  updateSetting: (key: string, value: string) => Promise<void>
  updateSettings: (updates: Partial<Settings> | Record<string, string>) => Promise<void>
}

const defaults: Settings = {
  theme: 'dark',
  language: 'en',
  timezone: 'Asia/Bangkok',
  chromePath: '',
  minimaxApiKey: '',
  minimaxBaseUrl: 'https://api.minimax.chat/v1',
  schedulerEnabled: 'true',
  notificationsEnabled: 'true',
}

export const useSettingsStore = create<SettingsStore>((set) => ({
  settings: null,
  loading: false,

  fetchSettings: async () => {
    set({ loading: true })
    try {
      const raw = await invoke<Record<string, string | null>>('settings:get-all')
      const settings: Settings = { ...defaults }
      for (const [k, v] of Object.entries(raw)) {
        if (v !== null && k in defaults) {
          (settings as unknown as Record<string, string>)[k] = v
        }
      }
      set({ settings, loading: false })
    } catch {
      set({ settings: defaults, loading: false })
    }
  },

  updateSetting: async (key, value) => {
    await invoke('settings:set', { key, value })
    set((s) => ({
      settings: s.settings ? { ...s.settings, [key]: value } as Settings : s.settings,
    }))
  },

  updateSettings: async (updates) => {
    await invoke('settings:set-many', updates as Record<string, string>)
    set((s) => ({
      settings: s.settings ? { ...s.settings, ...(updates as Partial<Settings>) } as Settings : s.settings,
    }))
  },
}))
