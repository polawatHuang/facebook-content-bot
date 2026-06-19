import { ipcMain } from 'electron'
import { generateContent, generateSmartPostingTimes } from '../services/ai.service'

function ok<T>(data: T) { return { success: true, data } }
function err(e: unknown) { return { success: false, error: e instanceof Error ? e.message : String(e) } }

export function registerAIIpc(): void {
  ipcMain.handle('ai:generate', async (_e, params: {
    product: string
    businessType: string
    keywords: string[]
    tone: string
    language?: string
  }) => {
    try {
      const result = await generateContent(params)
      return ok(result)
    } catch (e) { return err(e) }
  })

  ipcMain.handle('ai:posting-times', async (_e, { pageId }: { pageId?: string } = {}) => {
    try {
      const times = await generateSmartPostingTimes(pageId)
      return ok(times)
    } catch (e) { return err(e) }
  })
}
