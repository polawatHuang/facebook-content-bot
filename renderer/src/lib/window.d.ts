interface Window {
  api: {
    invoke: (channel: string, payload?: unknown) => Promise<unknown>
    on: (channel: string, listener: (...args: unknown[]) => void) => void
    off: (channel: string, listener: (...args: unknown[]) => void) => void
    once: (channel: string, listener: (...args: unknown[]) => void) => void
  }
}
