import { ipcMain, dialog } from 'electron'
import { getDB } from '../services/db.service'
import { processAndSaveMedia, deleteMedia, getMediaUrl } from '../services/media.service'

function ok<T>(data: T) { return { success: true, data } }
function err(e: unknown) { return { success: false, error: e instanceof Error ? e.message : String(e) } }

export function registerMediaIpc(): void {
  ipcMain.handle('media:list', async (_e, args: { folderId?: string; type?: string; search?: string; tags?: string[] } = {}) => {
    try {
      const db = getDB()
      const media = await db.media.findMany({
        where: {
          ...(args.folderId !== undefined && { folderId: args.folderId || null }),
          ...(args.type && { type: args.type }),
          ...(args.search && {
            OR: [
              { filename: { contains: args.search } },
              { originalName: { contains: args.search } },
            ],
          }),
        },
        include: { folder: true },
        orderBy: { createdAt: 'desc' },
      })
      return ok(media.map((m) => ({ ...m, url: getMediaUrl(m.path), thumbnailUrl: m.thumbnailPath ? getMediaUrl(m.thumbnailPath) : null })))
    } catch (e) { return err(e) }
  })

  ipcMain.handle('media:upload', async (_e, { filePaths, folderId }: { filePaths?: string[]; folderId?: string }) => {
    try {
      let paths = filePaths
      if (!paths || paths.length === 0) {
        const result = await dialog.showOpenDialog({
          properties: ['openFile', 'multiSelections'],
          filters: [
            { name: 'Media', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'mov', 'avi', 'mkv'] },
          ],
        })
        if (result.canceled) return ok([])
        paths = result.filePaths
      }

      const results = []
      for (const filePath of paths) {
        const media = await processAndSaveMedia(filePath, folderId)
        results.push({ ...media, url: getMediaUrl(media.path), thumbnailUrl: media.thumbnailPath ? getMediaUrl(media.thumbnailPath) : null })
      }
      return ok(results)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('media:delete', async (_e, { id }: { id: string }) => {
    try {
      await deleteMedia(id)
      return ok(null)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('media:folders:list', async () => {
    try {
      const db = getDB()
      const folders = await db.mediaFolder.findMany({
        include: { children: true, _count: { select: { media: true } } },
        orderBy: { name: 'asc' },
      })
      return ok(folders)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('media:folders:create', async (_e, { name, parentId }: { name: string; parentId?: string }) => {
    try {
      const db = getDB()
      const folder = await db.mediaFolder.create({ data: { name, parentId: parentId || null } })
      return ok(folder)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('media:folders:delete', async (_e, { id }: { id: string }) => {
    try {
      const db = getDB()
      await db.mediaFolder.delete({ where: { id } })
      return ok(null)
    } catch (e) { return err(e) }
  })
}
