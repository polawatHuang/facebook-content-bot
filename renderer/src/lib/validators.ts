import { z } from 'zod'

export const createPostSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  body: z.string().max(63206, 'Content too long'),
  hashtags: z.array(z.string()).default([]),
  mentions: z.array(z.string()).default([]),
  pageId: z.string().optional(),
  scheduledAt: z.string().optional(),
  timezone: z.string().default('Asia/Bangkok'),
  mediaIds: z.array(z.string()).default([]),
  shareToGroups: z.boolean().default(false),
  groupIds: z.array(z.string()).default([]),
  groupMessage: z.string().optional(),
  cronPattern: z.string().optional(),
})

export type CreatePostInput = z.infer<typeof createPostSchema>

export const createGroupSchema = z.object({
  name: z.string().min(1, 'Group name is required'),
  fbGroupUrl: z.string().url('Must be a valid Facebook URL'),
  category: z.string().optional(),
  notes: z.string().optional(),
})

export type CreateGroupInput = z.infer<typeof createGroupSchema>

export const createPageSchema = z.object({
  name: z.string().min(1, 'Page name is required'),
  fbPageId: z.string().min(1, 'Page ID is required'),
  fbUrl: z.string().optional(),
  category: z.string().optional(),
})

export type CreatePageInput = z.infer<typeof createPageSchema>

export const settingsSchema = z.object({
  theme: z.enum(['dark', 'light']),
  language: z.enum(['en', 'th']),
  timezone: z.string(),
  chromePath: z.string(),
  minimaxApiKey: z.string(),
  minimaxBaseUrl: z.string().url().optional(),
  schedulerEnabled: z.enum(['true', 'false']),
  notificationsEnabled: z.enum(['true', 'false']),
})

export type SettingsInput = z.infer<typeof settingsSchema>
