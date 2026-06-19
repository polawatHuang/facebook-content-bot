export interface Post {
  id: string
  title: string
  body: string
  hashtags: string
  mentions: string
  pageId: string | null
  page: Page | null
  status: PostStatus
  scheduledAt: string | null
  publishedAt: string | null
  timezone: string
  retryCount: number
  fbPostUrl: string | null
  shareToGroups: boolean
  groupMessage: string | null
  mediaItems: PostMedia[]
  groupShares: GroupShare[]
  scheduleRule: ScheduleRule | null
  createdAt: string
  updatedAt: string
}

export type PostStatus = 'DRAFT' | 'SCHEDULED' | 'PROCESSING' | 'PUBLISHED' | 'FAILED' | 'PAUSED'

export interface Page {
  id: string
  name: string
  fbPageId: string
  fbUrl: string | null
  category: string | null
  isActive: boolean
  createdAt: string
}

export interface Group {
  id: string
  name: string
  fbGroupUrl: string
  category: string | null
  notes: string | null
  lastSharedAt: string | null
  createdAt: string
}

export interface GroupShare {
  id: string
  postId: string
  groupId: string
  group: Group
  status: 'PENDING' | 'COMPLETED' | 'FAILED'
  message: string | null
  sharedAt: string | null
}

export interface Media {
  id: string
  type: 'IMAGE' | 'VIDEO' | 'GIF'
  filename: string
  originalName: string
  path: string
  thumbnailPath: string | null
  url: string
  thumbnailUrl: string | null
  size: number
  mimeType: string
  width: number | null
  height: number | null
  duration: number | null
  tags: string
  folderId: string | null
  folder: MediaFolder | null
  createdAt: string
}

export interface PostMedia {
  id: string
  postId: string
  mediaId: string
  media: Media
  order: number
}

export interface MediaFolder {
  id: string
  name: string
  parentId: string | null
  children: MediaFolder[]
  createdAt: string
  _count?: { media: number }
}

export interface ScheduleRule {
  id: string
  postId: string
  cronPattern: string
  nextRunAt: string
  isActive: boolean
}

export interface ActivityLog {
  id: string
  postId: string | null
  post: { title: string } | null
  action: string
  status: string
  detail: string | null
  timestamp: string
}

export interface Setting {
  key: string
  value: string
}

export interface PostStats {
  total: number
  scheduled: number
  published: number
  failed: number
  processing: number
}

export interface AIGenerateResult {
  captions: string[]
  hooks: string[]
  ctas: string[]
  hashtags: string[]
}

export interface SmartPostingTime {
  day: string
  time: string
  engagementBoost: string
}

export type IpcResponse<T> = { success: true; data: T } | { success: false; error: string }
