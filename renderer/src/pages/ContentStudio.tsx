import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Underline from '@tiptap/extension-underline'
import Link from '@tiptap/extension-link'
import CharacterCount from '@tiptap/extension-character-count'
import { motion } from 'framer-motion'
import {
  Bold, Italic, UnderlineIcon, Link as LinkIcon, List, Smile,
  Image as ImageIcon, Calendar, Clock, Save, Send, Hash, Users,
  ChevronDown, X, Repeat, Loader2
} from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Switch } from '../components/ui/switch'
import { createPostSchema, type CreatePostInput } from '../lib/validators'
import { invoke, parseJson, formatDate } from '../lib/utils'
import { toast } from '../components/ui/toaster'
import { usePageStore } from '../stores/usePageStore'
import { useGroupStore } from '../stores/useGroupStore'
import { useMediaStore } from '../stores/useMediaStore'
import type { Post, Media } from '../lib/ipc-types'

const TIMEZONES = [
  'Asia/Bangkok', 'Asia/Singapore', 'Asia/Tokyo', 'Asia/Shanghai',
  'UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London'
]

const RECURRENCE_OPTIONS = [
  { value: '', label: 'No recurrence' },
  { value: '0 8 * * 1', label: 'Every Monday at 08:00' },
  { value: '0 18 * * 5', label: 'Every Friday at 18:00' },
  { value: '0 9 1 * *', label: 'First day of month at 09:00' },
  { value: '0 9 * * *', label: 'Every day at 09:00' },
  { value: 'custom', label: 'Custom cron...' },
]

