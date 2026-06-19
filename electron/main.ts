import { app, BrowserWindow, shell, Menu, Tray, nativeImage } from 'electron'
import path from 'path'
import { initDB, closeDB } from './services/db.service'
import { initDefaultSettings } from './services/settings.service'
import { startScheduler, stopScheduler } from './services/scheduler.service'
import { registerAllIpcHandlers } from './ipc/index'

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null

function createTray(): void {
  const iconPath = isDev
    ? path.join(__dirname, '../../resources/icon.png')
    : path.join(process.resourcesPath, 'icon.png')

  try {
    const icon = nativeImage.createFromPath(iconPath)
    tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon)
    tray.setToolTip('Facebook Content Planner')
    tray.setContextMenu(
      Menu.buildFromTemplate([
        { label: 'Open', click: () => mainWindow?.show() },
        { type: 'separator' },
        { label: 'Quit', click: () => { app.quit() } },
      ])
    )
    tray.on('double-click', () => mainWindow?.show())
  } catch {
    // Tray icon is optional
  }
}

async function createWindow(): Promise<void> {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'Facebook Content Planner',
    backgroundColor: '#0f0f13',
    frame: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  })

  // Allow loading local file:// media
  mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: file: blob:; img-src 'self' data: file: blob: https:; media-src 'self' file: blob:;"
        ],
      },
    })
  })

  if (isDev) {
    await mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    await mainWindow.loadFile(path.join(__dirname, '../../renderer/dist/index.html'))
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('close', (e) => {
    if (!app.isQuitting) {
      e.preventDefault()
      mainWindow?.hide()
    }
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
}

app.on('before-quit', () => {
  app.isQuitting = true
})

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Electron {
    interface App {
      isQuitting: boolean
    }
  }
}

app.isQuitting = false

app.whenReady().then(async () => {
  try {
    // Initialize database
    await initDB()
    await initDefaultSettings()

    // Register all IPC handlers
    registerAllIpcHandlers()

    // Start background scheduler
    startScheduler()

    // Create system tray
    createTray()

    // Create main window
    await createWindow()

    app.on('activate', async () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        await createWindow()
      } else {
        mainWindow?.show()
      }
    })
  } catch (err) {
    console.error('App startup error:', err)
    app.quit()
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    // Don't quit — keep scheduler running in background via tray
  }
})

app.on('before-quit', async () => {
  stopScheduler()
  await closeDB()
})
