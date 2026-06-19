import { ipcMain } from 'electron'
import { getDB } from '../services/db.service'

type IpcResponse<T> = { success: true; data: T } | { success: false; error: string }

function ok<T>(data: T): IpcResponse<T> { return { success: true, data } }
function err(e: unknown): IpcResponse<never> {
  return { success: false, error: e instanceof Error ? e.message : String(e) }
}

export function registerPostsIpc(): void {
  ipcMain.handle('posts:list', async (_e, args: { status?: string; pageId?: string; search?: string } = {}) => {
    try {
      const db = getDB()
      const posts = await db.post.findMany({
        where: {
          ...(args.status && { status: args.status }),
          ...(args.pageId && { pageId: args.pageId }),
          ...(args.search && {
            OR: [
              { title: { contains: args.search } },
              { body: { contains: args.search } },
            ],
          }),
        },
        include: { page: true, mediaItems: { include: { media: true } }, groupShares: { include: { group: true } } },
        orderBy: { createdAt: 'desc' },
      })
      return ok(posts)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('posts:get', async (_e, { id }: { id: string }) => {
    try {
      const db = getDB()
      const post = await db.post.findUnique({
        where: { id },
        include: { page: true, mediaItems: { include: { media: true } }, groupShares: { include: { group: true } }, scheduleRule: true, logs: { orderBy: { timestamp: 'desc' }, take: 20 } },
      })
      return ok(post)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('posts:create', async (_e, data: {
    title: string; body?: string; hashtags?: string[]; mentions?: string[]
    pageId?: string; scheduledAt?: string; timezone?: string
    mediaIds?: string[]; shareToGroups?: boolean; groupIds?: string[]; groupMessage?: string
    cronPattern?: string
  }) => {
    try {
      const db = getDB()
      const post = await db.post.create({
        data: {
          title: data.title,
          body: data.body || '',
          hashtags: JSON.stringify(data.hashtags || []),
          mentions: JSON.stringify(data.mentions || []),
          pageId: data.pageId || null,
          scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
          status: data.scheduledAt ? 'SCHEDULED' : 'DRAFT',
          timezone: data.timezone || 'Asia/Bangkok',
          shareToGroups: data.shareToGroups || false,
          groupMessage: data.groupMessage || null,
          mediaItems: data.mediaIds?.length
            ? { create: data.mediaIds.map((mediaId, order) => ({ mediaId, order })) }
            : undefined,
          groupShares: data.groupIds?.length
            ? { create: data.groupIds.map((groupId) => ({ groupId })) }
            : undefined,
          scheduleRule: data.cronPattern ? {
            create: {
              cronPattern: data.cronPattern,
              nextRunAt: data.scheduledAt ? new Date(data.scheduledAt) : new Date(),
            }
          } : undefined,
        },
        include: { page: true, mediaItems: { include: { media: true } } },
      })
      return ok(post)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('posts:update', async (_e, data: { id: string; [key: string]: unknown }) => {
    try {
      const db = getDB()
      const { id, mediaIds, groupIds, cronPattern, hashtags, mentions, scheduledAt, ...rest } = data as {
        id: string; mediaIds?: string[]; groupIds?: string[]; cronPattern?: string
        hashtags?: string[]; mentions?: string[]; scheduledAt?: string; [key: string]: unknown
      }
      const post = await db.post.update({
        where: { id },
        data: {
          ...(rest as Record<string, unknown>),
          ...(hashtags !== undefined && { hashtags: JSON.stringify(hashtags) }),
          ...(mentions !== undefined && { mentions: JSON.stringify(mentions) }),
          ...(scheduledAt !== undefined && { scheduledAt: scheduledAt ? new Date(scheduledAt) : null }),
        },
        include: { page: true, mediaItems: { include: { media: true } } },
      })
      return ok(post)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('posts:delete', async (_e, { id }: { id: string }) => {
    try {
      const db = getDB()
      await db.post.delete({ where: { id } })
      return ok(null)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('posts:schedule', async (_e, { id, scheduledAt }: { id: string; scheduledAt: string }) => {
    try {
      const db = getDB()
      const post = await db.post.update({
        where: { id },
        data: { scheduledAt: new Date(scheduledAt), status: 'SCHEDULED' },
      })
      return ok(post)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('posts:pause', async (_e, { id }: { id: string }) => {
    try {
      const db = getDB()
      const post = await db.post.update({ where: { id }, data: { status: 'PAUSED' } })
      return ok(post)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('posts:resume', async (_e, { id }: { id: string }) => {
    try {
      const db = getDB()
      const post = await db.post.update({ where: { id }, data: { status: 'SCHEDULED' } })
      return ok(post)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('posts:duplicate', async (_e, { id }: { id: string }) => {
    try {
      const db = getDB()
      const original = await db.post.findUniqueOrThrow({ where: { id }, include: { mediaItems: true } })
      const copy = await db.post.create({
        data: {
          title: `${original.title} (Copy)`,
          body: original.body,
          hashtags: original.hashtags,
          mentions: original.mentions,
          pageId: original.pageId,
          status: 'DRAFT',
          timezone: original.timezone,
          shareToGroups: original.shareToGroups,
          groupMessage: original.groupMessage,
          mediaItems: { create: original.mediaItems.map((m) => ({ mediaId: m.mediaId, order: m.order })) },
        },
      })
      return ok(copy)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('posts:stats', async () => {
    try {
      const db = getDB()
      const [total, scheduled, published, failed, processing] = await Promise.all([
        db.post.count(),
        db.post.count({ where: { status: 'SCHEDULED' } }),
        db.post.count({ where: { status: 'PUBLISHED' } }),
        db.post.count({ where: { status: 'FAILED' } }),
        db.post.count({ where: { status: 'PROCESSING' } }),
      ])
      return ok({ total, scheduled, published, failed, processing })
    } catch (e) { return err(e) }
  })

  ipcMain.handle('posts:monthly', async (_e, { year, month }: { year: number; month: number }) => {
    try {
      const db = getDB()
      const start = new Date(year, month - 1, 1)
      const end = new Date(year, month, 0, 23, 59, 59)
      const posts = await db.post.findMany({
        where: { scheduledAt: { gte: start, lte: end } },
        select: { id: true, title: true, status: true, scheduledAt: true, pageId: true },
      })
      return ok(posts)
    } catch (e) { return err(e) }
  })
}
