import sharp from 'sharp'
import path from 'path'
import fs from 'fs'
import { getDB } from './db.service'
import { logger } from '../utils/logger'

function getApp() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('electron').app
}

function getMediaDir(): string {
  const dir = path.join(getApp().getPath('userData'), 'media')
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  return dir
}

function getThumbnailDir(): string {
  const dir = path.join(getApp().getPath('userData'), 'thumbnails')
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  return dir
}

function getMimeType(ext: string): string {
  const map: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    avi: 'video/x-msvideo',
    mkv: 'video/x-matroska',
  }
  return map[ext.toLowerCase()] || 'application/octet-stream'
}

function getMediaType(ext: string): string {
  const imageExts = ['jpg', 'jpeg', 'png', 'webp']
  const videoExts = ['mp4', 'mov', 'avi', 'mkv', 'webm']
  const gifExts = ['gif']
  const lower = ext.toLowerCase()
  if (imageExts.includes(lower)) return 'IMAGE'
  if (videoExts.includes(lower)) return 'VIDEO'
  if (gifExts.includes(lower)) return 'GIF'
  return 'IMAGE'
}

interface ProcessedMedia {
  id: string
  type: string
  filename: string
  originalName: string
  path: string
  thumbnailPath: string | null
  size: number
  mimeType: string
  width: number | null
  height: number | null
  duration: number | null
}

export async function processAndSaveMedia(
  sourcePath: string,
  folderId?: string
): Promise<ProcessedMedia> {
  const db = getDB()
  const mediaDir = getMediaDir()
  const thumbDir = getThumbnailDir()

  const originalName = path.basename(sourcePath)
  const ext = path.extname(originalName).replace('.', '')
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
  const filename = `${id}.${ext}`
  const destPath = path.join(mediaDir, filename)
  const mimeType = getMimeType(ext)
  const mediaType = getMediaType(ext)

  // Copy file
  fs.copyFileSync(sourcePath, destPath)
  const size = fs.statSync(destPath).size

  let width: number | null = null
  let height: number | null = null
  let thumbnailPath: string | null = null
  let duration: number | null = null

  if (mediaType === 'IMAGE' || mediaType === 'GIF') {
    try {
      const meta = await sharp(destPath).metadata()
      width = meta.width ?? null
      height = meta.height ?? null

      // Generate thumbnail
      const thumbName = `thumb-${id}.webp`
      const thumbPath = path.join(thumbDir, thumbName)
      await sharp(destPath)
        .resize(300, 300, { fit: 'cover' })
        .webp({ quality: 80 })
        .toFile(thumbPath)
      thumbnailPath = thumbPath
    } catch (err) {
      logger.warn('Image processing error:', err)
    }
  } else if (mediaType === 'VIDEO') {
    // For video, generate thumbnail via FFmpeg if available
    try {
      thumbnailPath = await generateVideoThumbnail(destPath, thumbDir, id)
    } catch (err) {
      logger.warn('Video thumbnail error:', err)
    }
  }

  const record = await db.media.create({
    data: {
      type: mediaType,
      filename,
      originalName,
      path: destPath,
      thumbnailPath,
      size,
      mimeType,
      width,
      height,
      duration,
      folderId: folderId || null,
    },
  })

  return record as ProcessedMedia
}

async function generateVideoThumbnail(
  videoPath: string,
  thumbDir: string,
  id: string
): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const ffmpeg = require('fluent-ffmpeg')
      const thumbName = `thumb-${id}.jpg`
      const thumbPath = path.join(thumbDir, thumbName)

      ffmpeg(videoPath)
        .screenshots({
          count: 1,
          folder: thumbDir,
          filename: thumbName,
          size: '300x300',
        })
        .on('end', () => resolve(thumbPath))
        .on('error', () => resolve(null))
    } catch {
      resolve(null)
    }
  })
}

export async function deleteMedia(id: string): Promise<void> {
  const db = getDB()
  const media = await db.media.findUnique({ where: { id } })
  if (!media) return

  // Delete files
  if (fs.existsSync(media.path)) fs.unlinkSync(media.path)
  if (media.thumbnailPath && fs.existsSync(media.thumbnailPath)) {
    fs.unlinkSync(media.thumbnailPath)
  }

  await db.media.delete({ where: { id } })
}

export function getMediaUrl(filePath: string): string {
  // In Electron, we can use file:// protocol to serve local files
  return `file://${filePath.replace(/\\/g, '/')}`
}
