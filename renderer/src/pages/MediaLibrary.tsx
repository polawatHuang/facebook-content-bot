import { useEffect, useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Upload, Folder, FolderPlus, Trash, Image, Video, Grid3X3, List, X, Play } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Card } from '../components/ui/card'
import { useMediaStore } from '../stores/useMediaStore'
import { formatFileSize } from '../lib/utils'
import { toast } from '../components/ui/toaster'
import { invoke } from '../lib/utils'
import type { Media, MediaFolder } from '../lib/ipc-types'

type ViewMode = 'grid' | 'list'
type FilterType = 'ALL' | 'IMAGE' | 'VIDEO' | 'GIF'

export default function MediaLibrary() {
  const { mediaItems, folders, loading, fetchMedia, fetchFolders, uploadMedia, deleteMedia, currentFolderId, setCurrentFolder } = useMediaStore()
  const [search, setSearch] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [filterType, setFilterType] = useState<FilterType>('ALL')
  const [preview, setPreview] = useState<Media | null>(null)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    fetchMedia()
    fetchFolders()
  }, [])

  useEffect(() => {
    fetchMedia({ type: filterType === 'ALL' ? undefined : filterType, search: search || undefined })
  }, [filterType, search])

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    setUploading(true)
    try {
      const paths = acceptedFiles.map((f) => (f as File & { path?: string }).path || '')
      await uploadMedia(paths.filter(Boolean))
      toast({ type: 'success', title: `Uploaded ${acceptedFiles.length} file(s)` })
    } catch (e) {
      toast({ type: 'error', title: 'Upload failed', description: String(e) })
    } finally {
      setUploading(false)
    }
  }, [uploadMedia])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [], 'video/*': [] },
    noClick: true,
  })

  const handleDelete = async (id: string) => {
    try {
      await deleteMedia(id)
      toast({ type: 'success', title: 'Media deleted' })
    } catch (e) {
      toast({ type: 'error', title: 'Delete failed', description: String(e) })
    }
  }

  const handleCreateFolder = async () => {
    const name = prompt('Folder name:')
    if (!name) return
    try {
      await invoke('media:folders:create', { name, parentId: currentFolderId || undefined })
      fetchFolders()
      toast({ type: 'success', title: `Folder "${name}" created` })
    } catch (e) {
      toast({ type: 'error', title: 'Failed to create folder', description: String(e) })
    }
  }

  const filtered = mediaItems.filter((m) => {
    if (filterType !== 'ALL' && m.type !== filterType) return false
    if (search && !m.originalName.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <div className="h-full flex overflow-hidden" {...getRootProps()}>
      <input {...getInputProps()} />

      {/* Folder sidebar */}
      <div className="w-52 border-r border-white/5 glass p-3 flex flex-col gap-1 overflow-y-auto flex-shrink-0">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Folders</span>
          <button onClick={handleCreateFolder} className="text-muted-foreground hover:text-foreground transition-colors">
            <FolderPlus className="h-4 w-4" />
          </button>
        </div>
        <button
          onClick={() => setCurrentFolder(null)}
          className={`flex items-center gap-2 p-2 rounded-lg text-sm transition-colors w-full text-left ${!currentFolderId ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}
        >
          <Grid3X3 className="h-4 w-4" /> All Media
        </button>
        {folders.map((folder) => (
          <button
            key={folder.id}
            onClick={() => setCurrentFolder(folder.id)}
            className={`flex items-center gap-2 p-2 rounded-lg text-sm transition-colors w-full text-left ${currentFolderId === folder.id ? 'bg-primary/20 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}
          >
            <Folder className="h-4 w-4" />
            <span className="truncate">{folder.name}</span>
            <span className="ml-auto text-xs opacity-60">{(folder as MediaFolder & { _count?: { media: number } })._count?.media || 0}</span>
          </button>
        ))}
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center gap-3 p-4 border-b border-white/5 flex-shrink-0">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search media..." className="pl-9 h-9" />
          </div>

          <div className="flex items-center gap-1 glass rounded-lg p-1">
            {(['ALL', 'IMAGE', 'VIDEO', 'GIF'] as FilterType[]).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${filterType === type ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 glass rounded-lg p-1">
            <button onClick={() => setViewMode('grid')} className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-primary/20 text-primary' : 'text-muted-foreground'}`}>
              <Grid3X3 className="h-4 w-4" />
            </button>
            <button onClick={() => setViewMode('list')} className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-primary/20 text-primary' : 'text-muted-foreground'}`}>
              <List className="h-4 w-4" />
            </button>
          </div>

          <Button size="sm" className="h-9 gap-2" onClick={() => invoke('media:upload', {})}>
            <Upload className="h-4 w-4" /> Upload
          </Button>
        </div>

        {/* Drop zone overlay */}
        <AnimatePresence>
          {isDragActive && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-primary/20 border-2 border-dashed border-primary rounded-2xl flex items-center justify-center"
            >
              <div className="text-center">
                <Upload className="h-12 w-12 text-primary mx-auto mb-2" />
                <p className="text-lg font-semibold text-primary">Drop files to upload</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Media grid/list */}
        <div className="flex-1 overflow-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
              <Image className="h-16 w-16 mb-4 opacity-20" />
              <p className="text-base font-medium">No media found</p>
              <p className="text-sm">Upload images or videos to get started</p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3">
              {filtered.map((media, i) => (
                <motion.div
                  key={media.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="group relative aspect-square rounded-xl overflow-hidden cursor-pointer glass hover:border-white/20 transition-all"
                  onClick={() => setPreview(media)}
                >
                  {media.type === 'VIDEO' ? (
                    <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                      {media.thumbnailUrl
                        ? <img src={media.thumbnailUrl} alt={media.originalName} className="w-full h-full object-cover" />
                        : <Video className="h-8 w-8 text-gray-500" />
                      }
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-black/50 flex items-center justify-center">
                          <Play className="h-5 w-5 text-white ml-0.5" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <img src={media.thumbnailUrl || media.url} alt={media.originalName} className="w-full h-full object-cover" />
                  )}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                    <div className="flex items-center justify-between w-full">
                      <p className="text-xs text-white truncate flex-1">{media.originalName}</p>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(media.id) }}
                        className="p-1 text-white hover:text-red-400 transition-colors ml-1"
                      >
                        <Trash className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="space-y-1">
              {filtered.map((media) => (
                <div key={media.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors group cursor-pointer" onClick={() => setPreview(media)}>
                  <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-gray-800">
                    {media.thumbnailUrl
                      ? <img src={media.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center"><Image className="h-5 w-5 text-gray-500" /></div>
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{media.originalName}</p>
                    <p className="text-xs text-muted-foreground">{formatFileSize(media.size)} · {media.type}</p>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); handleDelete(media.id) }} className="opacity-0 group-hover:opacity-100 p-1.5 text-muted-foreground hover:text-red-400 transition-all">
                    <Trash className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Preview Modal */}
      <AnimatePresence>
        {preview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-8"
            onClick={() => setPreview(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="glass rounded-2xl overflow-hidden max-w-2xl max-h-full flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-4 border-b border-white/10">
                <p className="text-sm font-medium">{preview.originalName}</p>
                <button onClick={() => setPreview(null)} className="text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="overflow-auto">
                {preview.type === 'VIDEO'
                  ? <video src={preview.url} controls className="max-w-full max-h-[60vh]" />
                  : <img src={preview.url} alt={preview.originalName} className="max-w-full max-h-[60vh] object-contain" />
                }
              </div>
              <div className="p-4 text-xs text-muted-foreground flex gap-4">
                <span>{formatFileSize(preview.size)}</span>
                {preview.width && <span>{preview.width}×{preview.height}</span>}
                <span>{preview.mimeType}</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
