import { getDB } from './db.service'
import { encrypt, decrypt } from '../utils/encrypt'

function getEncryptionKey(): string {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { app } = require('electron')
  return app.getName() + '-secret-key-v1'
}

const ENCRYPTED_KEYS = new Set(['minimaxApiKey', 'encryptedToken'])

export async function getSetting(key: string): Promise<string | null> {
  const db = getDB()
  const setting = await db.setting.findUnique({ where: { key } })
  if (!setting) return null

  if (ENCRYPTED_KEYS.has(key)) {
    try {
      return decrypt(setting.value, getEncryptionKey())
    } catch {
      return setting.value
    }
  }

  return setting.value
}

export async function getSettingValue(key: string): Promise<string | null> {
  return getSetting(key)
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = getDB()
  const storedValue = ENCRYPTED_KEYS.has(key) ? encrypt(value, getEncryptionKey()) : value

  await db.setting.upsert({
    where: { key },
    update: { value: storedValue },
    create: { key, value: storedValue },
  })
}

export async function getDefaultSettings(): Promise<Record<string, string>> {
  return {
    theme: 'dark',
    language: 'en',
    timezone: 'Asia/Bangkok',
    chromePath: '',
    minimaxApiKey: '',
    minimaxBaseUrl: 'https://api.minimax.chat/v1',
    schedulerEnabled: 'true',
    mediaStoragePath: '',
    notificationsEnabled: 'true',
  }
}

export async function initDefaultSettings(): Promise<void> {
  const defaults = await getDefaultSettings()
  for (const [key, value] of Object.entries(defaults)) {
    const existing = await getSettingValue(key)
    if (existing === null) {
      await setSetting(key, value)
    }
  }
}
