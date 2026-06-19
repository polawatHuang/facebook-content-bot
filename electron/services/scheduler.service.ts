import cron from 'node-cron'
import { getDB } from './db.service'
import { publishPost, shareToGroup } from './playwright.service'
import { notifyPostPublished, notifyPostFailed, notifyGroupShared } from './notification.service'
import { logger } from '../utils/logger'
import { getSettingValue } from './settings.service'

let schedulerTask: cron.ScheduledTask | null = null
let isRunning = false

export function startScheduler(): void {
  if (schedulerTask) return

  logger.info('Scheduler started')

  schedulerTask = cron.schedule('* * * * *', async () => {
    if (isRunning) return
    isRunning = true
    try {
      await processScheduledPosts()
    } catch (err) {
      logger.error('Scheduler tick error:', err)
    } finally {
      isRunning = false
    }
  })
}

export function stopScheduler(): void {
  if (schedulerTask) {
    schedulerTask.stop()
    schedulerTask = null
    logger.info('Scheduler stopped')
  }
}

export function getSchedulerStatus(): { running: boolean } {
  return { running: schedulerTask !== null }
}

async function processScheduledPosts(): Promise<void> {
  const db = getDB()
  const now = new Date()
  const windowEnd = new Date(now.getTime() + 60 * 1000)

  const duePosts = await db.post.findMany({
    where: {
      status: 'SCHEDULED',
      scheduledAt: { lte: windowEnd },
    },
    include: {
      page: true,
      mediaItems: { include: { media: true } },
      groupShares: { include: { group: true } },
    },
  })

  for (const post of duePosts) {
    await processPost(post)
  }

  // Process recurring posts
  await processRecurringPosts()
}

async function processPost(post: {
  id: string
  title: string
  body: string
  hashtags: string
  pageId: string | null
  retryCount: number
  shareToGroups: boolean
  groupMessage: string | null
  mediaItems: Array<{ media: { path: string; type: string } }>
  page: { fbPageId: string; fbUrl?: string | null; name: string } | null
  groupShares: Array<{ id: string; group: { fbGroupUrl: string; name: string } }>
}): Promise<void> {
  const db = getDB()

  try {
    await db.post.update({ where: { id: post.id }, data: { status: 'PROCESSING' } })

    const chromeProfilePath = await getSettingValue('chromePath')

    const result = await publishPost(post as Parameters<typeof publishPost>[0], chromeProfilePath || undefined)

    if (result.success) {
      await db.post.update({
        where: { id: post.id },
        data: {
          status: 'PUBLISHED',
          publishedAt: new Date(),
          fbPostUrl: result.fbPostUrl,
        },
      })

      await db.activityLog.create({
        data: {
          postId: post.id,
          action: 'PUBLISH',
          status: 'SUCCESS',
          detail: `Published to Facebook. URL: ${result.fbPostUrl}`,
        },
      })

      notifyPostPublished(post.title)

      // Share to groups if enabled
      if (post.shareToGroups && post.groupShares.length > 0 && result.fbPostUrl) {
        for (const share of post.groupShares) {
          const groupResult = await shareToGroup(
            result.fbPostUrl,
            share.group,
            post.groupMessage || '',
            chromeProfilePath || undefined
          )

          await db.groupShare.update({
            where: { id: share.id },
            data: {
              status: groupResult.success ? 'COMPLETED' : 'FAILED',
              sharedAt: groupResult.success ? new Date() : undefined,
            },
          })

          if (groupResult.success) {
            notifyGroupShared(share.group.name)
            await db.group.update({
              where: { id: share.group.fbGroupUrl },
              data: { lastSharedAt: new Date() },
            })
          }
        }
      }
    } else {
      const newRetryCount = (post.retryCount || 0) + 1
      const finalStatus = newRetryCount >= 3 ? 'FAILED' : 'SCHEDULED'

      await db.post.update({
        where: { id: post.id },
        data: { status: finalStatus, retryCount: newRetryCount },
      })

      await db.activityLog.create({
        data: {
          postId: post.id,
          action: 'PUBLISH',
          status: 'FAILED',
          detail: result.error || 'Unknown error',
        },
      })

      if (finalStatus === 'FAILED') {
        notifyPostFailed(post.title, result.error)
      }
    }
  } catch (err) {
    logger.error(`processPost error for ${post.id}:`, err)
    await db.post.update({ where: { id: post.id }, data: { status: 'FAILED' } })
    await db.activityLog.create({
      data: {
        postId: post.id,
        action: 'PUBLISH',
        status: 'FAILED',
        detail: err instanceof Error ? err.message : String(err),
      },
    })
    notifyPostFailed(post.title)
  }
}

async function processRecurringPosts(): Promise<void> {
  const db = getDB()
  const now = new Date()

  const rules = await db.scheduleRule.findMany({
    where: { isActive: true, nextRunAt: { lte: now } },
    include: {
      post: {
        include: {
          page: true,
          mediaItems: { include: { media: true } },
          groupShares: { include: { group: true } },
        },
      },
    },
  })

  for (const rule of rules) {
    // Duplicate the post and schedule it
    const newPost = await db.post.create({
      data: {
        title: rule.post.title,
        body: rule.post.body,
        hashtags: rule.post.hashtags,
        mentions: rule.post.mentions,
        pageId: rule.post.pageId,
        status: 'PROCESSING',
        shareToGroups: rule.post.shareToGroups,
        groupMessage: rule.post.groupMessage,
        timezone: rule.post.timezone,
        scheduledAt: now,
      },
    })

    await processPost({ ...rule.post, id: newPost.id })

    // Calculate next run
    const nextRun = calculateNextRun(rule.cronPattern, now)
    await db.scheduleRule.update({
      where: { id: rule.id },
      data: { nextRunAt: nextRun },
    })
  }
}

function calculateNextRun(cronPattern: string, from: Date): Date {
  // Simple next-minute calculation; node-cron handles the real scheduling
  const next = new Date(from.getTime() + 60000)
  return next
}
