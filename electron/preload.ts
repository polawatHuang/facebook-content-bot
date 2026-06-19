import { contextBridge, ipcRenderer } from 'electron'

type IpcChannel = string
type IpcPayload = unknown

const api = {
  invoke: (channel: IpcChannel, payload?: IpcPayload) => ipcRenderer.invoke(channel, payload),
  on: (channel: IpcChannel, listener: (...args: unknown[]) => void) => {
    ipcRenderer.on(channel, (_event, ...args) => listener(...args))
  },
  off: (channel: IpcChannel, listener: (...args: unknown[]) => void) => {
    ipcRenderer.removeListener(channel, listener as Parameters<typeof ipcRenderer.removeListener>[1])
  },
  once: (channel: IpcChannel, listener: (...args: unknown[]) => void) => {
    ipcRenderer.once(channel, (_event, ...args) => listener(...args))
  },
}

contextBridge.exposeInMainWorld('api', api)

export type WindowAPI = typeof api
