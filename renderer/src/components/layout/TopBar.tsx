import { useLocation, Link } from 'react-router-dom'
import { Moon, Sun, Plus, Bell } from 'lucide-react'
import { Button } from '../ui/button'
import { useUIStore } from '../../stores/useUIStore'
import { usePostStore } from '../../stores/usePostStore'

const routeTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/calendar': 'Content Calendar',
  '/studio': 'Content Studio',
  '/media': 'Media Library',
  '/scheduled': 'Scheduled Posts',
  '/published': 'Published Posts',
  '/groups': 'Facebook Groups',
  '/ai': 'AI Assistant',
  '/settings': 'Settings',
}

export default function TopBar() {
  const location = useLocation()
  const { theme, setTheme } = useUIStore()
  const { stats } = usePostStore()
  const title = routeTitles[location.pathname] ?? 'Facebook Content Planner'

  return (
    <header className="h-14 flex items-center justify-between px-6 border-b border-white/5 glass flex-shrink-0">
      <div className="flex items-center gap-3">
        <h1 className="text-base font-semibold text-foreground">{title}</h1>
        {stats && (
          <div className="hidden md:flex items-center gap-2 ml-4">
            <span className="text-xs px-2 py-1 rounded-full bg-yellow-500/15 text-yellow-400">
              {stats.scheduled} scheduled
            </span>
            {stats.failed > 0 && (
              <span className="text-xs px-2 py-1 rounded-full bg-red-500/15 text-red-400">
                {stats.failed} failed
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <Bell className="h-4 w-4 text-muted-foreground" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark'
            ? <Sun className="h-4 w-4 text-muted-foreground" />
            : <Moon className="h-4 w-4 text-muted-foreground" />
          }
        </Button>

        <Link to="/studio">
          <Button size="sm" className="h-8 gap-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" />
            New Post
          </Button>
        </Link>
      </div>
    </header>
  )
}
