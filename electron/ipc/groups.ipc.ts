import { ipcMain } from 'electron'
import { getDB } from '../services/db.service'
import { detectGroups } from '../services/playwright.service'
import { getSettingValue } from '../services/settings.service'

function ok<T>(data: T) { return { success: true, data } }
function err(e: unknown) { return { success: false, error: e instanceof Error ? e.message : String(e) } }

export function registerGroupsIpc(): void {
  ipcMain.handle('groups:list', async (_e, args: { search?: string } = {}) => {
    try {
      const db = getDB()
      const groups = await db.group.findMany({
        where: args.search ? { name: { contains: args.search } } : undefined,
        orderBy: { name: 'asc' },
      })
      return ok(groups)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('groups:detect', async () => {
    try {
      const chromePath = await getSettingValue('chromePath')
      const groups = await detectGroups(chromePath || undefined)
      const db = getDB()

      for (const g of groups) {
        if (!g.fbGroupUrl) continue
        await db.group.upsert({
          where: { fbGroupUrl: g.fbGroupUrl },
          update: { name: g.name },
          create: { name: g.name, fbGroupUrl: g.fbGroupUrl },
        })
      }

      const all = await db.group.findMany({ orderBy: { name: 'asc' } })
      return ok(all)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('groups:create', async (_e, data: { name: string; fbGroupUrl: string; category?: string; notes?: string }) => {
    try {
      const db = getDB()
      const group = await db.group.create({ data })
      return ok(group)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('groups:update', async (_e, { id, ...data }: { id: string; name?: string; category?: string; notes?: string }) => {
    try {
      const db = getDB()
      const group = await db.group.update({ where: { id }, data })
      return ok(group)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('groups:delete', async (_e, { id }: { id: string }) => {
    try {
      const db = getDB()
      await db.group.delete({ where: { id } })
      return ok(null)
    } catch (e) { return err(e) }
  })
}
