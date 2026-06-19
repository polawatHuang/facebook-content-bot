import archiver from 'archiver'
import fs from 'fs'
import path from 'path'
import { logger } from '../utils/logger'

function getApp() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('electron').app
}

export async function createBackup(): Promise<{ path: string }> {
  const userData = getApp().getPath('userData')
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
  const backupDir = path.join(userData, 'backups')
  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true })

  const backupPath = path.join(backupDir, `fbplanner-backup-${timestamp}.zip`)

  await new Promise<void>((resolve, reject) => {
    const output = fs.createWriteStream(backupPath)
    const archive = archiver('zip', { zlib: { level: 9 } })

    output.on('close', resolve)
    archive.on('error', reject)
    archive.pipe(output)

    // Backup database
    const dbPath = path.join(userData, 'database.db')
    if (fs.existsSync(dbPath)) {
      archive.file(dbPath, { name: 'database.db' })
    }

    // Backup media folder
    const mediaDir = path.join(userData, 'media')
    if (fs.existsSync(mediaDir)) {
      archive.directory(mediaDir, 'media')
    }

    archive.finalize()
  })

  logger.info(`Backup created: ${backupPath}`)
  return { path: backupPath }
}

export async function restoreBackup(zipPath: string): Promise<void> {
  const userData = getApp().getPath('userData')

  // Use Node's built-in zlib + unzip stream for extraction
  const { createReadStream } = await import('fs')
  const unzipper = await import('unzipper').catch(() => null)

  if (!unzipper) {
    // Fallback: copy zip to userData and let user extract manually
    const destPath = path.join(userData, `restore-${Date.now()}.zip`)
    fs.copyFileSync(zipPath, destPath)
    throw new Error(`Please extract ${destPath} manually into ${userData} and restart.`)
  }

  await createReadStream(zipPath)
    .pipe(unzipper.Extract({ path: userData }))
    .promise()

  logger.info(`Backup restored from: ${zipPath}`)
}

export async function exportLogs(format: 'csv' | 'xlsx' | 'pdf', logs: Array<{
  timestamp: Date
  action: string
  status: string
  detail?: string | null
  postId?: string | null
}>): Promise<{ path: string }> {
  const downloadsDir = getApp().getPath('downloads')
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-')

  if (format === 'csv') {
    const filePath = path.join(downloadsDir, `fb-logs-${timestamp}.csv`)
    const header = 'Timestamp,Action,Status,PostID,Detail\n'
    const rows = logs.map((l) =>
      `"${l.timestamp}","${l.action}","${l.status}","${l.postId || ''}","${(l.detail || '').replace(/"/g, '""')}"`
    ).join('\n')
    fs.writeFileSync(filePath, header + rows, 'utf8')
    return { path: filePath }
  }

  if (format === 'xlsx') {
    const ExcelJS = await import('exceljs')
    const wb = new ExcelJS.default.Workbook()
    const ws = wb.addWorksheet('Activity Logs')
    ws.columns = [
      { header: 'Timestamp', key: 'timestamp', width: 24 },
      { header: 'Action', key: 'action', width: 16 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Post ID', key: 'postId', width: 28 },
      { header: 'Detail', key: 'detail', width: 60 },
    ]
    logs.forEach((l) => ws.addRow(l))
    const filePath = path.join(downloadsDir, `fb-logs-${timestamp}.xlsx`)
    await wb.xlsx.writeFile(filePath)
    return { path: filePath }
  }

  throw new Error(`Unsupported export format: ${format}`)
}
