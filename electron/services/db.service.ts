import path from 'path'
import fs from 'fs'

let prismaInstance: import('../generated/client').PrismaClient | null = null

export function getDB(): import('../generated/client').PrismaClient {
  if (!prismaInstance) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { app } = require('electron')

    // Point Prisma to the unpacked native engine when running from an asar bundle
    if (app.isPackaged) {
      const enginePath = path.join(
        process.resourcesPath,
        'app.asar.unpacked',
        'electron',
        'generated',
        'client',
        'query_engine-windows.dll.node'
      )
      process.env.PRISMA_QUERY_ENGINE_LIBRARY = enginePath
    }

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaClient } = require('../generated/client')

    const userDataPath = app.getPath('userData')
    const dbPath = path.join(userDataPath, 'database.db')

    if (!fs.existsSync(userDataPath)) {
      fs.mkdirSync(userDataPath, { recursive: true })
    }

    prismaInstance = new PrismaClient({
      datasources: {
        db: { url: `file:${dbPath}` },
      },
    })
  }
  return prismaInstance!
}

export async function initDB(): Promise<void> {
  const db = getDB()
  await db.$connect()
}

export async function closeDB(): Promise<void> {
  if (prismaInstance) {
    await prismaInstance.$disconnect()
    prismaInstance = null
  }
}
