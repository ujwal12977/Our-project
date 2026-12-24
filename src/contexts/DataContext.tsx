import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import {
  createEmptySnapshot,
  readLocalSnapshot,
  writeLocalSnapshot,
} from '../lib/localStore'
import { createSampleScrapbook } from '../lib/sampleData'
import {
  dbDeleteBucket,
  dbDeleteCategory,
  dbDeleteEvent,
  dbDeleteLetter,
  dbDeleteNote,
  dbDeleteResource,
  dbInsertCategory,
  dbUploadSmallFile,
  dbUpsertBucket,
  dbUpsertEvent,
  dbUpsertLetter,
  dbUpsertNote,
  dbUpsertResource,
  fetchAllSupabaseData,
} from '../lib/repository'
import type {
  AppDataSnapshot,
  BucketItem,
  CalendarEvent,
  Category,
  ColorTone,
  FavouriteItem,
  FavouriteItemType,
  LetterItem,
  NoteItem,
  QuickAddKind,
  ResourceItem,
  SectionKey,
} from '../types'
import { useAuth } from './AuthContext'
import { uid } from '../lib/utils'

interface DataContextValue extends AppDataSnapshot {
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
  // Quick Add modal control
  quickAddOpen: boolean
  quickAddKind: QuickAddKind
  openQuickAdd: (kind?: QuickAddKind) => void
  closeQuickAdd: () => void
  // Random memory modal control
  randomMemoryOpen: boolean
  setRandomMemoryOpen: (open: boolean) => void
  // CRUD
  saveResource: (
    payload: Omit<ResourceItem, 'id' | 'created_at' | 'updated_at' | 'created_by'>,
    existingId?: string,
  ) => Promise<ResourceItem>
  deleteResource: (id: string) => Promise<void>
  saveNote: (
    payload: Omit<NoteItem, 'id' | 'created_at' | 'updated_at' | 'created_by'>,
    existingId?: string,
  ) => Promise<NoteItem>
  deleteNote: (id: string) => Promise<void>
  saveLetter: (
    payload: Omit<LetterItem, 'id' | 'created_at' | 'updated_at' | 'created_by'>,
    existingId?: string,
  ) => Promise<LetterItem>
  deleteLetter: (id: string) => Promise<void>
  saveBucketItem: (
    payload: Omit<BucketItem, 'id' | 'created_at' | 'updated_at' | 'created_by'>,
    existingId?: string,
  ) => Promise<BucketItem>
  toggleBucketComplete: (item: BucketItem) => Promise<void>
  deleteBucketItem: (id: string) => Promise<void>
  saveEvent: (
    payload: Omit<CalendarEvent, 'id' | 'created_at' | 'updated_at' | 'created_by'>,
    existingId?: string,
  ) => Promise<CalendarEvent>
  deleteEvent: (id: string) => Promise<void>
  addCategory: (section: SectionKey, name: string, icon: string, color: ColorTone) => Promise<Category>
  deleteCategory: (id: string) => Promise<void>
  isFavourite: (itemType: FavouriteItemType, itemId: string) => boolean
  toggleFavourite: (itemType: FavouriteItemType, itemId: string) => Promise<void>
  uploadSmallFile: (
    file: File,
    folder: 'bucket' | 'resources',
  ) => Promise<{ path: string; url: string; name: string; size: number }>
  getAuthorName: (authorId: string) => string
  getAuthorEmoji: (authorId: string) => string
  getCategory: (categoryId: string | null) => Category | undefined
  exportBackupJson: () => void
  loadSampleInPreview: () => void
  clearAllInPreview: () => void
}

