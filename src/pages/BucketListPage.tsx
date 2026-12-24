import { useEffect, useMemo, useState } from 'react'
import { Calendar, Check, ImagePlus, ListChecks, Pencil, Plus, Search, Sparkles, Trash2, X } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import type { BucketItem, BucketPriority } from '../types'
import { PRIORITY_META } from '../lib/defaults'
import { dbGetSignedUrl } from '../lib/repository'
import {
  parseDescriptionWithChecklist,
  serializeDescriptionWithChecklist,
  type ChecklistEntry,
} from '../lib/checklist'
import { cn, formatNiceDate, isValidHttpUrl, normalizeUrl, uid } from '../lib/utils'
import {
  Badge,
  CategoryPillBar,
  ConfirmDialog,
  EmptyState,
  FavouriteButton,
  Modal,
  PrimaryButton,
  SectionCategorySelect,
  SectionHeader,
  SoftButton,
} from '../components/ui'
import { AuthorPill } from '../components/AuthorPill'

function SignedBucketImage({
  item,
  className,
}: {
  item: BucketItem
  className?: string
}) {
  const [src, setSrc] = useState(item.image_url || '')

  useEffect(() => {
    let active = true
    if (item.image_path) {
      void dbGetSignedUrl(item.image_path).then((url) => {
        if (active && url) setSrc(url)
      })
    }
    return () => {
      active = false
    }
  }, [item.image_path])

  if (!src) return null
  return <img src={src} alt={item.title} className={className} />
}

