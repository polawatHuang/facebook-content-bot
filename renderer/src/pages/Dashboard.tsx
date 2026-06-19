import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { FileText, Clock, CheckCircle2, XCircle, Link, Users, ArrowRight } from 'lucide-react'
import { Link as RouterLink } from 'react-router-dom'
import StatsCard from '../components/dashboard/StatsCard'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { usePostStore } from '../stores/usePostStore'
import { invoke, formatDate, getStatusColor, parseJson } from '../lib/utils'
import type { Post, ActivityLog } from '../lib/ipc-types'

const STATUS_COLORS = {
  PUBLISHED: '#22c55e',
  SCHEDULED: '#6366f1',
  FAILED: '#ef4444',
  DRAFT: '#6b7280',
  PROCESSING: '#f59e0b',
  PAUSED: '#f97316',
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export default function Dashboard() {
  const { stats, fetchStats } = usePostStore()
  const [recentPosts, setRecentPosts] = useState<Post[]>([])
  const [recentLogs, setRecentLogs] = useState<ActivityLog[]>([])
  const [monthlyData, setMonthlyData] = useState<Array<{ month: string; posts: number }>>([])
  const [upcomingPosts, setUpcomingPosts] = useState<Post[]>([])

  useEffect(() => {
    fetchStats()
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [posts, logs, upcoming] = await Promise.all([
        invoke<Post[]>('posts:list', { status: 'PUBLISHED' }),
        invoke<ActivityLog[]>('logs:list', { limit: 8 }),
        invoke<Post[]>('posts:list', { status: 'SCHEDULED' }),
      ])
      setRecentPosts(posts.slice(0, 5))
      setRecentLogs(logs)
      setUpcomingPosts(upcoming.slice(0, 5))

      // Build monthly chart data
      const now = new Date()
      const data = []
      for (let i = 5; i >= 0; i--) {
        const month = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const monthPosts = posts.filter((p) => {
          const d = new Date(p.publishedAt || p.createdAt)
          return d.getMonth() === month.getMonth() && d.getFullYear() === month.getFullYear()
        })
        data.push({ month: MONTHS[month.getMonth()], posts: monthPosts.length })
      }
      setMonthlyData(data)
    } catch { /* silent */ }
  }

  const pieData = stats
    ? [
        { name: 'Published', value: stats.published, color: STATUS_COLORS.PUBLISHED },
        { name: 'Scheduled', value: stats.scheduled, color: STATUS_COLORS.SCHEDULED },
        { name: 'Failed', value: stats.failed, color: STATUS_COLORS.FAILED },
      ].filter((d) => d.value > 0)
    : []

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Posts"
          value={stats?.total ?? 0}
          icon={FileText}
          color="text-indigo-400"
          bgColor="bg-indigo-500/15"
          index={0}
        />
        <StatsCard
          title="Scheduled"
          value={stats?.scheduled ?? 0}
          icon={Clock}
          color="text-blue-400"
          bgColor="bg-blue-500/15"
          trend="Auto-publishing enabled"
          index={1}
        />
        <StatsCard
          title="Published"
          value={stats?.published ?? 0}
          icon={CheckCircle2}
          color="text-green-400"
          bgColor="bg-green-500/15"
          index={2}
        />
        <StatsCard
          title="Failed"
          value={stats?.failed ?? 0}
          icon={XCircle}
          color="text-red-400"
          bgColor="bg-red-500/15"
          index={3}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Posts per month */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm">Posts Per Month</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={monthlyData} margin={{ top: 0, right: 0, left: -30, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: 'rgba(15,15,19,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                />
                <Bar dataKey="posts" fill="url(#barGradient)" radius={[4, 4, 0, 0]} />
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#8b5cf6" />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Publishing success rate */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Publishing Rate</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            {pieData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={3} dataKey="value">
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: 'rgba(15,15,19,0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-2 justify-center mt-2">
                  {pieData.map((d) => (
                    <div key={d.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <div className="w-2 h-2 rounded-full" style={{ background: d.color }} />
                      {d.name} ({d.value})
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-[160px] flex items-center justify-center text-sm text-muted-foreground">
                No data yet
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Upcoming Posts */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm">Upcoming Posts</CardTitle>
            <RouterLink to="/scheduled">
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-muted-foreground">
                View all <ArrowRight className="h-3 w-3" />
              </Button>
            </RouterLink>
          </CardHeader>
          <CardContent className="space-y-2">
            {upcomingPosts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No scheduled posts</p>
            ) : (
              upcomingPosts.map((post) => (
                <div key={post.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors">
                  <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center flex-shrink-0">
                    <Clock className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{post.title}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(post.scheduledAt)}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(post.status)}`}>
                    {post.status}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentLogs.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No recent activity</p>
            ) : (
              recentLogs.map((log) => (
                <div key={log.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors">
                  <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${log.status === 'SUCCESS' ? 'bg-green-400' : log.status === 'FAILED' ? 'bg-red-400' : 'bg-blue-400'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">
                      <span className="font-medium">{log.action}</span>
                      {log.post && <span className="text-muted-foreground"> · {log.post.title}</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">{formatDate(log.timestamp)}</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
