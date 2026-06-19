import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow } from 'date-fns'
import type { IpcResponse } from './ipc-types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '-'
  try {
    return format(new Date(date), 'dd MMM yyyy, HH:mm')
  } catch {
    return '-'
  }
}

export function formatRelative(date: string | Date | null | undefined): string {
  if (!date) return '-'
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true })
  } catch {
    return '-'
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function getStatusColor(status: string): string {
  const map: Record<string, string> = {
    DRAFT: 'bg-gray-500/20 text-gray-400',
    SCHEDULED: 'bg-blue-500/20 text-blue-400',
    PROCESSING: 'bg-yellow-500/20 text-yellow-400',
    PUBLISHED: 'bg-green-500/20 text-green-400',
    FAILED: 'bg-red-500/20 text-red-400',
    PAUSED: 'bg-orange-500/20 text-orange-400',
  }
  return map[status] || 'bg-gray-500/20 text-gray-400'
}

export async function invoke<T>(channel: string, payload?: unknown): Promise<T> {
  const res = await window.api.invoke(channel, payload) as IpcResponse<T>
  if (!res.success) throw new Error(res.error)
  return res.data
}

export function parseJson<T>(json: string, fallback: T): T {
  try { return JSON.parse(json) as T } catch { return fallback }
}
