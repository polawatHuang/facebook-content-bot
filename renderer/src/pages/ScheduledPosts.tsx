import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Clock, Edit, Copy, Trash, Pause, Play, RefreshCw, Search } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import { usePostStore } from '../stores/usePostStore'
import { formatDate, getStatusColor } from '../lib/utils'
import { toast } from '../components/ui/toaster'
import type { Post } from '../lib/ipc-types'

const STATUS_TABS = [
  { value: 'SCHEDULED', label: 'Upcoming' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'PAUSED', label: 'Paused' },
  { value: 'DRAFT', label: 'Drafts' },
]

export default function ScheduledPosts() {
  const navigate = useNavigate()
  const { posts, fetchPosts, deletePost, pausePost, resumePost, duplicatePost } = usePostStore()
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState('SCHEDULED')

  useEffect(() => {
    fetchPosts({ status: activeTab })
  }, [activeTab])

  const filtered = posts.filter((p) => {
    if (search && !p.title.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this post?')) return
    try {
      await deletePost(id)
      toast({ type: 'success', title: 'Post deleted' })
    } catch (e) {
      toast({ type: 'error', title: 'Failed to delete', description: String(e) })
    }
  }

  return (
    <div className="p-6 space-y-4 animate-fade-in">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex items-center justify-between mb-4">
          <TabsList>
            {STATUS_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
            ))}
          </TabsList>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="pl-9 h-9 w-48" />
            </div>
            <Button variant="outline" size="sm" className="h-9" onClick={() => fetchPosts({ status: activeTab })}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {STATUS_TABS.map((tab) => (
          <TabsContent key={tab.value} value={tab.value}>
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                <Clock className="h-10 w-10 mb-3 opacity-20" />
                <p>No {tab.label.toLowerCase()} posts</p>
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
                    <Card className="hover:border-white/15 transition-all">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="text-sm font-semibold text-foreground truncate">{post.title}</h3>
                              <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${getStatusColor(post.status)}`}>
                                {post.status}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-1">{post.body}</p>
                            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                              {post.scheduledAt && (
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {formatDate(post.scheduledAt)}
                                </span>
                              )}
                              {post.page && (
                                <span>{post.page.name}</span>
                              )}
                              {post.mediaItems?.length > 0 && (
                                <span>{post.mediaItems.length} media</span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 flex-shrink-0">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(`/studio/${post.id}`)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => duplicatePost(post.id).then(() => toast({ type: 'success', title: 'Duplicated' }))}>
                              <Copy className="h-4 w-4" />
                            </Button>
                            {post.status === 'SCHEDULED' ? (
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => pausePost(post.id).then(() => toast({ type: 'info', title: 'Post paused' }))}>
                                <Pause className="h-4 w-4" />
                              </Button>
                            ) : post.status === 'PAUSED' ? (
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => resumePost(post.id).then(() => toast({ type: 'success', title: 'Post resumed' }))}>
                                <Play className="h-4 w-4" />
                              </Button>
                            ) : null}
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:text-red-300" onClick={() => handleDelete(post.id)}>
                              <Trash className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
