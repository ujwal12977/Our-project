import { useMemo, useState } from 'react'
import { Pencil, Pin, Plus, Search, Trash2 } from 'lucide-react'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import type { NoteItem } from '../types'
import { PAPER_STYLE_CLASSES } from '../lib/defaults'
import { cn, formatNiceDate, formatRelativeDate } from '../lib/utils'
import {
  Badge,
  CategoryPillBar,
  ConfirmDialog,
  EmptyState,
  FavouriteButton,
  Modal,
  PrimaryButton,
  SectionHeader,
  SoftButton,
} from '../components/ui'
import { NoteFormModal } from '../components/NoteFormModal'
import { AuthorPill } from '../components/AuthorPill'

export function NotesPage({ space = 'notes' }: { space?: 'notes' | 'random' }) {
  const {
    notes,
    categories,
    profiles,
    saveNote,
    deleteNote,
    addCategory,
    deleteCategory,
    isFavourite,
    toggleFavourite,
    getAuthorName,
  } = useData()
  const { notify } = useToast()

  const isRandom = space === 'random'
  const spaceCategories = useMemo(
    () => categories.filter((c) => c.section === space),
    [categories, space],
  )
  const spaceNotes = useMemo(
    () => notes.filter((n) => n.space === space),
    [notes, space],
  )

  const [activeCategory, setActiveCategory] = useState('all')
  const [authorFilter, setAuthorFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<'updated' | 'newest' | 'az' | 'favs'>('updated')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<NoteItem | null>(null)
  const [viewing, setViewing] = useState<NoteItem | null>(null)
  const [toDelete, setToDelete] = useState<NoteItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  const counts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const n of spaceNotes) {
      if (n.category_id) map[n.category_id] = (map[n.category_id] || 0) + 1
    }
    return map
  }, [spaceNotes])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = spaceNotes.filter((n) => {
      if (activeCategory !== 'all' && n.category_id !== activeCategory) return false
      if (authorFilter !== 'all' && n.created_by !== authorFilter) return false
      if (sort === 'favs' && !isFavourite('note', n.id)) return false
      if (!q) return true
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      )
    })
    return list.sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1
      if (sort === 'az') return a.title.localeCompare(b.title)
      if (sort === 'newest') return b.created_at.localeCompare(a.created_at)
      return (b.updated_at || b.created_at).localeCompare(a.updated_at || a.created_at)
    })
  }, [spaceNotes, activeCategory, authorFilter, search, sort, isFavourite])

  async function handleTogglePin(note: NoteItem) {
    try {
      await saveNote(
        {
          space: note.space,
          title: note.title,
          content: note.content,
          category_id: note.category_id,
          paper_style: note.paper_style,
          is_pinned: !note.is_pinned,
          tags: note.tags,
        },
        note.id,
      )
      notify(note.is_pinned ? 'Unpinned note' : 'Pinned note to top 📌')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update note', 'error')
    }
  }

  async function handleDelete() {
    if (!toDelete) return
    setDeleting(true)
    try {
      await deleteNote(toDelete.id)
      if (viewing?.id === toDelete.id) setViewing(null)
      notify('Note deleted')
      setToDelete(null)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete note', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <SectionHeader
        emoji={isRandom ? '🧺' : '📝'}
        title={isRandom ? 'Random Stuff' : 'Notes (+)'}
        subtitle={
          isRandom
            ? 'Inside jokes, random lists, funny memories, quotes, and delightful discoveries that live nowhere else.'
            : 'Our universal notebook — movies to watch, songs to listen to, things to remember, thoughts, and plans.'
        }
        accentTone={isRandom ? 'honey' : 'rose'}
        action={
          <PrimaryButton
            onClick={() => {
              setEditing(null)
              setModalOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            {isRandom ? 'Add something random' : 'New note'}
          </PrimaryButton>
        }
      />

      <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9b897f]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isRandom
                ? 'Search jokes, quotes, discoveries...'
                : 'Search notes, movies, songs, tags...'
            }
            className="scrap-input pl-10"
          />
        </div>
        {profiles.length > 0 && (
          <select
            value={authorFilter}
            onChange={(e) => setAuthorFilter(e.target.value)}
            className="scrap-input sm:w-44"
            aria-label="Filter notes by author"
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
          aria-label="Sort notes"
        >
          <option value="updated">Recently updated</option>
          <option value="newest">Newest created</option>
          <option value="az">Title A–Z</option>
          <option value="favs">Favourites only</option>
        </select>
      </div>

      <CategoryPillBar
        categories={spaceCategories}
        activeId={activeCategory}
        onSelect={setActiveCategory}
        counts={counts}
        onAddCategory={async (name, icon, color) => {
          await addCategory(space, name, icon, color)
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
          emoji={isRandom ? '🧺' : '📝'}
          title={search || activeCategory !== 'all' ? 'No notes found' : 'A blank page waiting for you'}
          description={
            search || activeCategory !== 'all'
              ? 'Try another search term or category filter.'
              : isRandom
                ? 'Drop in an inside joke, quote, or funny memory worth saving.'
                : 'Start a movie list, song list, reminder, or random midnight thought.'
          }
          action={
            <PrimaryButton
              onClick={() => {
                setEditing(null)
                setModalOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              {isRandom ? 'Add something random' : 'Write first note'}
            </PrimaryButton>
          }
        />
      ) : (
        <div className="columns-1 gap-4 space-y-4 sm:columns-2 xl:columns-3">
          {filtered.map((note, idx) => {
            const cat = categories.find((c) => c.id === note.category_id)
            const paperCls = PAPER_STYLE_CLASSES[note.paper_style] || PAPER_STYLE_CLASSES.cream
            return (
              <article
                key={note.id}
                onClick={() => setViewing(note)}
                className={cn(
                  'group relative cursor-pointer break-inside-avoid rounded-[1.35rem] border p-5 shadow-paper transition hover:-translate-y-0.5 hover:shadow-paper-lg',
                  paperCls,
                  isRandom && idx % 3 === 1 && 'sm:rotate-[0.6deg] hover:rotate-0',
                  isRandom && idx % 3 === 2 && 'sm:-rotate-[0.6deg] hover:rotate-0',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {note.is_pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#f4dfde] px-2 py-0.5 text-[10.5px] font-bold text-[#8e4b52]">
                        <Pin className="h-2.5 w-2.5 fill-current" /> Pinned
                      </span>
                    )}
                    {cat && (
                      <Badge tone={cat.color}>
                        {cat.icon} {cat.name}
                      </Badge>
                    )}
                  </div>
                  <FavouriteButton
                    active={isFavourite('note', note.id)}
                    onClick={() => void toggleFavourite('note', note.id)}
                  />
                </div>

                <h3 className="mt-3 font-hand text-[1.75rem] font-bold leading-tight text-[#4a3f3a]">
                  {note.title}
                </h3>

                {note.content && (
                  <p className="mt-2 line-clamp-7 whitespace-pre-line text-sm leading-relaxed text-[#5c4f49]">
                    {note.content}
                  </p>
                )}

                {note.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {note.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-white/75 px-2 py-0.5 text-[10.5px] font-semibold text-[#7f6e65]"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/5 pt-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <AuthorPill authorId={note.created_by} prefix="by" className="bg-white/75 border-black/5" />
                    <span className="text-[10.5px] text-[#8c786e]">
                      {formatRelativeDate(note.updated_at || note.created_at)}
                    </span>
                  </div>
                  <div
                    className="flex items-center gap-1 opacity-80 transition group-hover:opacity-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => void handleTogglePin(note)}
                      title={note.is_pinned ? 'Unpin' : 'Pin'}
                      className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/5"
                    >
                      <Pin
                        className={cn(
                          'h-3.5 w-3.5 text-[#7f6e65]',
                          note.is_pinned && 'fill-[#b86f76] text-[#b86f76]',
                        )}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(note)
                        setModalOpen(true)
                      }}
                      title="Edit"
                      className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/5"
                    >
                      <Pencil className="h-3.5 w-3.5 text-[#7f6e65]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setToDelete(note)}
                      title="Delete"
                      className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#f4dfde]"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#a06a6a]" />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Full Note Reader Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.title || ''}
        subtitle={
          viewing
            ? `Written by ${getAuthorName(viewing.created_by)} · Created ${formatNiceDate(viewing.created_at)} · Updated ${formatNiceDate(viewing.updated_at)}`
            : undefined
        }
        maxWidth="max-w-xl"
      >
        {viewing && (
          <div className="space-y-4">
            <div
              className={cn(
                'rounded-2xl border p-5 whitespace-pre-line text-sm leading-relaxed text-[#4a3f3a]',
                PAPER_STYLE_CLASSES[viewing.paper_style] || PAPER_STYLE_CLASSES.cream,
              )}
            >
              {viewing.content || <span className="italic text-[#9b897f]">Empty note.</span>}
            </div>
            {viewing.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {viewing.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-[#f5ede2] px-2.5 py-0.5 text-xs font-semibold text-[#7f6e65]"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <SoftButton
                onClick={() => {
                  setToDelete(viewing)
                }}
                className="text-[#9e4f56]"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </SoftButton>
              <div className="flex items-center gap-2">
                <FavouriteButton
                  size="md"
                  active={isFavourite('note', viewing.id)}
                  onClick={() => void toggleFavourite('note', viewing.id)}
                />
                <PrimaryButton
                  onClick={() => {
                    setEditing(viewing)
                    setViewing(null)
                    setModalOpen(true)
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit note
                </PrimaryButton>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <NoteFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        space={space}
        editing={editing}
      />

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this note?"
        message={`Remove "${toDelete?.title}" permanently?`}
        isBusy={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}
