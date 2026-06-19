import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion } from 'framer-motion'
import { Users, Plus, Search, Trash, Edit, RefreshCw, ExternalLink, Loader2 } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog'
import { useGroupStore } from '../stores/useGroupStore'
import { invoke, formatDate } from '../lib/utils'
import { toast } from '../components/ui/toaster'
import { createGroupSchema, type CreateGroupInput } from '../lib/validators'
import type { Group } from '../lib/ipc-types'

export default function Groups() {
  const { groups, detecting, fetchGroups, detectGroups, deleteGroup } = useGroupStore()
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [editGroup, setEditGroup] = useState<Group | null>(null)
  const [saving, setSaving] = useState(false)

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<CreateGroupInput>({
    resolver: zodResolver(createGroupSchema),
  })

  useEffect(() => {
    fetchGroups()
  }, [])

  const filtered = groups.filter((g) =>
    !search || g.name.toLowerCase().includes(search.toLowerCase())
  )

  const openEdit = (group: Group) => {
    setEditGroup(group)
    setValue('name', group.name)
    setValue('fbGroupUrl', group.fbGroupUrl)
    setValue('category', group.category || '')
    setValue('notes', group.notes || '')
    setShowAdd(true)
  }

  const onSubmit = async (data: CreateGroupInput) => {
    setSaving(true)
    try {
      if (editGroup) {
        await invoke('groups:update', { id: editGroup.id, ...data })
        toast({ type: 'success', title: 'Group updated' })
      } else {
        await invoke('groups:create', data)
        toast({ type: 'success', title: 'Group added' })
      }
      setShowAdd(false)
      setEditGroup(null)
      reset()
      fetchGroups()
    } catch (e) {
      toast({ type: 'error', title: 'Failed to save', description: String(e) })
    } finally {
      setSaving(false)
    }
  }

  const handleDetect = async () => {
    try {
      await detectGroups()
      toast({ type: 'success', title: 'Groups detected from Chrome' })
    } catch (e) {
      toast({ type: 'error', title: 'Detection failed', description: String(e) })
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this group?')) return
    try {
      await deleteGroup(id)
      toast({ type: 'success', title: 'Group removed' })
    } catch (e) {
      toast({ type: 'error', title: 'Failed to remove', description: String(e) })
    }
  }

  return (
    <div className="p-6 space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search groups..." className="pl-9 h-9 w-64" />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="h-9 gap-2" onClick={handleDetect} disabled={detecting}>
            {detecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Detect from Chrome
          </Button>
          <Button size="sm" className="h-9 gap-2" onClick={() => { setEditGroup(null); reset(); setShowAdd(true) }}>
            <Plus className="h-4 w-4" /> Add Group
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
          <Users className="h-10 w-10 mb-3 opacity-20" />
          <p className="text-base font-medium">No groups yet</p>
          <p className="text-sm">Add groups manually or detect from Chrome</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map((group, i) => (
            <motion.div
              key={group.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="hover:border-white/15 transition-all">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center flex-shrink-0">
                      <Users className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-foreground">{group.name}</h3>
                      {group.category && <p className="text-xs text-muted-foreground">{group.category}</p>}
                      {group.notes && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{group.notes}</p>}
                      {group.lastSharedAt && (
                        <p className="text-xs text-muted-foreground mt-1">Last shared: {formatDate(group.lastSharedAt)}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 mt-3">
                    <a href={group.fbGroupUrl} target="_blank" rel="noreferrer" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 flex-1 min-w-0 truncate">
                      <ExternalLink className="h-3 w-3 flex-shrink-0" />
                      <span className="truncate">{group.fbGroupUrl}</span>
                    </a>
                    <Button variant="ghost" size="icon" className="h-7 w-7 flex-shrink-0" onClick={() => openEdit(group)}>
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 flex-shrink-0 text-red-400 hover:text-red-300" onClick={() => handleDelete(group.id)}>
                      <Trash className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={showAdd} onOpenChange={(open) => { setShowAdd(open); if (!open) { setEditGroup(null); reset() } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editGroup ? 'Edit Group' : 'Add Facebook Group'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <Label className="text-xs">Group Name *</Label>
              <Input {...register('name')} placeholder="Marketing Community" className="mt-1" />
              {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <Label className="text-xs">Facebook Group URL *</Label>
              <Input {...register('fbGroupUrl')} placeholder="https://www.facebook.com/groups/..." className="mt-1" />
              {errors.fbGroupUrl && <p className="text-xs text-red-400 mt-1">{errors.fbGroupUrl.message}</p>}
            </div>
            <div>
              <Label className="text-xs">Category</Label>
              <Input {...register('category')} placeholder="Marketing, SME, etc." className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Notes</Label>
              <Input {...register('notes')} placeholder="Optional notes..." className="mt-1" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                {editGroup ? 'Save Changes' : 'Add Group'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
