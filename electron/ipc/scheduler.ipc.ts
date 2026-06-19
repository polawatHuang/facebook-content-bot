import { ipcMain } from 'electron'
import { startScheduler, stopScheduler, getSchedulerStatus } from '../services/scheduler.service'
import { getDB } from '../services/db.service'

function ok<T>(data: T) { return { success: true, data } }
function err(e: unknown) { return { success: false, error: e instanceof Error ? e.message : String(e) } }

export function registerSchedulerIpc(): void {
  ipcMain.handle('scheduler:status', async () => {
    try {
      const db = getDB()
      const status = getSchedulerStatus()
      const nextJobs = await db.post.findMany({
        where: { status: 'SCHEDULED', scheduledAt: { not: null } },
        orderBy: { scheduledAt: 'asc' },
        take: 10,
        select: { id: true, title: true, scheduledAt: true, page: { select: { name: true } } },
      })
      return ok({ ...status, nextJobs })
    } catch (e) { return err(e) }
  })

  ipcMain.handle('scheduler:start', async () => {
    try {
      startScheduler()
      return ok(null)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('scheduler:stop', async () => {
    try {
      stopScheduler()
      return ok(null)
    } catch (e) { return err(e) }
  })
}
