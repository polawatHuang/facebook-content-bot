import { ipcMain } from 'electron'
import { getDB } from '../services/db.service'
import { exportLogs } from '../services/backup.service'

function ok<T>(data: T) { return { success: true, data } }
function err(e: unknown) { return { success: false, error: e instanceof Error ? e.message : String(e) } }

export function registerLogsIpc(): void {
  ipcMain.handle('logs:list', async (_e, args: { postId?: string; limit?: number } = {}) => {
    try {
      const db = getDB()
      const logs = await db.activityLog.findMany({
        where: args.postId ? { postId: args.postId } : undefined,
        orderBy: { timestamp: 'desc' },
        take: args.limit || 100,
        include: { post: { select: { title: true } } },
      })
      return ok(logs)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('logs:export', async (_e, { format }: { format: 'csv' | 'xlsx' | 'pdf' }) => {
    try {
      const db = getDB()
      const logs = await db.activityLog.findMany({
        orderBy: { timestamp: 'desc' },
        take: 10000,
      })
      const result = await exportLogs(format, logs)
      return ok(result)
    } catch (e) { return err(e) }
  })
}
