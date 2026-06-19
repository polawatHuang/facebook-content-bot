import * as React from 'react'
import * as ToastPrimitive from '@radix-ui/react-toast'
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react'
import { cn } from '../../lib/utils'

const ToastProvider = ToastPrimitive.Provider
const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Viewport
    ref={ref}
    className={cn('fixed top-4 right-4 z-[100] flex max-h-screen w-full max-w-[380px] flex-col gap-2 p-4', className)}
    {...props}
  />
))
ToastViewport.displayName = ToastPrimitive.Viewport.displayName

export interface ToastData {
  id: string
  type: 'success' | 'error' | 'info' | 'warning'
  title: string
  description?: string
}

const toastIcons = {
  success: <CheckCircle className="h-5 w-5 text-green-400" />,
  error: <AlertCircle className="h-5 w-5 text-red-400" />,
  info: <Info className="h-5 w-5 text-blue-400" />,
  warning: <AlertTriangle className="h-5 w-5 text-yellow-400" />,
}

let toastQueue: ToastData[] = []
let setToastsExternal: ((t: ToastData[]) => void) | null = null

export function toast(data: Omit<ToastData, 'id'>): void {
  const item = { ...data, id: Date.now().toString() }
  toastQueue = [...toastQueue, item]
  setToastsExternal?.(toastQueue)
  setTimeout(() => {
    toastQueue = toastQueue.filter((t) => t.id !== item.id)
    setToastsExternal?.(toastQueue)
  }, 4000)
}

export function Toaster() {
  const [toasts, setToasts] = React.useState<ToastData[]>([])

  React.useEffect(() => {
    setToastsExternal = setToasts
    return () => { setToastsExternal = null }
  }, [])

  return (
    <ToastProvider swipeDirection="right">
      {toasts.map((t) => (
        <ToastPrimitive.Root
          key={t.id}
          className={cn(
            'glass flex items-start gap-3 rounded-xl p-4 shadow-lg border border-white/10 data-[state=open]:animate-fade-in data-[state=closed]:animate-out data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[state=closed]:slide-out-to-right-full'
          )}
        >
          {toastIcons[t.type]}
          <div className="flex-1 min-w-0">
            <ToastPrimitive.Title className="text-sm font-semibold text-foreground">{t.title}</ToastPrimitive.Title>
            {t.description && (
              <ToastPrimitive.Description className="text-xs text-muted-foreground mt-0.5">{t.description}</ToastPrimitive.Description>
            )}
          </div>
          <ToastPrimitive.Close className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="h-4 w-4" />
          </ToastPrimitive.Close>
        </ToastPrimitive.Root>
      ))}
      <ToastViewport />
    </ToastProvider>
  )
}
