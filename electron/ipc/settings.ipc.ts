import { ipcMain } from 'electron'
import { getSetting, setSetting, getDefaultSettings } from '../services/settings.service'

function ok<T>(data: T) { return { success: true, data } }
function err(e: unknown) { return { success: false, error: e instanceof Error ? e.message : String(e) } }

export function registerSettingsIpc(): void {
  ipcMain.handle('settings:get', async (_e, { key }: { key: string }) => {
    try {
      const value = await getSetting(key)
      return ok(value)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('settings:get-all', async () => {
    try {
      const defaults = await getDefaultSettings()
      const result: Record<string, string | null> = {}
      for (const key of Object.keys(defaults)) {
        result[key] = await getSetting(key)
      }
      return ok(result)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('settings:set', async (_e, { key, value }: { key: string; value: string }) => {
    try {
      await setSetting(key, value)
      return ok(null)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('settings:set-many', async (_e, settings: Record<string, string>) => {
    try {
      for (const [key, value] of Object.entries(settings)) {
        await setSetting(key, value)
      }
      return ok(null)
    } catch (e) { return err(e) }
  })
}