export function BucketListPage() {
  const { userId } = useAuth()
  const {
    bucketItems,
    categories,
    profiles,
    saveBucketItem,
    toggleBucketComplete,
    deleteBucketItem,
    addCategory,
    deleteCategory,
    isFavourite,
    toggleFavourite,
    uploadSmallFile,
  } = useData()
  const { notify } = useToast()

  const bucketCategories = useMemo(
    () => categories.filter((c) => c.section === 'bucket'),
    [categories],
  )

  const [activeCategory, setActiveCategory] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'done'>('all')
  const [authorFilter, setAuthorFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<BucketItem | null>(null)
  const [toDelete, setToDelete] = useState<BucketItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [checklistItems, setChecklistItems] = useState<ChecklistEntry[]>([])
  const [newCheckText, setNewCheckText] = useState('')
  const [inlineDrafts, setInlineDrafts] = useState<Record<string, string>>({})
  const [categoryId, setCategoryId] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [priority, setPriority] = useState<BucketPriority>('medium')
  const [imageUrl, setImageUrl] = useState('')
  const [imagePath, setImagePath] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function openNew() {
    setEditing(null)
    setTitle('')
    setDescription('')
    setChecklistItems([])
    setNewCheckText('')
    setCategoryId(bucketCategories[0]?.id || '')
    setTargetDate('')
    setPriority('medium')
    setImageUrl('')
    setImagePath(null)
    setError('')
    setModalOpen(true)
  }

  function openEdit(item: BucketItem) {
    const parsed = parseDescriptionWithChecklist(item.description)
    setEditing(item)
    setTitle(item.title)
    setDescription(parsed.note)
    setChecklistItems(parsed.items)
    setNewCheckText('')
    setCategoryId(item.category_id || '')
    setTargetDate(item.target_date || '')
    setPriority(item.priority)
    setImageUrl(item.image_url || '')
    setImagePath(item.image_path)
    setError('')
    setModalOpen(true)
  }

  function addChecklistDraft() {
    const raw = newCheckText.trim()
    if (!raw) return
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*[-*]\s*(?:\[[ xX]\]\s*)?/, '').trim())
      .filter(Boolean)
    if (!lines.length) return
    setChecklistItems((prev) => [
      ...prev,
      ...lines.map((text) => ({ id: uid('chk'), text, done: false })),
    ])
    setNewCheckText('')
  }

  async function saveUpdatedChecklist(
    item: BucketItem,
    note: string,
    nextItems: ChecklistEntry[],
    toastMsg?: string,
  ) {
    try {
      const nextDesc = serializeDescriptionWithChecklist(note, nextItems)
      const allDone = nextItems.length > 0 && nextItems.every((x) => x.done)
      const shouldComplete = nextItems.length > 0 ? allDone : item.is_completed
      await saveBucketItem(
        {
          title: item.title,
          description: nextDesc,
          category_id: item.category_id,
          target_date: item.target_date,
          priority: item.priority,
          image_url: item.image_url,
          image_path: item.image_path,
          is_completed: shouldComplete,
          completed_at: shouldComplete ? item.completed_at || new Date().toISOString() : null,
          completed_by: shouldComplete ? item.completed_by || userId : null,
        },
        item.id,
      )
      if (toastMsg) notify(toastMsg)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update checklist', 'error')
    }
  }

  async function handleAddInlineItem(item: BucketItem) {
    const text = (inlineDrafts[item.id] || '').trim()
    if (!text) return
    const parsed = parseDescriptionWithChecklist(item.description)
    const nextItems = [...parsed.items, { id: uid('chk'), text, done: false }]
    setInlineDrafts((prev) => ({ ...prev, [item.id]: '' }))
    await saveUpdatedChecklist(item, parsed.note, nextItems, 'Added to checklist ✓')
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const res = await uploadSmallFile(file, 'bucket')
      setImageUrl(res.url)
      setImagePath(res.path || null)
      notify('Photo added to your dream card! 📸')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      setError('Add a bucket-list dream title ✨')
      return
    }
    if (imageUrl && !imageUrl.startsWith('data:') && !isValidHttpUrl(imageUrl)) {
      setError('Please enter a valid image URL.')
      return
    }
    setBusy(true)
    setError('')
    try {
      // Include any pending checklist text typed without pressing Enter
      const pendingLines = newCheckText
        .trim()
        .split(/\r?\n/)
        .map((l) => l.replace(/^\s*[-*]\s*(?:\[[ xX]\]\s*)?/, '').trim())
        .filter(Boolean)
      const finalItems = pendingLines.length
        ? [...checklistItems, ...pendingLines.map((text) => ({ id: uid('chk'), text, done: false }))]
        : checklistItems
      const serialized = serializeDescriptionWithChecklist(description, finalItems)
      const allDone = finalItems.length > 0 && finalItems.every((x) => x.done)
      const nextCompleted =
        finalItems.length > 0 ? allDone : editing?.is_completed || false

      await saveBucketItem(
        {
          title: title.trim(),
          description: serialized,
          category_id: categoryId || null,
          target_date: targetDate || null,
          priority,
          image_url: imageUrl.trim()
            ? imageUrl.startsWith('data:')
              ? imageUrl
              : normalizeUrl(imageUrl)
            : null,
          image_path: imagePath,
          is_completed: nextCompleted,
          completed_at: nextCompleted ? editing?.completed_at || new Date().toISOString() : null,
          completed_by: nextCompleted ? editing?.completed_by || userId : null,
        },
        editing?.id,
      )
      notify(editing ? 'Updated dream ♡' : 'Added to Our Bucket List ✨')
      setModalOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.')
    } finally {
      setBusy(false)
    }
  }

  async function handleToggle(item: BucketItem) {
    try {
      await toggleBucketComplete(item)
      notify(item.is_completed ? 'Moved back to our list' : 'Yay! Memory checked off together 🎉')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update item', 'error')
    }
  }

  async function handleDelete() {
    if (!toDelete) return
    setDeleting(true)
    try {
      await deleteBucketItem(toDelete.id)
      notify('Removed bucket list item')
      setToDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  const counts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const b of bucketItems) {
      if (b.category_id) map[b.category_id] = (map[b.category_id] || 0) + 1
    }
    return map
  }, [bucketItems])

  const totalCount = bucketItems.length
  const completedCount = bucketItems.filter((b) => b.is_completed).length
  const pct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0
  const checklistStats = useMemo(() => {
    let total = 0
    let done = 0
    for (const b of bucketItems) {
      const { items } = parseDescriptionWithChecklist(b.description)
      total += items.length
      done += items.filter((i) => i.done).length
    }
    return { total, done }
  }, [bucketItems])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return bucketItems
      .filter((b) => {
        if (activeCategory !== 'all' && b.category_id !== activeCategory) return false
        if (statusFilter === 'todo' && b.is_completed) return false
        if (statusFilter === 'done' && !b.is_completed) return false
        if (authorFilter !== 'all' && b.created_by !== authorFilter) return false
        if (!q) return true
        return b.title.toLowerCase().includes(q) || b.description.toLowerCase().includes(q)
      })
      .sort((a, b) => {
        if (a.is_completed !== b.is_completed) return a.is_completed ? 1 : -1
        return b.created_at.localeCompare(a.created_at)
      })
  }, [bucketItems, activeCategory, statusFilter, authorFilter, search])

  return (
    <div>
      <SectionHeader
        emoji="✨"
        title="Our Bucket List"
        subtitle="Places to visit, food to try, adventures, challenges, and dreams we want to tick off together."
        accentTone="sage"
        action={
          <PrimaryButton onClick={openNew}>
            <Plus className="h-4 w-4" />
            Add dream
          </PrimaryButton>
        }
      />

      {/* Progress Tracker Card */}
      <div className="scrap-card relative mb-6 overflow-hidden bg-gradient-to-r from-[#f2f6ef] via-[#fffcf7] to-[#fdf2f1] p-5 sm:p-6">
        <span
          className="washi-tape washi-sage pointer-events-none absolute -top-2 left-8 w-20 -rotate-2"
          aria-hidden="true"
        />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6b7f62]">
              Our Adventure Progress
            </p>
            <h2 className="mt-1 font-hand text-3xl font-bold text-[#4a3f3a]">
              {completedCount} of {totalCount} dreams checked off{' '}
              {pct === 100 && totalCount > 0 ? '🎉' : '♡'}
            </h2>
            {checklistStats.total > 0 && (
              <p className="mt-0.5 text-xs font-semibold text-[#6b7f62]">
                ✓ {checklistStats.done} of {checklistStats.total} checklist items done
              </p>
            )}
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c8d4c1] bg-white/80 px-3.5 py-1 text-sm font-bold text-[#4c6044]">
            <Sparkles className="h-4 w-4 text-[#d8a74c]" />
            {pct}%
          </span>
        </div>
        <div className="mt-4 h-3.5 w-full overflow-hidden rounded-full border border-[#e6d9c7] bg-white/80">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#9eb095] via-[#d99b9b] to-[#e3bc6e] transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Search & Status filter */}
      <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9b897f]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bucket list dreams..."
            className="scrap-input pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'todo', label: 'To Do' },
              { id: 'done', label: 'Completed' },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStatusFilter(s.id)}
              className={cn(
                'rounded-full border px-3.5 py-2 text-xs font-bold transition',
                statusFilter === s.id
                  ? 'border-[#819977] bg-[#9eb095] text-white'
                  : 'border-[#e6d9c7] bg-[#fffcf7] text-[#6d5e57] hover:bg-[#e4eae0]',
              )}
            >
              {s.label}
            </button>
          ))}
          {profiles.length > 0 && (
            <select
              value={authorFilter}
              onChange={(e) => setAuthorFilter(e.target.value)}
              aria-label="Filter by who added it"
              className="scrap-input w-auto py-1.5 text-xs font-semibold"
            >
              <option value="all">Added by: Everyone</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.avatar_emoji} {p.display_name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <CategoryPillBar
        categories={bucketCategories}
        activeId={activeCategory}
        onSelect={setActiveCategory}
        counts={counts}
        onAddCategory={async (name, icon, color) => {
          await addCategory('bucket', name, icon, color)
          notify(`Created "${name}"`)
        }}
        onDeleteCategory={async (id) => {
          await deleteCategory(id)
          if (activeCategory === id) setActiveCategory('all')
        }}
      />

      {filtered.length === 0 ? (
        <EmptyState
          emoji="🗺️"
          title={search || activeCategory !== 'all' || statusFilter !== 'all' ? 'Nothing matches' : 'Start dreaming together'}
          description="Add a café to visit, a dish to cook, a trip to plan, or a silly challenge to try!"
          action={
            <PrimaryButton onClick={openNew}>
              <Plus className="h-4 w-4" /> Add first dream
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const cat = categories.find((c) => c.id === item.category_id)
            const pr = PRIORITY_META[item.priority]
            const parsed = parseDescriptionWithChecklist(item.description)
            const subDone = parsed.items.filter((x) => x.done).length
            return (
              <article
                key={item.id}
                className={cn(
                  'polaroid group relative flex flex-col transition duration-200 hover:-translate-y-1',
                  item.is_completed && 'opacity-85',
                )}
              >
                <span
                  className="washi-tape washi-honey pointer-events-none absolute -top-2.5 left-1/2 h-4 w-16 -translate-x-1/2 rotate-1 opacity-80"
                  aria-hidden="true"
                />
                {item.image_url || item.image_path ? (
                  <div className="mb-3 overflow-hidden rounded border border-[#efe4d3] bg-[#f5ede2]">
                    <SignedBucketImage
                      item={item}
                      className={cn(
                        'h-40 w-full object-cover transition duration-300 group-hover:scale-105',
                        item.is_completed && 'grayscale-[25%]',
                      )}
                    />
                  </div>
                ) : null}

                <div className="flex flex-1 flex-col px-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggle(item)}
                      aria-label={item.is_completed ? 'Mark incomplete' : 'Mark complete'}
                      className={cn(
                        'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition active:scale-90',
                        item.is_completed
                          ? 'border-[#7a9670] bg-[#9eb095] text-white'
                          : 'border-[#d9c4ad] bg-[#fffdf9] hover:border-[#9eb095]',
                      )}
                    >
                      {item.is_completed && <Check className="h-4 w-4 stroke-[3]" />}
                    </button>
                    <h3
                      className={cn(
                        'flex-1 font-serif-warm text-[16.5px] font-semibold leading-snug text-[#4a3f3a]',
                        item.is_completed && 'line-through decoration-[#9eb095] decoration-2 opacity-70',
                      )}
                    >
                      {item.title}
                    </h3>
                    <FavouriteButton
                      active={isFavourite('bucket_item', item.id)}
                      onClick={() => void toggleFavourite('bucket_item', item.id)}
                    />
                  </div>

                  {parsed.note && (
                    <p className="mt-2 whitespace-pre-line pl-8 text-xs leading-relaxed text-[#6b5c54]">
                      {parsed.note}
                    </p>
                  )}

                  {/* Interactive multi-item checklist */}
                  <div className="mt-2.5 pl-8">
                    {parsed.items.length > 0 && (
                      <div className="space-y-1.5 rounded-xl border border-[#efe4d3] bg-[#faf5ec] p-2.5">
                        <div className="mb-1 flex items-center justify-between text-[10.5px] font-bold text-[#7c6a5f]">
                          <span className="inline-flex items-center gap-1">
                            <ListChecks className="h-3.5 w-3.5 text-[#819977]" /> Checklist
                          </span>
                          <span>
                            {subDone}/{parsed.items.length} done
                          </span>
                        </div>
                        {parsed.items.map((chk, idx) => (
                          <button
                            key={chk.id}
                            type="button"
                            onClick={() => {
                              const next = parsed.items.map((x, i) =>
                                i === idx ? { ...x, done: !x.done } : x,
                              )
                              const allNowDone = next.every((x) => x.done)
                              void saveUpdatedChecklist(
                                item,
                                parsed.note,
                                next,
                                allNowDone && !chk.done ? 'Checklist complete! 🎉' : undefined,
                              )
                            }}
                            className="flex w-full items-start gap-2 rounded-lg px-1 py-0.5 text-left text-xs transition hover:bg-white/75"
                          >
                            <span
                              className={cn(
                                'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition',
                                chk.done
                                  ? 'border-[#7a9670] bg-[#9eb095] text-white'
                                  : 'border-[#cfb9a1] bg-white',
                              )}
                            >
                              {chk.done && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <span
                              className={cn(
                                'flex-1 leading-snug text-[#4f423c]',
                                chk.done && 'line-through opacity-60',
                              )}
                            >
                              {chk.text}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Quick inline add checklist item */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        void handleAddInlineItem(item)
                      }}
                      className="mt-2 flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={inlineDrafts[item.id] || ''}
                        onChange={(e) =>
                          setInlineDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="+ Add checklist item..."
                        className="w-full rounded-lg border border-dashed border-[#dcc9b3] bg-[#fffdf9] px-2.5 py-1 text-[11.5px] text-[#4a3f3a] placeholder:text-[#a8988f] focus:border-[#c98289] focus:outline-none"
                      />
                      {(inlineDrafts[item.id] || '').trim() && (
                        <button
                          type="submit"
                          className="shrink-0 rounded-lg bg-[#9eb095] px-2 py-1 text-[11px] font-bold text-white hover:bg-[#84997a]"
                        >
                          Add
                        </button>
                      )}
                    </form>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 pl-8">
                    <AuthorPill authorId={item.created_by} prefix="by" />
                    {cat && (
                      <Badge tone={cat.color}>
                        {cat.icon} {cat.name}
                      </Badge>
                    )}
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold',
                        pr.classes,
                      )}
                    >
                      {pr.icon} {pr.label}
                    </span>
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-[#f0e6d8] pl-1 pt-3 text-[11px] text-[#8c786e]">
                    <span className="inline-flex flex-wrap items-center gap-1">
                      {item.is_completed && item.completed_at ? (
                        <>
                          🎉 Done {formatNiceDate(item.completed_at)}
                          {item.completed_by && (
                            <AuthorPill authorId={item.completed_by} className="py-0 text-[9.5px]" />
                          )}
                        </>
                      ) : item.target_date ? (
                        <>
                          <Calendar className="h-3 w-3" /> {formatNiceDate(item.target_date)}
                        </>
                      ) : (
                        'Someday ♡'
                      )}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#efe4d3]"
                        aria-label="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setToDelete(item)}
                        className="flex h-7 w-7 items-center justify-center rounded-full text-[#a06a6a] hover:bg-[#fdf2f1]"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Bucket List Dream' : 'Add a Dream ✨'}
        subtitle="Little wishes and big adventures belong here."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-[#e6c2c0] bg-[#fdf2f1] px-3.5 py-2 text-xs font-semibold text-[#8a454c]">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Watch meteor shower on a rooftop"
              className="scrap-input"
              required
              autoFocus
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <SectionCategorySelect
              section="bucket"
              categories={categories}
              value={categoryId}
              onChange={setCategoryId}
              onQuickCreate={async (name) => {
                const c = await addCategory('bucket', name, '✨', 'sage')
                setCategoryId(c.id)
              }}
            />
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as BucketPriority)}
                className="scrap-input"
              >
                <option value="dream">✨ Big Dream</option>
                <option value="high">💗 High</option>
                <option value="medium">🌼 Medium</option>
                <option value="low">🍃 Whenever</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
              Target Date (optional)
            </label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="scrap-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
              Checklist Items (multiple checkboxes in this list)
            </label>
            <div className="space-y-2 rounded-2xl border border-[#e6d9c7] bg-[#faf4ea] p-3">
              {checklistItems.length > 0 && (
                <ul className="space-y-1.5">
                  {checklistItems.map((chk) => (
                    <li
                      key={chk.id}
                      className="flex items-center gap-2 rounded-xl border border-[#efe4d3] bg-white px-2.5 py-1.5"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setChecklistItems((prev) =>
                            prev.map((x) => (x.id === chk.id ? { ...x, done: !x.done } : x)),
                          )
                        }
                        className={cn(
                          'flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition',
                          chk.done
                            ? 'border-[#7a9670] bg-[#9eb095] text-white'
                            : 'border-[#cfb9a1] bg-[#fffdf9]',
                        )}
                        aria-label={chk.done ? 'Mark unchecked' : 'Mark checked'}
                      >
                        {chk.done && <Check className="h-3 w-3 stroke-[3]" />}
                      </button>
                      <input
                        type="text"
                        value={chk.text}
                        onChange={(e) =>
                          setChecklistItems((prev) =>
                            prev.map((x) => (x.id === chk.id ? { ...x, text: e.target.value } : x)),
                          )
                        }
                        className={cn(
                          'flex-1 bg-transparent text-xs text-[#4a3f3a] outline-none',
                          chk.done && 'line-through opacity-60',
                        )}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setChecklistItems((prev) => prev.filter((x) => x.id !== chk.id))
                        }
                        className="rounded-full p-0.5 text-[#a06a6a] hover:bg-[#fdf2f1]"
                        aria-label="Remove checklist item"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newCheckText}
                  onChange={(e) => setNewCheckText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addChecklistDraft()
                    }
                  }}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData('text')
                    if (!pasted.includes('\n')) return
                    e.preventDefault()
                    const lines = pasted
                      .split(/\r?\n/)
                      .map((l) => l.replace(/^\s*[-*]\s*(?:\[[ xX]\]\s*)?/, '').trim())
                      .filter(Boolean)
                    if (lines.length) {
                      setChecklistItems((prev) => [
                        ...prev,
                        ...lines.map((text) => ({ id: uid('chk'), text, done: false })),
                      ])
                    }
                  }}
                  placeholder="Type an item & press Enter (paste multiple lines too!)"
                  className="scrap-input py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={addChecklistDraft}
                  className="shrink-0 rounded-xl bg-[#9eb095] px-3 py-2 text-xs font-bold text-white hover:bg-[#84997a]"
                >
                  + Add
                </button>
              </div>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
              Notes (optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Little details, where to go, what to bring..."
              className="scrap-input resize-none"
            />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Polaroid Photo (optional)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#b86f76] hover:underline">
                <ImagePlus className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : 'Upload photo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            </div>
            <input
              type="text"
              value={imageUrl.startsWith('data:') ? '' : imageUrl}
              onChange={(e) => {
                setImageUrl(e.target.value)
                setImagePath(null)
              }}
              placeholder={
                imageUrl.startsWith('data:') ? 'Photo uploaded! Paste URL to replace.' : 'Paste an image URL (https://...)'
              }
              className="scrap-input"
            />
            {imageUrl && (
              <div className="mt-2 flex items-center gap-3">
                <img src={imageUrl} alt="Preview" className="h-16 w-20 rounded-lg object-cover border border-[#e6d9c7]" />
                <button
                  type="button"
                  onClick={() => {
                    setImageUrl('')
                    setImagePath(null)
                  }}
                  className="text-xs font-semibold text-[#9e4f56] hover:underline"
                >
                  Remove photo
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <SoftButton onClick={() => setModalOpen(false)}>Cancel</SoftButton>
            <PrimaryButton type="submit" disabled={busy || uploading}>
              {busy ? 'Saving...' : editing ? 'Save changes' : 'Add to Bucket List ✨'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Remove this dream?"
        message={`Delete "${toDelete?.title}" from Our Bucket List?`}
        isBusy={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}
