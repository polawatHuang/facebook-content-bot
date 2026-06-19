import { registerPostsIpc } from './posts.ipc'
import { registerPagesIpc } from './pages.ipc'
import { registerGroupsIpc } from './groups.ipc'
import { registerMediaIpc } from './media.ipc'
import { registerSettingsIpc } from './settings.ipc'
import { registerSchedulerIpc } from './scheduler.ipc'
import { registerAIIpc } from './ai.ipc'
import { registerLogsIpc } from './logs.ipc'
import { registerBackupIpc } from './backup.ipc'

export function registerAllIpcHandlers(): void {
  registerPostsIpc()
  registerPagesIpc()
  registerGroupsIpc()
  registerMediaIpc()
  registerSettingsIpc()
  registerSchedulerIpc()
  registerAIIpc()
  registerLogsIpc()
  registerBackupIpc()
}
