import { useEffect } from 'react'
import { MemoryRouter as Router, Routes, Route } from 'react-router-dom'
import { Toaster } from './components/ui/toaster'
import MainLayout from './components/layout/MainLayout'
import Dashboard from './pages/Dashboard'
import Calendar from './pages/Calendar'
import ContentStudio from './pages/ContentStudio'
import MediaLibrary from './pages/MediaLibrary'
import ScheduledPosts from './pages/ScheduledPosts'
import PublishedPosts from './pages/PublishedPosts'
import Groups from './pages/Groups'
import AIAssistant from './pages/AIAssistant'
import Settings from './pages/Settings'
import { useUIStore } from './stores/useUIStore'
import { useSettingsStore } from './stores/useSettingsStore'
import { usePageStore } from './stores/usePageStore'

export default function App() {
  const { theme, setTheme } = useUIStore()
  const { fetchSettings, settings } = useSettingsStore()
  const { fetchPages } = usePageStore()

  useEffect(() => {
    fetchSettings()
    fetchPages()
  }, [])

  useEffect(() => {
    if (settings?.theme) {
      setTheme(settings.theme as 'dark' | 'light')
    }
  }, [settings?.theme])

  useEffect(() => {
    document.documentElement.className = theme
  }, [theme])

  return (
    <Router>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/studio" element={<ContentStudio />} />
          <Route path="/studio/:id" element={<ContentStudio />} />
          <Route path="/media" element={<MediaLibrary />} />
          <Route path="/scheduled" element={<ScheduledPosts />} />
          <Route path="/published" element={<PublishedPosts />} />
          <Route path="/groups" element={<Groups />} />
          <Route path="/ai" element={<AIAssistant />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
      <Toaster />
    </Router>
  )
}
