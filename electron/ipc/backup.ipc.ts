import { ipcMain, dialog } from 'electron'
import { createBackup, restoreBackup } from '../services/backup.service'

function ok<T>(data: T) { return { success: true, data } }
function err(e: unknown) { return { success: false, error: e instanceof Error ? e.message : String(e) } }

export function registerBackupIpc(): void {
  ipcMain.handle('backup:create', async () => {
    try {
      const result = await createBackup()
      return ok(result)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('backup:restore', async () => {
    try {
      const result = await dialog.showOpenDialog({
        properties: ['openFile'],
        filters: [{ name: 'Backup', extensions: ['zip'] }],
      })
      if (result.canceled || result.filePaths.length === 0) return ok(null)
      await restoreBackup(result.filePaths[0])
      return ok({ restored: true })
    } catch (e) { return err(e) }
  })

  ipcMain.handle('backup:open-folder', async () => {
    try {
      const { app, shell } = await import('electron')
      const backupDir = require('path').join(app.getPath('userData'), 'backups')
      await shell.openPath(backupDir)
      return ok(null)
    } catch (e) { return err(e) }
  })
}
