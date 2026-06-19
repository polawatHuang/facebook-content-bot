import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { motion } from 'framer-motion'
import { Moon, Sun, Globe, Clock, Chrome, Key, Database, Bell, RefreshCw, Download, Upload, Loader2, CheckCircle, AlertCircle } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Switch } from '../components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useUIStore } from '../stores/useUIStore'
import { invoke } from '../lib/utils'
import { toast } from '../components/ui/toaster'

const TIMEZONES = [
  'Asia/Bangkok', 'Asia/Singapore', 'Asia/Tokyo', 'Asia/Shanghai', 'Asia/Jakarta',
  'UTC', 'America/New_York', 'America/Chicago', 'America/Los_Angeles',
  'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Australia/Sydney',
]

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'th', label: 'Thai (ไทย)' },
]

export default function Settings() {
  const { settings, fetchSettings, updateSettings } = useSettingsStore()
  const { theme, setTheme } = useUIStore()
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [fbStatus, setFbStatus] = useState<'unknown' | 'connected' | 'disconnected'>('unknown')
  const [backingUp, setBackingUp] = useState(false)

  const { register, control, handleSubmit, reset, watch } = useForm({
    defaultValues: {
      timezone: 'Asia/Bangkok',
      language: 'en',
      chromePath: '',
      minimaxApiKey: '',
      minimaxBaseUrl: 'https://api.minimax.chat/v1',
      schedulerEnabled: 'true',
      notificationsEnabled: 'true',
    }
  })

  useEffect(() => {
    fetchSettings()
  }, [])

  useEffect(() => {
    if (settings) {
      reset({
        timezone: settings.timezone,
        language: settings.language,
        chromePath: settings.chromePath,
        minimaxApiKey: settings.minimaxApiKey,
        minimaxBaseUrl: settings.minimaxBaseUrl,
        schedulerEnabled: settings.schedulerEnabled,
        notificationsEnabled: settings.notificationsEnabled,
      })
    }
  }, [settings])

  const onSubmit = async (data: Record<string, string>) => {
    setSaving(true)
    try {
      await updateSettings(data)
      toast({ type: 'success', title: 'Settings saved' })
    } catch (e) {
      toast({ type: 'error', title: 'Failed to save', description: String(e) })
    } finally {
      setSaving(false)
    }
  }

  const testFacebookConnection = async () => {
    setTesting(true)
    try {
      const result = await invoke<boolean>('pages:detect')
      setFbStatus(Array.isArray(result) && result.length >= 0 ? 'connected' : 'disconnected')
      toast({ type: 'success', title: 'Facebook connected', description: `${Array.isArray(result) ? result.length : 0} pages found` })
    } catch {
      setFbStatus('disconnected')
      toast({ type: 'error', title: 'Not connected', description: 'Please open Chrome and log in to Facebook first' })
    } finally {
      setTesting(false)
    }
  }

  const handleBackup = async () => {
    setBackingUp(true)
    try {
      const result = await invoke<{ path: string }>('backup:create')
      toast({ type: 'success', title: 'Backup created', description: result.path })
    } catch (e) {
      toast({ type: 'error', title: 'Backup failed', description: String(e) })
    } finally {
      setBackingUp(false)
    }
  }

  const handleRestore = async () => {
    try {
      await invoke('backup:restore')
      toast({ type: 'info', title: 'Restore complete', description: 'Please restart the application.' })
    } catch (e) {
      toast({ type: 'error', title: 'Restore failed', description: String(e) })
    }
  }

  return (
    <div className="p-6 animate-fade-in">
      <form onSubmit={handleSubmit((d) => onSubmit(d as Record<string, string>))}>
        <Tabs defaultValue="general">
          <TabsList className="mb-6">
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="facebook">Facebook</TabsTrigger>
            <TabsTrigger value="ai">AI Settings</TabsTrigger>
            <TabsTrigger value="scheduler">Scheduler</TabsTrigger>
            <TabsTrigger value="backup">Backup</TabsTrigger>
          </TabsList>

          {/* General */}
          <TabsContent value="general" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Globe className="h-4 w-4" /> Appearance & Locale</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-medium">Theme</Label>
                    <p className="text-xs text-muted-foreground mt-0.5">Switch between dark and light mode</p>
                  </div>
                  <div className="flex items-center gap-2 glass rounded-lg p-1">
                    <button type="button" onClick={() => { setTheme('dark'); updateSettings({ theme: 'dark' }) }} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors ${theme === 'dark' ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
                      <Moon className="h-4 w-4" /> Dark
                    </button>
                    <button type="button" onClick={() => { setTheme('light'); updateSettings({ theme: 'light' }) }} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors ${theme === 'light' ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
                      <Sun className="h-4 w-4" /> Light
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs mb-1">Language</Label>
                    <Controller
                      name="language"
                      control={control}
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {LANGUAGES.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                  <div>
                    <Label className="text-xs mb-1">Default Timezone</Label>
                    <Controller
                      name="timezone"
                      control={control}
                      render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {TIMEZONES.map((tz) => <SelectItem key={tz} value={tz}>{tz}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Bell className="h-4 w-4" /> Notifications</CardTitle></CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-medium">Desktop notifications</Label>
                    <p className="text-xs text-muted-foreground mt-0.5">Get notified on publish success/failure</p>
                  </div>
                  <Controller
                    name="notificationsEnabled"
                    control={control}
                    render={({ field }) => (
                      <Switch checked={field.value === 'true'} onCheckedChange={(c) => field.onChange(c ? 'true' : 'false')} />
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Facebook */}
          <TabsContent value="facebook" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Chrome className="h-4 w-4" /> Chrome Profile</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">Specify your Chrome user data directory. Leave blank to use the default Chrome profile path.</p>
                <div>
                  <Label className="text-xs mb-1">Chrome User Data Path</Label>
                  <Input {...register('chromePath')} placeholder="C:\Users\YourName\AppData\Local\Google\Chrome\User Data" className="font-mono text-xs" />
                </div>
                <div className="flex items-center gap-3">
                  <Button type="button" variant="outline" className="gap-2" onClick={testFacebookConnection} disabled={testing}>
                    {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                    Test Connection
                  </Button>
                  {fbStatus === 'connected' && <span className="flex items-center gap-1.5 text-sm text-green-400"><CheckCircle className="h-4 w-4" /> Connected</span>}
                  {fbStatus === 'disconnected' && <span className="flex items-center gap-1.5 text-sm text-red-400"><AlertCircle className="h-4 w-4" /> Not connected</span>}
                </div>
                <div className="glass rounded-xl p-3 text-xs text-muted-foreground space-y-1">
                  <p className="font-medium text-foreground">How to connect:</p>
                  <p>1. Open Google Chrome normally</p>
                  <p>2. Log in to Facebook as usual</p>
                  <p>3. Return here and click Test Connection</p>
                  <p>4. The app will reuse your active session</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI */}
          <TabsContent value="ai" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Key className="h-4 w-4" /> Minimax AI Configuration</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label className="text-xs mb-1">API Key</Label>
                  <Input {...register('minimaxApiKey')} type="password" placeholder="Your Minimax API key" />
                  <p className="text-xs text-muted-foreground mt-1">Stored encrypted on your local machine. Never shared.</p>
                </div>
                <div>
                  <Label className="text-xs mb-1">API Base URL</Label>
                  <Input {...register('minimaxBaseUrl')} placeholder="https://api.minimax.chat/v1" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Scheduler */}
          <TabsContent value="scheduler" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Clock className="h-4 w-4" /> Auto-Publisher Settings</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-medium">Enable Scheduler</Label>
                    <p className="text-xs text-muted-foreground mt-0.5">Automatically publish scheduled posts in the background</p>
                  </div>
                  <Controller
                    name="schedulerEnabled"
                    control={control}
                    render={({ field }) => (
                      <Switch checked={field.value === 'true'} onCheckedChange={(c) => field.onChange(c ? 'true' : 'false')} />
                    )}
                  />
                </div>
                <div className="glass rounded-xl p-3 text-xs text-muted-foreground">
                  The scheduler runs every minute in the background, even when the app window is minimized. It checks for posts due to publish and uses your Chrome session to post automatically.
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Backup */}
          <TabsContent value="backup" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Database className="h-4 w-4" /> Backup & Restore</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">Back up your database and media files to a zip archive. Restore from a previous backup to recover your data.</p>
                <div className="flex gap-3">
                  <Button type="button" variant="outline" className="gap-2" onClick={handleBackup} disabled={backingUp}>
                    {backingUp ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                    Create Backup
                  </Button>
                  <Button type="button" variant="outline" className="gap-2" onClick={handleRestore}>
                    <Upload className="h-4 w-4" /> Restore from Backup
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => invoke('backup:open-folder', {})}>
                    Open Backup Folder
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <div className="mt-6 flex justify-end">
            <Button type="submit" disabled={saving} className="gap-2">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save Settings
            </Button>
          </div>
        </Tabs>
      </form>
    </div>
  )
}
