import { ipcMain } from 'electron'
import { getDB } from '../services/db.service'
import { detectPages } from '../services/playwright.service'
import { getSettingValue } from '../services/settings.service'

function ok<T>(data: T) { return { success: true, data } }
function err(e: unknown) { return { success: false, error: e instanceof Error ? e.message : String(e) } }

export function registerPagesIpc(): void {
  ipcMain.handle('pages:list', async () => {
    try {
      const db = getDB()
      const pages = await db.page.findMany({ orderBy: { name: 'asc' } })
      return ok(pages)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('pages:detect', async () => {
    try {
      const chromePath = await getSettingValue('chromePath')
      const pages = await detectPages(chromePath || undefined)
      const db = getDB()

      // Upsert detected pages
      for (const p of pages) {
        if (!p.fbPageId) continue
        await db.page.upsert({
          where: { fbPageId: p.fbPageId },
          update: { name: p.name, fbUrl: p.fbUrl },
          create: { name: p.name, fbPageId: p.fbPageId, fbUrl: p.fbUrl },
        })
      }

      const all = await db.page.findMany({ orderBy: { name: 'asc' } })
      return ok(all)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('pages:create', async (_e, data: { name: string; fbPageId: string; fbUrl?: string; category?: string }) => {
    try {
      const db = getDB()
      const page = await db.page.create({ data })
      return ok(page)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('pages:update', async (_e, { id, ...data }: { id: string; name?: string; isActive?: boolean; category?: string }) => {
    try {
      const db = getDB()
      const page = await db.page.update({ where: { id }, data })
      return ok(page)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('pages:delete', async (_e, { id }: { id: string }) => {
    try {
      const db = getDB()
      await db.page.delete({ where: { id } })
      return ok(null)
    } catch (e) { return err(e) }
  })
}
