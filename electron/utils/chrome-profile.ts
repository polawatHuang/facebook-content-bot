import path from 'path'
import os from 'os'
import fs from 'fs'

export function getDefaultChromeProfilePath(): string {
  const platform = process.platform

  if (platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local')
    return path.join(localAppData, 'Google', 'Chrome', 'User Data')
  }

  if (platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'Google', 'Chrome')
  }

  return path.join(os.homedir(), '.config', 'google-chrome')
}

export function chromeProfileExists(profilePath: string): boolean {
  return fs.existsSync(profilePath)
}

export function getChromePaths(): { dataDir: string; exists: boolean } {
  const dataDir = getDefaultChromeProfilePath()
  return { dataDir, exists: chromeProfileExists(dataDir) }
}
