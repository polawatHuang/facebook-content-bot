import { useEffect, useRef, useState } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import type { EventClickArg, EventDropArg, DateSelectArg } from '@fullcalendar/core'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Edit, Copy, Trash, Clock } from 'lucide-react'
import { Card } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { invoke, formatDate, getStatusColor } from '../lib/utils'
import { toast } from '../components/ui/toaster'
import type { Post } from '../lib/ipc-types'

const STATUS_EVENT_COLORS: Record<string, string> = {
  DRAFT: '#6b7280',
  SCHEDULED: '#6366f1',
  PROCESSING: '#f59e0b',
  PUBLISHED: '#22c55e',
  FAILED: '#ef4444',
  PAUSED: '#f97316',
}

export default function Calendar() {
  const navigate = useNavigate()
  const [posts, setPosts] = useState<Post[]>([])
  const [selectedPost, setSelectedPost] = useState<Post | null>(null)
  const [popoverPos, setPopoverPos] = useState({ x: 0, y: 0 })
  const calendarRef = useRef<FullCalendar>(null)

  useEffect(() => {
    loadPosts()
  }, [])

  const loadPosts = async () => {
    try {
      const all = await invoke<Post[]>('posts:list')
      setPosts(all)
    } catch { /* silent */ }
  }

  const events = posts
    .filter((p) => p.scheduledAt || p.publishedAt)
    .map((p) => ({
      id: p.id,
      title: p.title,
      start: p.scheduledAt || p.publishedAt || '',
      backgroundColor: STATUS_EVENT_COLORS[p.status] || '#6366f1',
      borderColor: 'transparent',
      extendedProps: { post: p },
    }))

  const handleEventClick = (info: EventClickArg) => {
    const post = info.event.extendedProps.post as Post
    setSelectedPost(post)
    const rect = info.el.getBoundingClientRect()
    setPopoverPos({ x: rect.left, y: rect.bottom + 8 })
  }

  const handleEventDrop = async (info: EventDropArg) => {
    const post = info.event.extendedProps.post as Post
    const newDate = info.event.start
    if (!newDate) return
    try {
      await invoke('posts:update', { id: post.id, scheduledAt: newDate.toISOString() })
      toast({ type: 'success', title: 'Rescheduled', description: `Post moved to ${formatDate(newDate)}` })
      loadPosts()
    } catch (e) {
      toast({ type: 'error', title: 'Failed to reschedule', description: String(e) })
      info.revert()
    }
  }

  const handleDateSelect = (info: DateSelectArg) => {
    navigate(`/studio?date=${info.startStr}`)
  }

  const closePopover = () => setSelectedPost(null)

  const handleDelete = async () => {
    if (!selectedPost) return
    try {
      await invoke('posts:delete', { id: selectedPost.id })
      toast({ type: 'success', title: 'Post deleted' })
      closePopover()
      loadPosts()
    } catch (e) {
      toast({ type: 'error', title: 'Failed to delete', description: String(e) })
    }
  }

  return (
    <div className="p-6 h-full flex flex-col gap-4 overflow-hidden">
      <Card className="flex-1 overflow-hidden p-4">
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay',
          }}
          events={events}
          editable={true}
          selectable={true}
          selectMirror={true}
          dayMaxEvents={3}
          eventClick={handleEventClick}
          eventDrop={handleEventDrop}
          select={handleDateSelect}
          height="100%"
          eventContent={(info) => (
            <div className="px-1.5 py-0.5 text-xs font-medium truncate text-white">
              {info.event.title}
            </div>
          )}
        />
      </Card>

      {/* Event Popover */}
      <AnimatePresence>
        {selectedPost && (
          <>
            <div className="fixed inset-0 z-40" onClick={closePopover} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -8 }}
              className="fixed z-50 glass rounded-2xl shadow-2xl p-4 w-72"
              style={{ left: Math.min(popoverPos.x, window.innerWidth - 300), top: popoverPos.y }}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground truncate">{selectedPost.title}</h3>
                  <span className={`text-xs px-2 py-0.5 rounded-full mt-1 inline-block ${getStatusColor(selectedPost.status)}`}>
                    {selectedPost.status}
                  </span>
                </div>
                <button onClick={closePopover} className="text-muted-foreground hover:text-foreground ml-2">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-4">
                <Clock className="h-3 w-3" />
                {formatDate(selectedPost.scheduledAt || selectedPost.publishedAt)}
              </div>

              <p className="text-xs text-muted-foreground mb-4 line-clamp-2">{selectedPost.body}</p>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  className="flex-1 h-8 text-xs gap-1"
                  onClick={() => { navigate(`/studio/${selectedPost.id}`); closePopover() }}
                >
                  <Edit className="h-3 w-3" /> Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 w-8 p-0"
                  onClick={async () => {
                    await invoke('posts:duplicate', { id: selectedPost.id })
                    toast({ type: 'success', title: 'Post duplicated' })
                    closePopover()
                    loadPosts()
                  }}
                >
                  <Copy className="h-3 w-3" />
                </Button>
                <Button size="sm" variant="destructive" className="h-8 w-8 p-0" onClick={handleDelete}>
                  <Trash className="h-3 w-3" />
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