const DataContext = createContext<DataContextValue | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, userId, profiles, isLocalPreview } = useAuth()
  const [data, setData] = useState<AppDataSnapshot>(createEmptySnapshot)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [quickAddKind, setQuickAddKind] = useState<QuickAddKind>('note')
  const [randomMemoryOpen, setRandomMemoryOpen] = useState(false)

  const refresh = useCallback(async () => {
    if (!isAuthenticated || !userId) return
    setIsLoading(true)
    setError(null)
    try {
      if (isSupabaseConfigured && supabase) {
        const snap = await fetchAllSupabaseData()
        setData(snap)
      } else {
        const snap = readLocalSnapshot()
        setData(snap)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your scrapbook data.')
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated, userId])

  useEffect(() => {
    if (!isAuthenticated) return
    void refresh()
  }, [isAuthenticated, userId, refresh])

  // Real-time cross-device sync via Supabase Realtime
  useEffect(() => {
    if (!isAuthenticated || !isSupabaseConfigured || !supabase) return
    const client = supabase
    const channel = client
      .channel('olw-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'resources' }, () => void refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notes' }, () => void refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'letters' }, () => void refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bucket_items' }, () => void refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'calendar_events' }, () => void refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'favourites' }, () => void refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, () => void refresh())
      .subscribe()

    return () => {
      void client.removeChannel(channel)
    }
  }, [isAuthenticated, refresh])

  const activeData = useMemo(
    () => (isAuthenticated ? data : createEmptySnapshot()),
    [isAuthenticated, data],
  )

  // Defense-in-depth: strictly filter private letters client-side as well
  const visibleLetters = useMemo(
    () =>
      activeData.letters.filter(
        (l) => l.visibility === 'shared' || l.created_by === userId,
      ),
    [activeData.letters, userId],
  )

  const visibleLetterIds = useMemo(
    () => new Set(visibleLetters.map((l) => l.id)),
    [visibleLetters],
  )

  const visibleFavourites = useMemo(
    () =>
      activeData.favourites.filter(
        (f) => f.item_type !== 'letter' || visibleLetterIds.has(f.item_id),
      ),
    [activeData.favourites, visibleLetterIds],
  )

  const persistLocal = useCallback((updater: (prev: AppDataSnapshot) => AppDataSnapshot) => {
    setData((prev) => {
      const next = updater(prev)
      writeLocalSnapshot(next)
      return next
    })
  }, [])

  const openQuickAdd = useCallback((kind: QuickAddKind = 'note') => {
    setQuickAddKind(kind)
    setQuickAddOpen(true)
  }, [])

  const closeQuickAdd = useCallback(() => setQuickAddOpen(false), [])

  // --- Resources ---
  const saveResource = useCallback(
    async (
      payload: Omit<ResourceItem, 'id' | 'created_at' | 'updated_at' | 'created_by'>,
      existingId?: string,
    ): Promise<ResourceItem> => {
      if (!userId) throw new Error('Please sign in first.')
      const existing = existingId ? data.resources.find((r) => r.id === existingId) : undefined
      const created_by = existing?.created_by || userId
      if (isSupabaseConfigured && supabase) {
        const saved = await dbUpsertResource({ ...payload, created_by }, existingId)
        setData((prev) => ({
          ...prev,
          resources: existingId
            ? prev.resources.map((r) => (r.id === existingId ? saved : r))
            : [saved, ...prev.resources],
        }))
        return saved
      }
      const now = new Date().toISOString()
      const saved: ResourceItem = {
        ...payload,
        id: existingId || uid('res'),
        created_by,
        created_at: existing?.created_at || now,
        updated_at: now,
      }
      persistLocal((prev) => ({
        ...prev,
        resources: existingId
          ? prev.resources.map((r) => (r.id === existingId ? saved : r))
          : [saved, ...prev.resources],
      }))
      return saved
    },
    [userId, data.resources, persistLocal],
  )

  const deleteResource = useCallback(
    async (id: string) => {
      if (isSupabaseConfigured && supabase) {
        await dbDeleteResource(id)
        setData((prev) => ({
          ...prev,
          resources: prev.resources.filter((r) => r.id !== id),
          favourites: prev.favourites.filter((f) => !(f.item_type === 'resource' && f.item_id === id)),
        }))
        return
      }
      persistLocal((prev) => ({
        ...prev,
        resources: prev.resources.filter((r) => r.id !== id),
        favourites: prev.favourites.filter((f) => !(f.item_type === 'resource' && f.item_id === id)),
      }))
    },
    [persistLocal],
  )

  // --- Notes & Random Stuff ---
  const saveNote = useCallback(
    async (
      payload: Omit<NoteItem, 'id' | 'created_at' | 'updated_at' | 'created_by'>,
      existingId?: string,
    ): Promise<NoteItem> => {
      if (!userId) throw new Error('Please sign in first.')
      const existing = existingId ? data.notes.find((n) => n.id === existingId) : undefined
      const created_by = existing?.created_by || userId
      if (isSupabaseConfigured && supabase) {
        const saved = await dbUpsertNote({ ...payload, created_by }, existingId)
        setData((prev) => ({
          ...prev,
          notes: existingId
            ? prev.notes.map((n) => (n.id === existingId ? saved : n))
            : [saved, ...prev.notes],
        }))
        return saved
      }
      const now = new Date().toISOString()
      const saved: NoteItem = {
        ...payload,
        id: existingId || uid('note'),
        created_by,
        created_at: existing?.created_at || now,
        updated_at: now,
      }
      persistLocal((prev) => ({
        ...prev,
        notes: existingId
          ? prev.notes.map((n) => (n.id === existingId ? saved : n))
          : [saved, ...prev.notes],
      }))
      return saved
    },
    [userId, data.notes, persistLocal],
  )

  const deleteNote = useCallback(
    async (id: string) => {
      if (isSupabaseConfigured && supabase) {
        await dbDeleteNote(id)
        setData((prev) => ({
          ...prev,
          notes: prev.notes.filter((n) => n.id !== id),
          favourites: prev.favourites.filter((f) => !(f.item_type === 'note' && f.item_id === id)),
        }))
        return
      }
      persistLocal((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== id),
        favourites: prev.favourites.filter((f) => !(f.item_type === 'note' && f.item_id === id)),
      }))
    },
    [persistLocal],
  )

  // --- Letters (strictly author-owned edits/deletes) ---
  const saveLetter = useCallback(
    async (
      payload: Omit<LetterItem, 'id' | 'created_at' | 'updated_at' | 'created_by'>,
      existingId?: string,
    ): Promise<LetterItem> => {
      if (!userId) throw new Error('Please sign in first.')
      const existing = existingId ? data.letters.find((l) => l.id === existingId) : undefined
      if (existing && existing.created_by !== userId) {
        throw new Error('Only the author can edit this letter.')
      }
      const created_by = userId
      if (isSupabaseConfigured && supabase) {
        const saved = await dbUpsertLetter({ ...payload, created_by }, existingId)
        setData((prev) => ({
          ...prev,
          letters: existingId
            ? prev.letters.map((l) => (l.id === existingId ? saved : l))
            : [saved, ...prev.letters],
        }))
        return saved
      }
      const now = new Date().toISOString()
      const saved: LetterItem = {
        ...payload,
        id: existingId || uid('letter'),
        created_by,
        created_at: existing?.created_at || now,
        updated_at: now,
      }
      persistLocal((prev) => ({
        ...prev,
        letters: existingId
          ? prev.letters.map((l) => (l.id === existingId ? saved : l))
          : [saved, ...prev.letters],
      }))
      return saved
    },
    [userId, data.letters, persistLocal],
  )

  const deleteLetter = useCallback(
    async (id: string) => {
      const existing = data.letters.find((l) => l.id === id)
      if (existing && existing.created_by !== userId) {
        throw new Error('Only the author can delete this letter.')
      }
      if (isSupabaseConfigured && supabase) {
        await dbDeleteLetter(id)
        setData((prev) => ({
          ...prev,
          letters: prev.letters.filter((l) => l.id !== id),
          favourites: prev.favourites.filter((f) => !(f.item_type === 'letter' && f.item_id === id)),
        }))
        return
      }
      persistLocal((prev) => ({
        ...prev,
        letters: prev.letters.filter((l) => l.id !== id),
        favourites: prev.favourites.filter((f) => !(f.item_type === 'letter' && f.item_id === id)),
      }))
    },
    [data.letters, userId, persistLocal],
  )

  // --- Bucket List ---
  const saveBucketItem = useCallback(
    async (
      payload: Omit<BucketItem, 'id' | 'created_at' | 'updated_at' | 'created_by'>,
      existingId?: string,
    ): Promise<BucketItem> => {
      if (!userId) throw new Error('Please sign in first.')
      const existing = existingId ? data.bucketItems.find((b) => b.id === existingId) : undefined
      const created_by = existing?.created_by || userId
      if (isSupabaseConfigured && supabase) {
        const saved = await dbUpsertBucket({ ...payload, created_by }, existingId)
        setData((prev) => ({
          ...prev,
          bucketItems: existingId
            ? prev.bucketItems.map((b) => (b.id === existingId ? saved : b))
            : [saved, ...prev.bucketItems],
        }))
        return saved
      }
      const now = new Date().toISOString()
      const saved: BucketItem = {
        ...payload,
        id: existingId || uid('bucket'),
        created_by,
        created_at: existing?.created_at || now,
        updated_at: now,
      }
      persistLocal((prev) => ({
        ...prev,
        bucketItems: existingId
          ? prev.bucketItems.map((b) => (b.id === existingId ? saved : b))
          : [saved, ...prev.bucketItems],
      }))
      return saved
    },
    [userId, data.bucketItems, persistLocal],
  )

  const toggleBucketComplete = useCallback(
    async (item: BucketItem) => {
      if (!userId) return
      const nextCompleted = !item.is_completed
      await saveBucketItem(
        {
          title: item.title,
          description: item.description,
          category_id: item.category_id,
          target_date: item.target_date,
          priority: item.priority,
          image_url: item.image_url,
          image_path: item.image_path,
          is_completed: nextCompleted,
          completed_at: nextCompleted ? new Date().toISOString() : null,
          completed_by: nextCompleted ? userId : null,
        },
        item.id,
      )
    },
    [userId, saveBucketItem],
  )

  const deleteBucketItem = useCallback(
    async (id: string) => {
      if (isSupabaseConfigured && supabase) {
        await dbDeleteBucket(id)
        setData((prev) => ({
          ...prev,
          bucketItems: prev.bucketItems.filter((b) => b.id !== id),
          favourites: prev.favourites.filter((f) => !(f.item_type === 'bucket_item' && f.item_id === id)),
        }))
        return
      }
      persistLocal((prev) => ({
        ...prev,
        bucketItems: prev.bucketItems.filter((b) => b.id !== id),
        favourites: prev.favourites.filter((f) => !(f.item_type === 'bucket_item' && f.item_id === id)),
      }))
    },
    [persistLocal],
  )

  // --- Calendar Events ---
  const saveEvent = useCallback(
    async (
      payload: Omit<CalendarEvent, 'id' | 'created_at' | 'updated_at' | 'created_by'>,
      existingId?: string,
    ): Promise<CalendarEvent> => {
      if (!userId) throw new Error('Please sign in first.')
      const existing = existingId ? data.calendarEvents.find((e) => e.id === existingId) : undefined
      const created_by = existing?.created_by || userId
      if (isSupabaseConfigured && supabase) {
        const saved = await dbUpsertEvent({ ...payload, created_by }, existingId)
        setData((prev) => ({
          ...prev,
          calendarEvents: existingId
            ? prev.calendarEvents.map((e) => (e.id === existingId ? saved : e))
            : [...prev.calendarEvents, saved].sort((a, b) => a.event_date.localeCompare(b.event_date)),
        }))
        return saved
      }
      const now = new Date().toISOString()
      const saved: CalendarEvent = {
        ...payload,
        id: existingId || uid('evt'),
        created_by,
        created_at: existing?.created_at || now,
        updated_at: now,
      }
      persistLocal((prev) => ({
        ...prev,
        calendarEvents: existingId
          ? prev.calendarEvents.map((e) => (e.id === existingId ? saved : e))
          : [...prev.calendarEvents, saved].sort((a, b) => a.event_date.localeCompare(b.event_date)),
      }))
      return saved
    },
    [userId, data.calendarEvents, persistLocal],
  )

  const deleteEvent = useCallback(
    async (id: string) => {
      if (isSupabaseConfigured && supabase) {
        await dbDeleteEvent(id)
        setData((prev) => ({
          ...prev,
          calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
          favourites: prev.favourites.filter((f) => !(f.item_type === 'calendar_event' && f.item_id === id)),
        }))
        return
      }
      persistLocal((prev) => ({
        ...prev,
        calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
        favourites: prev.favourites.filter((f) => !(f.item_type === 'calendar_event' && f.item_id === id)),
      }))
    },
    [persistLocal],
  )

  // --- Categories ---
  const addCategory = useCallback(
    async (section: SectionKey, name: string, icon: string, color: ColorTone): Promise<Category> => {
      const cleanName = name.trim()
      if (!cleanName) throw new Error('Category name is required.')
      const exists = data.categories.find(
        (c) => c.section === section && c.name.toLowerCase() === cleanName.toLowerCase(),
      )
      if (exists) return exists

      const nextOrder =
        data.categories.filter((c) => c.section === section).length + 1
      if (isSupabaseConfigured && supabase) {
        const created = await dbInsertCategory({
          section,
          name: cleanName,
          icon: icon || '📌',
          color,
          is_default: false,
          sort_order: nextOrder,
          created_by: userId,
        })
        setData((prev) => ({ ...prev, categories: [...prev.categories, created] }))
        return created
      }
      const created: Category = {
        id: uid('cat'),
        section,
        name: cleanName,
        icon: icon || '📌',
        color,
        is_default: false,
        sort_order: nextOrder,
        created_by: userId,
        created_at: new Date().toISOString(),
      }
      persistLocal((prev) => ({ ...prev, categories: [...prev.categories, created] }))
      return created
    },
    [data.categories, userId, persistLocal],
  )

  const deleteCategory = useCallback(
    async (id: string) => {
      if (isSupabaseConfigured && supabase) {
        await dbDeleteCategory(id)
        setData((prev) => ({ ...prev, categories: prev.categories.filter((c) => c.id !== id) }))
        return
      }
      persistLocal((prev) => ({ ...prev, categories: prev.categories.filter((c) => c.id !== id) }))
    },
    [persistLocal],
  )

  // --- Favourites ---
  const isFavourite = useCallback(
    (itemType: FavouriteItemType, itemId: string) =>
      visibleFavourites.some((f) => f.item_type === itemType && f.item_id === itemId),
    [visibleFavourites],
  )

  const toggleFavourite = useCallback(
    async (itemType: FavouriteItemType, itemId: string) => {
      if (!userId) return
      const existing = data.favourites.find((f) => f.item_type === itemType && f.item_id === itemId)
      if (isSupabaseConfigured && supabase) {
        if (existing) {
          const { error: delErr } = await supabase.from('favourites').delete().eq('id', existing.id)
          if (delErr) throw new Error(delErr.message)
          setData((prev) => ({ ...prev, favourites: prev.favourites.filter((f) => f.id !== existing.id) }))
        } else {
          const { data: inserted, error: insErr } = await supabase
            .from('favourites')
            .insert({ user_id: userId, item_type: itemType, item_id: itemId })
            .select('*')
            .single()
          if (insErr) throw new Error(insErr.message)
          if (inserted) {
            setData((prev) => ({ ...prev, favourites: [inserted as FavouriteItem, ...prev.favourites] }))
          }
        }
        return
      }
      if (existing) {
        persistLocal((prev) => ({
          ...prev,
          favourites: prev.favourites.filter((f) => f.id !== existing.id),
        }))
      } else {
        const added: FavouriteItem = {
          id: uid('fav'),
          user_id: userId,
          item_type: itemType,
          item_id: itemId,
          created_at: new Date().toISOString(),
        }
        persistLocal((prev) => ({ ...prev, favourites: [added, ...prev.favourites] }))
      }
    },
    [userId, data.favourites, persistLocal],
  )

  // --- Small File Upload (images/small PDFs only) ---
  const uploadSmallFile = useCallback(
    async (file: File, folder: 'bucket' | 'resources') => {
      if (isSupabaseConfigured && supabase) {
        const res = await dbUploadSmallFile(file, folder)
        return { path: res.path, url: res.signedUrl, name: res.name, size: res.size }
      }
      // In local preview mode, keep tiny images (< 600KB) as data URLs so Polaroids work
      if (file.size > 600 * 1024) {
        throw new Error('In local preview mode, please keep image uploads under 600 KB or paste an image URL.')
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(new Error('Could not read file.'))
        reader.readAsDataURL(file)
      })
      return { path: '', url: dataUrl, name: file.name, size: file.size }
    },
    [],
  )

  const getAuthorName = useCallback(
    (authorId: string) => {
      const p = profiles.find((x) => x.id === authorId) || data.profiles.find((x) => x.id === authorId)
      return p?.display_name || 'Someone Special'
    },
    [profiles, data.profiles],
  )

  const getAuthorEmoji = useCallback(
    (authorId: string) => {
      const p = profiles.find((x) => x.id === authorId) || data.profiles.find((x) => x.id === authorId)
      return p?.avatar_emoji || '🌸'
    },
    [profiles, data.profiles],
  )

  const getCategory = useCallback(
    (categoryId: string | null) =>
      categoryId ? data.categories.find((c) => c.id === categoryId) : undefined,
    [data.categories],
  )

  const exportBackupJson = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'Our Little World',
      categories: data.categories,
      resources: data.resources,
      notes: data.notes,
      letters: visibleLetters,
      bucketItems: data.bucketItems,
      calendarEvents: data.calendarEvents,
      favourites: visibleFavourites,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `our-little-world-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }, [data, visibleLetters, visibleFavourites])

  const loadSampleInPreview = useCallback(() => {
    if (!isLocalPreview) return
    const current = readLocalSnapshot()
    const p1 = current.profiles.find((p) => p.slot === 1)?.id || 'local-partner-1'
    const p2 = current.profiles.find((p) => p.slot === 2)?.id || 'local-partner-2'
    const sample = createSampleScrapbook(current.categories, p1, p2)
    sample.profiles = current.profiles
    writeLocalSnapshot(sample)
    setData(sample)
  }, [isLocalPreview])

  const clearAllInPreview = useCallback(() => {
    if (!isLocalPreview) return
    const current = readLocalSnapshot()
    const empty = createEmptySnapshot()
    empty.profiles = current.profiles
    writeLocalSnapshot(empty)
    setData(empty)
  }, [isLocalPreview])

  const value = useMemo<DataContextValue>(
    () => ({
      ...activeData,
      letters: visibleLetters,
      favourites: visibleFavourites,
      isLoading,
      error,
      refresh,
      quickAddOpen,
      quickAddKind,
      openQuickAdd,
      closeQuickAdd,
      randomMemoryOpen,
      setRandomMemoryOpen,
      saveResource,
      deleteResource,
      saveNote,
      deleteNote,
      saveLetter,
      deleteLetter,
      saveBucketItem,
      toggleBucketComplete,
      deleteBucketItem,
      saveEvent,
      deleteEvent,
      addCategory,
      deleteCategory,
      isFavourite,
      toggleFavourite,
      uploadSmallFile,
      getAuthorName,
      getAuthorEmoji,
      getCategory,
      exportBackupJson,
      loadSampleInPreview,
      clearAllInPreview,
    }),
    [
      activeData,
      visibleLetters,
      visibleFavourites,
      isLoading,
      error,
      refresh,
      quickAddOpen,
      quickAddKind,
      openQuickAdd,
      closeQuickAdd,
      randomMemoryOpen,
      saveResource,
      deleteResource,
      saveNote,
      deleteNote,
      saveLetter,
      deleteLetter,
      saveBucketItem,
      toggleBucketComplete,
      deleteBucketItem,
      saveEvent,
      deleteEvent,
      addCategory,
      deleteCategory,
      isFavourite,
      toggleFavourite,
      uploadSmallFile,
      getAuthorName,
      getAuthorEmoji,
      getCategory,
      exportBackupJson,
      loadSampleInPreview,
      clearAllInPreview,
    ],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used within DataProvider')
  return ctx
}
