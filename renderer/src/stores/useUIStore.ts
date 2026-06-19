import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface Notification {
  id: string
  type: 'success' | 'error' | 'info' | 'warning'
  title: string
  message?: string
}

interface UIStore {
  sidebarCollapsed: boolean
  theme: 'dark' | 'light'
  activeRoute: string
  notifications: Notification[]
  toggleSidebar: () => void
  setTheme: (theme: 'dark' | 'light') => void
  setActiveRoute: (route: string) => void
  addNotification: (n: Omit<Notification, 'id'>) => void
  removeNotification: (id: string) => void
}

export const useUIStore = create<UIStore>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      theme: 'dark',
      activeRoute: '/',
      notifications: [],
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setTheme: (theme) => {
        set({ theme })
        document.documentElement.className = theme
      },
      setActiveRoute: (activeRoute) => set({ activeRoute }),
      addNotification: (n) =>
        set((s) => ({
          notifications: [...s.notifications, { ...n, id: Date.now().toString() }],
        })),
      removeNotification: (id) =>
        set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),
    }),
    { name: 'fb-planner-ui', partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed, theme: s.theme }) }
  )
)
