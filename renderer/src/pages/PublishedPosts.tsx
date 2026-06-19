import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, ExternalLink, ChevronDown, Image, Users, CheckCircle2, X } from 'lucide-react'
import { Input } from '../components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { invoke, formatDate, formatRelative } from '../lib/utils'
import { toast } from '../components/ui/toaster'
import type { Post, ActivityLog } from '../lib/ipc-types'

export default function PublishedPosts() {
  const [posts, setPosts] = useState<Post[]>([])
  const [search, setSearch] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [logs, setLogs] = useState<ActivityLog[]>([])
  const [logsLoading, setLogsLoading] = useState(false)

  useEffect(() => {
    loadPosts()
  }, [])

  const loadPosts = async () => {
    try {
      const all = await invoke<Post[]>('posts:list', { status: 'PUBLISHED' })
      setPosts(all)
    } catch { /* silent */ }
  }

  const loadLogs = async (postId: string) => {
    setLogsLoading(true)
    try {
      const l = await invoke<ActivityLog[]>('logs:list', { postId, limit: 20 })
      setLogs(l)
    } catch { /* silent */ }
    setLogsLoading(false)
  }

  const toggleExpand = (id: string) => {
    if (expandedId === id) {
      setExpandedId(null)
      setLogs([])
    } else {
      setExpandedId(id)
      loadLogs(id)
    }
  }

  const filtered = posts.filter((p) =>
    !search || p.title.toLowerCase().includes(search.toLowerCase())
  )

  const handleExportLogs = async (format: 'csv' | 'xlsx') => {
    try {
      const result = await invoke<{ path: string }>('logs:export', { format })
      toast({ type: 'success', title: 'Logs exported', description: result.path })
    } catch (e) {
      toast({ type: 'error', title: 'Export failed', description: String(e) })
    }
  }

  return (
    <div className="p-6 space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search published posts..." className="pl-9 h-9 w-64" />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => handleExportLogs('csv')}>Export CSV</Button>
          <Button variant="outline" size="sm" onClick={() => handleExportLogs('xlsx')}>Export Excel</Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
          <CheckCircle2 className="h-10 w-10 mb-3 opacity-20" />
          <p>No published posts yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((post, i) => (
            <motion.div
              key={post.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Card className="overflow-hidden">
                <CardContent className="p-4">
                  <div
                    className="flex items-center gap-4 cursor-pointer"
                    onClick={() => toggleExpand(post.id)}
                  >
                    {/* Thumbnail */}
                    <div className="w-12 h-12 rounded-xl bg-green-500/15 flex items-center justify-center flex-shrink-0">
                      {post.mediaItems?.length > 0
                        ? <img src={post.mediaItems[0].media.thumbnailUrl || post.mediaItems[0].media.url} alt="" className="w-full h-full object-cover rounded-xl" />
                        : <CheckCircle2 className="h-6 w-6 text-green-400" />
                      }
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-foreground truncate">{post.title}</h3>
                      <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1 text-green-400">
                          <CheckCircle2 className="h-3 w-3" /> Published {formatRelative(post.publishedAt)}
                        </span>
                        {post.page && <span>{post.page.name}</span>}
                        {post.groupShares?.some((s) => s.status === 'COMPLETED') && (
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {post.groupShares.filter((s) => s.status === 'COMPLETED').length} groups
                          </span>
                        )}
                        {post.mediaItems?.length > 0 && (
                          <span className="flex items-center gap-1">
                            <Image className="h-3 w-3" />
                            {post.mediaItems.length}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {post.fbPostUrl && (
                        <a href={post.fbPostUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-muted-foreground hover:text-foreground transition-colors p-1">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                      <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${expandedId === post.id ? 'rotate-180' : ''}`} />
                    </div>
                  </div>

                  {/* Expanded logs */}
                  <AnimatePresence>
                    {expandedId === post.id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-4 pt-4 border-t border-white/5">
                          <p className="text-xs font-semibold text-muted-foreground mb-2">Activity Logs</p>
                          {logsLoading ? (
                            <div className="flex items-center gap-2 py-2">
                              <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                              <span className="text-xs text-muted-foreground">Loading...</span>
                            </div>
                          ) : logs.length === 0 ? (
                            <p className="text-xs text-muted-foreground">No logs found</p>
                          ) : (
                            <div className="space-y-1.5">
                              {logs.map((log) => (
                                <div key={log.id} className="flex items-start gap-2 text-xs">
                                  <div className={`w-1.5 h-1.5 rounded-full mt-1 flex-shrink-0 ${log.status === 'SUCCESS' ? 'bg-green-400' : log.status === 'FAILED' ? 'bg-red-400' : 'bg-blue-400'}`} />
                                  <div className="flex-1 min-w-0">
                                    <span className="font-medium text-foreground">{log.action}</span>
                                    {log.detail && <span className="text-muted-foreground ml-1">— {log.detail}</span>}
                                  </div>
                                  <span className="text-muted-foreground flex-shrink-0">{formatRelative(log.timestamp)}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
