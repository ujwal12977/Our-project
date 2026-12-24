import { useMemo, useState } from 'react'
import {
  Cloud,
  ExternalLink,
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
import {
  cn,
  formatFileSize,
  formatNiceDate,
  getHostname,
  isGoogleDriveUrl,
  normalizeUrl,
} from '../lib/utils'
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
  { emoji: string; title: string; subtitle: string; accent: ColorTone; cta: string; openLabel: string }
> = {
  study: {
    emoji: '📚',
    title: 'Study Corner',
    subtitle: 'DSA sheets, web dev gems, college notes, PDFs, tutorials, and helpful links in one calm place.',
    accent: 'sage',
    cta: 'Add study resource',
    openLabel: 'Open Resource',
  },
  reading: {
    emoji: '📖',
    title: 'Reading Corner',
    subtitle: 'Favorite blogs, online books, long-form essays, reading lists, and thoughtful recommendations.',
    accent: 'honey',
    cta: 'Add reading link',
    openLabel: 'Open Link',
  },
  websites: {
    emoji: '🌐',
    title: 'Websites & Resources',
    subtitle: 'Movie sites, handy tools, entertainment finds, and interesting corners of the internet.',
    accent: 'sky',
    cta: 'Save website',
    openLabel: 'Open Website',
  },
  drive: {
    emoji: '☁️',
    title: 'Google Drive',
    subtitle: 'Organize shared folders, big PDFs, recordings & documents right from Google Drive — zero bloat in Supabase.',
    accent: 'terracotta',
    cta: 'Add Drive link',
    openLabel: 'Open in Drive',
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

  async function handleOpenAttachment(path: string) {
    const signed = await dbGetSignedUrl(path)
    if (signed) {
      window.open(signed, '_blank', 'noopener,noreferrer')
    } else {
      notify('Attachment link available when connected to Supabase Storage.', 'info')
    }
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
            <strong>Smart Storage:</strong> Paste your Google Drive folder or file link below. Large
            PDFs, videos, and recordings stay in Google Drive and are never duplicated into Supabase.
          </span>
        </div>
      )}

      {/* Search & Sort toolbar */}
      <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9b897f]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${meta.title.toLowerCase()} by title, tag, or URL...`}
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
          title={search || activeCategory !== 'all' ? 'Nothing matches yet' : `No ${meta.title.toLowerCase()} saved yet`}
          description={
            search || activeCategory !== 'all'
              ? 'Try clearing your search or picking another category.'
              : 'Add your first link, note, or Drive folder and keep everything cozy and easy to find.'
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
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const cat = categories.find((c) => c.id === item.category_id)
            const drive = section === 'drive' || isGoogleDriveUrl(item.url)
            const s = cat ? TONE_STYLES[cat.color] : TONE_STYLES.beige
            return (
              <article
                key={item.id}
                className="scrap-card scrap-card-interactive relative flex flex-col justify-between p-5"
              >
                <span
                  className={cn(
                    'washi-tape pointer-events-none absolute -top-2 left-5 h-3.5 w-14 -rotate-2 opacity-70',
                    s.washi,
                  )}
                  aria-hidden="true"
                />
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {cat && (
                        <Badge tone={cat.color}>
                          {cat.icon} {cat.name}
                        </Badge>
                      )}
                      {drive && (
                        <Badge tone="sky">
                          ☁️ Drive
                        </Badge>
                      )}
                    </div>
                    <FavouriteButton
                      active={isFavourite('resource', item.id)}
                      onClick={() => void toggleFavourite('resource', item.id)}
                    />
                  </div>

                  <h3 className="mt-3 font-serif-warm text-lg font-semibold leading-snug text-[#4a3f3a]">
                    {item.title}
                  </h3>

                  {item.url && (
                    <p className="mt-0.5 truncate text-xs font-medium text-[#9b897f]">
                      {getHostname(item.url)}
                    </p>
                  )}

                  {item.description && (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#6b5c54]">
                      {item.description}
                    </p>
                  )}

                  {item.tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {item.tags.map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-[#f5ede2] px-2 py-0.5 text-[11px] font-semibold text-[#7d6c62]"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}

                  {item.attachment_name && (
                    <button
                      type="button"
                      onClick={() =>
                        item.attachment_path
                          ? void handleOpenAttachment(item.attachment_path)
                          : notify('Small file metadata saved locally.', 'info')
                      }
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-[#dfd0ba] bg-[#faf4ea] px-2.5 py-1.5 text-xs font-semibold text-[#5f4f46] hover:bg-[#efe4d3]"
                    >
                      <Paperclip className="h-3.5 w-3.5 text-[#b86f76]" />
                      <span className="max-w-[170px] truncate">{item.attachment_name}</span>
                      {item.attachment_size ? (
                        <span className="text-[10.5px] opacity-70">
                          ({formatFileSize(item.attachment_size)})
                        </span>
                      ) : null}
                    </button>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e6d8] pt-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <AuthorPill authorId={item.created_by} prefix="by" />
                    <span className="truncate text-[10.5px] text-[#9a887d]">
                      {formatNiceDate(item.created_at)}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {item.url && (
                      <a
                        href={normalizeUrl(item.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-bold transition',
                          drive
                            ? 'border-[#b9d0dd] bg-[#e4edf2] text-[#355667] hover:bg-[#d4e3ec]'
                            : 'border-[#e6c2c0] bg-[#f4dfde] text-[#84454c] hover:bg-[#ecd0ce]',
                        )}
                      >
                        {drive ? 'Open in Drive' : meta.openLabel}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(item)
                        setModalOpen(true)
                      }}
                      title="Edit"
                      aria-label="Edit"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e6d9c7] bg-[#fffdf9] text-[#7f6e65] transition hover:bg-[#efe4d3]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setToDelete(item)}
                      title="Delete"
                      aria-label="Delete"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e6d9c7] bg-[#fffdf9] text-[#a06a6a] transition hover:border-[#e6c2c0] hover:bg-[#fdf2f1]"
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