export default function ContentStudio() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { pages, fetchPages } = usePageStore()
  const { groups, fetchGroups } = useGroupStore()
  const { mediaItems, fetchMedia, uploadMedia } = useMediaStore()
  const [saving, setSaving] = useState(false)
  const [selectedMedia, setSelectedMedia] = useState<Media[]>([])
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([])
  const [hashtags, setHashtags] = useState<string[]>([])
  const [hashtagInput, setHashtagInput] = useState('')
  const [customCron, setCustomCron] = useState('')
  const [showMediaPicker, setShowMediaPicker] = useState(false)

  const { register, control, handleSubmit, setValue, watch, formState: { errors } } = useForm<CreatePostInput>({
    resolver: zodResolver(createPostSchema),
    defaultValues: {
      title: '',
      body: '',
      hashtags: [],
      mentions: [],
      timezone: 'Asia/Bangkok',
      shareToGroups: false,
      mediaIds: [],
      groupIds: [],
    }
  })

  const shareToGroups = watch('shareToGroups')
  const cronPattern = watch('cronPattern')

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: 'Write your post content here...' }),
      Underline,
      Link.configure({ openOnClick: false }),
      CharacterCount.configure({ limit: 63206 }),
    ],
    editorProps: { attributes: { class: 'tiptap-editor prose prose-invert max-w-none focus:outline-none min-h-[220px] text-sm leading-relaxed px-1' } },
    onUpdate: ({ editor }) => {
      setValue('body', editor.getText())
    },
  })

  useEffect(() => {
    fetchPages()
    fetchGroups()
    fetchMedia()
    if (id) loadPost(id)
  }, [id])

  const loadPost = async (postId: string) => {
    try {
      const post = await invoke<Post>('posts:get', { id: postId })
      if (!post) return
      setValue('title', post.title)
      setValue('body', post.body)
      setValue('pageId', post.pageId || undefined)
      setValue('timezone', post.timezone)
      setValue('shareToGroups', post.shareToGroups)
      if (post.scheduledAt) setValue('scheduledAt', new Date(post.scheduledAt).toISOString().slice(0, 16))
      const tags = parseJson<string[]>(post.hashtags, [])
      setHashtags(tags)
      editor?.commands.setContent(post.body)
      setSelectedMedia(post.mediaItems.map((m) => m.media))
      setSelectedGroupIds(post.groupShares.map((gs) => gs.groupId))
    } catch { /* silent */ }
  }

  const addHashtag = () => {
    const tag = hashtagInput.trim().replace(/^#/, '')
    if (tag && !hashtags.includes(tag)) {
      const updated = [...hashtags, tag]
      setHashtags(updated)
      setValue('hashtags', updated)
    }
    setHashtagInput('')
  }

  const removeHashtag = (tag: string) => {
    const updated = hashtags.filter((h) => h !== tag)
    setHashtags(updated)
    setValue('hashtags', updated)
  }

  const toggleGroup = (groupId: string) => {
    const updated = selectedGroupIds.includes(groupId)
      ? selectedGroupIds.filter((id) => id !== groupId)
      : [...selectedGroupIds, groupId]
    setSelectedGroupIds(updated)
    setValue('groupIds', updated)
  }

  const onSubmit = async (data: CreatePostInput, publish?: boolean) => {
    setSaving(true)
    try {
      const payload = {
        ...data,
        hashtags,
        mediaIds: selectedMedia.map((m) => m.id),
        groupIds: selectedGroupIds,
        cronPattern: data.cronPattern === 'custom' ? customCron : (data.cronPattern || undefined),
      }

      let post: Post
      if (id) {
        post = await invoke<Post>('posts:update', { id, ...payload })
      } else {
        post = await invoke<Post>('posts:create', payload)
      }

      toast({ type: 'success', title: id ? 'Post updated' : 'Post created', description: data.scheduledAt ? `Scheduled for ${formatDate(data.scheduledAt)}` : 'Saved as draft' })
      navigate('/')
    } catch (e) {
      toast({ type: 'error', title: 'Failed to save', description: String(e) })
    } finally {
      setSaving(false)
    }
  }

  const handleUploadMedia = async () => {
    try {
      const items = await uploadMedia()
      setSelectedMedia((prev) => [...prev, ...items])
    } catch (e) {
      toast({ type: 'error', title: 'Upload failed', description: String(e) })
    }
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <form onSubmit={handleSubmit((d) => onSubmit(d))} className="flex-1 flex overflow-hidden">
        {/* Main editor area */}
        <div className="flex-1 flex flex-col overflow-auto p-6 gap-4">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            {/* Title */}
            <div className="mb-4">
              <Input
                {...register('title')}
                placeholder="Post title..."
                className="text-lg font-semibold bg-transparent border-0 border-b border-white/10 rounded-none px-0 focus-visible:ring-0 focus-visible:border-indigo-500 h-12 placeholder:text-muted-foreground/50"
              />
              {errors.title && <p className="text-xs text-red-400 mt-1">{errors.title.message}</p>}
            </div>

            {/* Editor toolbar */}
            <div className="flex items-center gap-1 p-2 glass rounded-xl mb-2">
              <button type="button" onClick={() => editor?.chain().focus().toggleBold().run()} className={`p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors ${editor?.isActive('bold') ? 'bg-white/15 text-foreground' : ''}`}>
                <Bold className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => editor?.chain().focus().toggleItalic().run()} className={`p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors ${editor?.isActive('italic') ? 'bg-white/15 text-foreground' : ''}`}>
                <Italic className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => editor?.chain().focus().toggleUnderline().run()} className={`p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors ${editor?.isActive('underline') ? 'bg-white/15 text-foreground' : ''}`}>
                <UnderlineIcon className="h-4 w-4" />
              </button>
              <div className="w-px h-4 bg-white/10 mx-1" />
              <button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()} className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors">
                <List className="h-4 w-4" />
              </button>
              <div className="ml-auto text-xs text-muted-foreground">
                {editor?.storage.characterCount.characters()}/63206
              </div>
            </div>

            {/* TipTap editor */}
            <Card className="min-h-[240px]">
              <CardContent className="p-4">
                <EditorContent editor={editor} />
              </CardContent>
            </Card>

            {/* Hashtags */}
            <div className="mt-4">
              <Label className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                <Hash className="h-3 w-3" /> Hashtags
              </Label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {hashtags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-indigo-500/15 text-indigo-400">
                    #{tag}
                    <button type="button" onClick={() => removeHashtag(tag)}><X className="h-2.5 w-2.5" /></button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={hashtagInput}
                  onChange={(e) => setHashtagInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addHashtag())}
                  placeholder="#hashtag"
                  className="h-8 text-sm"
                />
                <Button type="button" variant="outline" size="sm" className="h-8" onClick={addHashtag}>Add</Button>
              </div>
            </div>

            {/* Media */}
            <div className="mt-4">
              <Label className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                <ImageIcon className="h-3 w-3" /> Media
              </Label>
              <div className="flex flex-wrap gap-2 mb-2">
                {selectedMedia.map((m) => (
                  <div key={m.id} className="relative w-16 h-16 rounded-lg overflow-hidden group">
                    <img src={m.thumbnailUrl || m.url} alt={m.originalName} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setSelectedMedia((prev) => prev.filter((p) => p.id !== m.id))}
                      className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                    >
                      <X className="h-4 w-4 text-white" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleUploadMedia}
                  className="w-16 h-16 rounded-lg border border-dashed border-white/20 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-white/40 transition-colors"
                >
                  <ImageIcon className="h-5 w-5" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Right sidebar */}
        <div className="w-72 border-l border-white/5 overflow-auto p-4 space-y-4 flex-shrink-0">
          {/* Target Page */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider">Target Page</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Controller
                name="pageId"
                control={control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue placeholder="Select page..." />
                    </SelectTrigger>
                    <SelectContent>
                      {pages.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </CardContent>
          </Card>

          {/* Schedule */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Calendar className="h-3 w-3" /> Schedule
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-xs mb-1">Date & Time</Label>
                <Input {...register('scheduledAt')} type="datetime-local" className="h-8 text-xs" />
              </div>
              <div>
                <Label className="text-xs mb-1">Timezone</Label>
                <Controller
                  name="timezone"
                  control={control}
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TIMEZONES.map((tz) => (
                          <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Recurrence */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Repeat className="h-3 w-3" /> Recurrence
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Controller
                name="cronPattern"
                control={control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value || ''}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="No recurrence" />
                    </SelectTrigger>
                    <SelectContent>
                      {RECURRENCE_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {cronPattern === 'custom' && (
                <Input
                  value={customCron}
                  onChange={(e) => setCustomCron(e.target.value)}
                  placeholder="0 9 * * 1 (cron pattern)"
                  className="h-8 text-xs mt-2 font-mono"
                />
              )}
            </CardContent>
          </Card>

          {/* Share to Groups */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Users className="h-3 w-3" /> Share to Groups
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <Controller
                  name="shareToGroups"
                  control={control}
                  render={({ field }) => (
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  )}
                />
                <Label className="text-xs">Enable group sharing</Label>
              </div>
              {shareToGroups && (
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {groups.map((g) => (
                    <label key={g.id} className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-white/5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedGroupIds.includes(g.id)}
                        onChange={() => toggleGroup(g.id)}
                        className="accent-indigo-500"
                      />
                      <span className="text-xs text-foreground">{g.name}</span>
                    </label>
                  ))}
                  {groups.length === 0 && (
                    <p className="text-xs text-muted-foreground">No groups configured. Add groups first.</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="space-y-2">
            <Button type="submit" className="w-full gap-2" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {watch('scheduledAt') ? 'Schedule Post' : 'Save Draft'}
            </Button>
            <Button type="button" variant="outline" className="w-full gap-2" onClick={() => navigate('/')}>
              Cancel
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
