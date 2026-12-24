import { useMemo, useState } from 'react'
import {
  Cloud,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import type { ColorTone, ResourceItem, ResourceSection } from '../types'
import { TONE_STYLES } from '../lib/defaults'
import { dbGetSignedUrl } from '../lib/repository'
import { cn, normalizeUrl } from '../lib/utils'
import {
  Badge,
  CategoryPillBar,
  ConfirmDialog,
  EmptyState,
  FavouriteButton,
  PrimaryButton,
  SectionHeader,
} from '../components/ui'
import { ResourceFormModal } from '../components/ResourceFormModal'
import { AuthorPill } from '../components/AuthorPill'

const SECTION_META: Record<
  ResourceSection,
  { emoji: string; title: string; subtitle: string; accent: ColorTone; cta: string }
> = {
  study: {
    emoji: '📚',
    title: 'Study Corner',
    subtitle: 'Click any card to open that resource directly.',
    accent: 'sage',
    cta: 'Add study link',
  },
  reading: {
    emoji: '📖',
    title: 'Reading Corner',
    subtitle: 'Click any card to open that link directly.',
    accent: 'honey',
    cta: 'Add reading link',
  },
  websites: {
    emoji: '🌐',
    title: 'Websites & Resources',
    subtitle: 'Click any card to jump straight to that website.',
    accent: 'sky',
    cta: 'Save website',
  },
  drive: {
    emoji: '☁️',
    title: 'Google Drive',
    subtitle: 'Click any card to open directly in Google Drive.',
    accent: 'terracotta',
    cta: 'Add Drive link',
  },
}

export function ResourcesPage({ section }: { section: ResourceSection }) {
  const {
    resources,
    categories,
    profiles,
    deleteResource,
    addCategory,
    deleteCategory,
    isFavourite,
    toggleFavourite,
  } = useData()
  const { notify } = useToast()

  const meta = SECTION_META[section]
  const sectionCategories = useMemo(
    () => categories.filter((c) => c.section === section),
    [categories, section],
  )
  const sectionItems = useMemo(
    () => resources.filter((r) => r.section === section),
    [resources, section],
  )

  const [activeCategory, setActiveCategory] = useState('all')
  const [authorFilter, setAuthorFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<'newest' | 'oldest' | 'az' | 'favs'>('newest')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<ResourceItem | null>(null)
  const [toDelete, setToDelete] = useState<ResourceItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  const counts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const r of sectionItems) {
      if (r.category_id) map[r.category_id] = (map[r.category_id] || 0) + 1
    }
    return map
  }, [sectionItems])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = sectionItems.filter((item) => {
      if (activeCategory !== 'all' && item.category_id !== activeCategory) return false
      if (authorFilter !== 'all' && item.created_by !== authorFilter) return false
      if (sort === 'favs' && !isFavourite('resource', item.id)) return false
      if (!q) return true
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.url || '').toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      )
    })
    return list.sort((a, b) => {
      if (sort === 'oldest') return a.created_at.localeCompare(b.created_at)
      if (sort === 'az') return a.title.localeCompare(b.title)
      return b.created_at.localeCompare(a.created_at)
    })
  }, [sectionItems, activeCategory, authorFilter, search, sort, isFavourite])

  async function handleDelete() {
    if (!toDelete) return
    setDeleting(true)
    try {
      await deleteResource(toDelete.id)
      notify('Removed resource')
      setToDelete(null)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete', 'error')
    } finally {
      setDeleting(false)
    }
  }

  async function handleAttachmentClick(item: ResourceItem) {
    if (!item.attachment_path) {
      setEditing(item)
      setModalOpen(true)
      return
    }
    const signed = await dbGetSignedUrl(item.attachment_path)
    if (signed) {
      const opened = window.open(signed, '_blank', 'noopener,noreferrer')
      if (!opened) {
        window.location.assign(signed)
      }
      return
    }
    notify('Could not open file link. Try editing this card.', 'info')
  }

  return (
    <div>
      <SectionHeader
        emoji={meta.emoji}
        title={meta.title}
        subtitle={meta.subtitle}
        accentTone={meta.accent}
        action={
          <PrimaryButton
            onClick={() => {
              setEditing(null)
              setModalOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            {meta.cta}
          </PrimaryButton>
        }
      />

      {section === 'drive' && (
        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-[#c5d7e2] bg-[#eef4f7] px-4 py-3 text-xs leading-relaxed text-[#3e5f70]">
          <Cloud className="h-5 w-5 shrink-0" />
          <span>
            <strong>Smart Storage:</strong> Paste your Google Drive folder or file link below.
          </span>
        </div>
      )}

      {/* Search, Author & Sort toolbar */}
      <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9b897f]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${meta.title.toLowerCase()}...`}
            className="scrap-input pl-10"
          />
        </div>
        {profiles.length > 0 && (
          <select
            value={authorFilter}
            onChange={(e) => setAuthorFilter(e.target.value)}
            className="scrap-input sm:w-44"
            aria-label="Filter resources by author"
          >
            <option value="all">By: Everyone</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.avatar_emoji} {p.display_name}
              </option>
            ))}
          </select>
        )}
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          className="scrap-input sm:w-44"
          aria-label="Sort resources"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="az">Title A–Z</option>
          <option value="favs">Favourites only</option>
        </select>
      </div>

      <CategoryPillBar
        categories={sectionCategories}
        activeId={activeCategory}
        onSelect={setActiveCategory}
        counts={counts}
        onAddCategory={async (name, icon, color) => {
          await addCategory(section, name, icon, color)
          notify(`Created category "${name}"`)
        }}
        onDeleteCategory={async (id) => {
          await deleteCategory(id)
          if (activeCategory === id) setActiveCategory('all')
          notify('Removed custom category')
        }}
      />

      {filtered.length === 0 ? (
        <EmptyState
          emoji={meta.emoji}
          title={
            search || activeCategory !== 'all' || authorFilter !== 'all'
              ? 'Nothing matches yet'
              : `No ${meta.title.toLowerCase()} saved yet`
          }
          description={
            search || activeCategory !== 'all' || authorFilter !== 'all'
              ? 'Try clearing your search or picking another category.'
              : 'Add your first link — click the card anytime to open it straight away.'
          }
          action={
            <PrimaryButton
              onClick={() => {
                setEditing(null)
                setModalOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              {meta.cta}
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => {
            const cat = categories.find((c) => c.id === item.category_id)
            const s = cat ? TONE_STYLES[cat.color] : TONE_STYLES.beige
            const resolvedHref = item.url?.trim() ? normalizeUrl(item.url) : null
            return (
              <article
                key={item.id}
                onClick={() => {
                  if (!resolvedHref) void handleAttachmentClick(item)
                }}
                className={cn(
                  'scrap-card scrap-card-interactive group relative flex min-h-[138px] flex-col justify-between p-5 transition',
                  'cursor-pointer',
                )}
              >
                {/* Native full-card anchor so browsers never block opening the website */}
                {resolvedHref && (
                  <a
                    href={resolvedHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${item.title}`}
                    title={`Open ${item.title}`}
                    className="absolute inset-0 z-10 rounded-[1.25rem] focus:outline-none focus:ring-3 focus:ring-[#d99b9b]/45"
                  />
                )}

                <span
                  className={cn(
                    'washi-tape pointer-events-none absolute -top-2 left-5 z-20 h-3.5 w-14 -rotate-2 opacity-70',
                    s.washi,
                  )}
                  aria-hidden="true"
                />

                <div className="relative flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    {cat ? (
                      <Badge tone={cat.color}>
                        {cat.icon} {cat.name}
                      </Badge>
                    ) : (
                      <Badge tone="beige">{meta.emoji} Uncategorized</Badge>
                    )}
                    {!resolvedHref && item.attachment_name && (
                      <Badge tone="sky">
                        <Paperclip className="h-3 w-3" /> File
                      </Badge>
                    )}
                    {!resolvedHref && !item.attachment_name && (
                      <Badge tone="honey">No link — click to add</Badge>
                    )}
                  </div>
                  <div onClick={(e) => e.stopPropagation()} className="relative z-20 shrink-0">
                    <FavouriteButton
                      active={isFavourite('resource', item.id)}
                      onClick={() => void toggleFavourite('resource', item.id)}
                    />
                  </div>
                </div>

                <h3 className="relative my-3 font-serif-warm text-[1.18rem] font-semibold leading-snug text-[#4a3f3a] transition group-hover:text-[#9e4f56]">
                  {item.title}
                </h3>

                <div
                  className="relative z-20 flex items-center justify-between gap-2 border-t border-[#f0e6d8] pt-2.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <AuthorPill authorId={item.created_by} prefix="by" />
                  <div className="flex items-center gap-1 opacity-75 transition group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(item)
                        setModalOpen(true)
                      }}
                      title="Edit"
                      aria-label="Edit"
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[#e6d9c7] bg-[#fffdf9] text-[#7f6e65] transition hover:bg-[#efe4d3]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setToDelete(item)}
                      title="Delete"
                      aria-label="Delete"
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[#e6d9c7] bg-[#fffdf9] text-[#a06a6a] transition hover:border-[#e6c2c0] hover:bg-[#fdf2f1]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <ResourceFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        section={section}
        editing={editing}
      />

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Remove this resource?"
        message={`Delete "${toDelete?.title}" from ${meta.title}?`}
        isBusy={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}
