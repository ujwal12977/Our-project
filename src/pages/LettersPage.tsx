import { useMemo, useState } from 'react'
import { Globe, Lock, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import type { LetterItem, LetterType, LetterVisibility } from '../types'
import { ENVELOPE_STYLES, LETTER_TYPES, WAX_SEALS } from '../lib/defaults'
import { cn, formatNiceDate, parseTagsInput, sanitizeHtml, stripHtml } from '../lib/utils'
import {
  ConfirmDialog,
  EmptyState,
  FavouriteButton,
  Modal,
  PrimaryButton,
  SectionHeader,
  SoftButton,
} from '../components/ui'
import { RichTextEditor } from '../components/RichTextEditor'

export function LettersPage() {
  const { userId } = useAuth()
  const {
    letters,
    saveLetter,
    deleteLetter,
    isFavourite,
    toggleFavourite,
    getAuthorName,
    getAuthorEmoji,
  } = useData()
  const { notify } = useToast()

  const [typeFilter, setTypeFilter] = useState<'all' | LetterType | 'private' | 'shared'>('all')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<LetterItem | null>(null)
  const [reading, setReading] = useState<LetterItem | null>(null)
  const [toDelete, setToDelete] = useState<LetterItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Editor form state
  const [title, setTitle] = useState('')
  const [bodyHtml, setBodyHtml] = useState('')
  const [bodyText, setBodyText] = useState('')
  const [letterType, setLetterType] = useState<LetterType>('to_partner')
  const [visibility, setVisibility] = useState<LetterVisibility>('shared')
  const [envelopeColor, setEnvelopeColor] = useState<LetterItem['envelope_color']>('blush')
  const [waxSeal, setWaxSeal] = useState('rose')
  const [writtenDate, setWrittenDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [tagsRaw, setTagsRaw] = useState('')
  const [busy, setBusy] = useState(false)
  const [formErr, setFormErr] = useState('')

  function openNew() {
    setEditing(null)
    setTitle('')
    setBodyHtml('')
    setBodyText('')
    setLetterType('to_partner')
    setVisibility('shared')
    setEnvelopeColor('blush')
    setWaxSeal('rose')
    setWrittenDate(new Date().toISOString().slice(0, 10))
    setTagsRaw('')
    setFormErr('')
    setModalOpen(true)
  }

  function openEdit(letter: LetterItem) {
    if (letter.created_by !== userId) {
      notify('Only the author can edit this letter.', 'info')
      return
    }
    setEditing(letter)
    setTitle(letter.title)
    setBodyHtml(letter.body_html)
    setBodyText(letter.body_text)
    setLetterType(letter.letter_type)
    setVisibility(letter.visibility)
    setEnvelopeColor(letter.envelope_color)
    setWaxSeal(letter.wax_seal)
    setWrittenDate(letter.written_date)
    setTagsRaw(letter.tags.join(', '))
    setFormErr('')
    setReading(null)
    setModalOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      setFormErr('Please give your letter a title ♡')
      return
    }
    setBusy(true)
    setFormErr('')
    try {
      await saveLetter(
        {
          title: title.trim(),
          body_html: bodyHtml,
          body_text: bodyText || stripHtml(bodyHtml),
          letter_type: letterType,
          visibility,
          envelope_color: envelopeColor,
          wax_seal: waxSeal,
          written_date: writtenDate,
          tags: parseTagsInput(tagsRaw),
        },
        editing?.id,
      )
      notify(
        editing
          ? 'Letter updated ♡'
          : visibility === 'private'
            ? 'Private letter tucked away safely 🔒'
            : 'Letter sealed & placed in our box ♡',
      )
      setModalOpen(false)
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Could not save letter.')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!toDelete) return
    setDeleting(true)
    try {
      await deleteLetter(toDelete.id)
      if (reading?.id === toDelete.id) setReading(null)
      notify('Letter removed')
      setToDelete(null)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete letter', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return letters.filter((l) => {
      if (typeFilter === 'private' && l.visibility !== 'private') return false
      if (typeFilter === 'shared' && l.visibility !== 'shared') return false
      if (
        typeFilter !== 'all' &&
        typeFilter !== 'private' &&
        typeFilter !== 'shared' &&
        l.letter_type !== typeFilter
      ) {
        return false
      }
      if (!q) return true
      return (
        l.title.toLowerCase().includes(q) ||
        l.body_text.toLowerCase().includes(q) ||
        l.tags.some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [letters, typeFilter, search])

  return (
    <div>
      <SectionHeader
        emoji="💌"
        title="Letters & Words"
        subtitle="Letters to each other, unsent thoughts, appreciation notes, and favourite quotes. Private letters stay strictly visible only to their author."
        accentTone="lavender"
        action={
          <PrimaryButton onClick={openNew}>
            <Plus className="h-4 w-4" />
            Write a letter
          </PrimaryButton>
        }
      />

      {/* Search */}
      <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9b897f]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search letters, quotes, tags..."
            className="scrap-input pl-10"
          />
        </div>
      </div>

      {/* Filter pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All Letters' },
          { id: 'shared', label: 'Shared ♡' },
          { id: 'private', label: '🔒 My Private Only' },
          ...LETTER_TYPES.map((lt) => ({ id: lt.value, label: `${lt.icon} ${lt.label}` })),
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setTypeFilter(pill.id as typeof typeFilter)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-bold transition',
              typeFilter === pill.id
                ? 'border-[#b86f76] bg-[#c98289] text-white shadow-sm'
                : 'border-[#e6d9c7] bg-[#fffcf7] text-[#6d5e57] hover:bg-[#f4dfde]',
            )}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          emoji="💌"
          title={search || typeFilter !== 'all' ? 'No letters match' : 'Our letterbox is waiting'}
          description="Write a sweet note for each other, tuck away an unsent private letter, or save a quote that stayed with you."
          action={
            <PrimaryButton onClick={openNew}>
              <Plus className="h-4 w-4" />
              Write your first letter
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((letter) => {
            const env = ENVELOPE_STYLES[letter.envelope_color] || ENVELOPE_STYLES.blush
            const seal = WAX_SEALS.find((w) => w.id === letter.wax_seal) || WAX_SEALS[0]
            const meta = LETTER_TYPES.find((t) => t.value === letter.letter_type)
            const isAuthor = letter.created_by === userId
            return (
              <article
                key={letter.id}
                onClick={() => setReading(letter)}
                className={cn(
                  'group relative cursor-pointer overflow-hidden rounded-[1.5rem] border p-5 shadow-paper transition hover:-translate-y-1 hover:shadow-paper-lg',
                  env.bg,
                  env.border,
                )}
              >
                {/* Envelope top flap accent */}
                <div
                  className={cn(
                    'pointer-events-none absolute left-0 right-0 top-0 h-14 opacity-60 [clip-path:polygon(0_0,100%_0,50%_100%)]',
                    env.flap,
                  )}
                  aria-hidden="true"
                />

                <div className="relative flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {letter.visibility === 'private' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#d6c2c2] bg-white/80 px-2.5 py-0.5 text-[10.5px] font-bold text-[#8a454c]">
                        <Lock className="h-2.5 w-2.5" /> Private to you
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#cbd8c4] bg-white/80 px-2.5 py-0.5 text-[10.5px] font-bold text-[#4c6044]">
                        <Globe className="h-2.5 w-2.5" /> Shared
                      </span>
                    )}
                  </div>
                  <FavouriteButton
                    active={isFavourite('letter', letter.id)}
                    onClick={() => void toggleFavourite('letter', letter.id)}
                  />
                </div>

                {/* Wax seal */}
                <div className="relative my-3 flex justify-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/80 bg-[#c98289]/90 text-xl shadow-md transition group-hover:scale-105">
                    {seal.emoji}
                  </div>
                </div>

                <div className="text-center">
                  <p className={cn('text-[11px] font-bold uppercase tracking-wider', env.accent)}>
                    {meta?.icon} {meta?.label}
                  </p>
                  <h3 className="mt-1 font-serif-warm text-xl font-semibold text-[#4a3f3a]">
                    {letter.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#6b5c54]">
                    {letter.body_text || stripHtml(letter.body_html) || 'Click to open letter...'}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-black/5 pt-3 text-[11px] text-[#7f6e65]">
                  <span>
                    {getAuthorEmoji(letter.created_by)} {getAuthorName(letter.created_by)}
                  </span>
                  <span>{formatNiceDate(letter.written_date)}</span>
                </div>

                {isAuthor && (
                  <div
                    className="mt-2 flex justify-end gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openEdit(letter)}
                      className="rounded-full px-2 py-1 text-[11px] font-semibold text-[#6d5e57] hover:bg-white/70"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setToDelete(letter)}
                      className="rounded-full px-2 py-1 text-[11px] font-semibold text-[#9e4f56] hover:bg-white/70"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      {/* Letter Reader Modal */}
      <Modal
        open={Boolean(reading)}
        onClose={() => setReading(null)}
        title={reading?.title || ''}
        subtitle={
          reading
            ? `From ${getAuthorEmoji(reading.created_by)} ${getAuthorName(reading.created_by)} · ${formatNiceDate(reading.written_date)}${
                reading.visibility === 'private' ? ' · 🔒 Private (only you can see this)' : ''
              }`
            : undefined
        }
        maxWidth="max-w-2xl"
      >
        {reading && (
          <div className="space-y-5">
            <div
              className={cn(
                'paper-lined rounded-2xl border p-6 sm:p-8 shadow-inner',
                (ENVELOPE_STYLES[reading.envelope_color] || ENVELOPE_STYLES.cream).bg,
                (ENVELOPE_STYLES[reading.envelope_color] || ENVELOPE_STYLES.cream).border,
              )}
            >
              <div
                className="letter-prose text-[15px] text-[#4a3f3a]"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(reading.body_html) }}
              />
            </div>
            {reading.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {reading.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-[#f5ede2] px-2.5 py-0.5 text-xs font-semibold text-[#7f6e65]"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#efe4d3] pt-3">
              <div className="flex items-center gap-2">
                <FavouriteButton
                  size="md"
                  active={isFavourite('letter', reading.id)}
                  onClick={() => void toggleFavourite('letter', reading.id)}
                />
                <span className="text-xs text-[#8c786e]">Save to favourites</span>
              </div>
              {reading.created_by === userId && (
                <div className="flex items-center gap-2">
                  <SoftButton
                    onClick={() => setToDelete(reading)}
                    className="text-[#9e4f56]"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </SoftButton>
                  <PrimaryButton onClick={() => openEdit(reading)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit letter
                  </PrimaryButton>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Rich Text Letter Composer Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Letter' : 'Write a Letter ♡'}
        subtitle="Take your time. Format it just how you like."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formErr && (
            <div className="rounded-xl border border-[#e6c2c0] bg-[#fdf2f1] px-3.5 py-2 text-xs font-semibold text-[#8a454c]">
              {formErr}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
              Letter Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. For a rainy Tuesday, Read when you miss me..."
              className="scrap-input"
              required
              autoFocus
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Kind
              </label>
              <select
                value={letterType}
                onChange={(e) => setLetterType(e.target.value as LetterType)}
                className="scrap-input"
              >
                {LETTER_TYPES.map((lt) => (
                  <option key={lt.value} value={lt.value}>
                    {lt.icon} {lt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Date
              </label>
              <input
                type="date"
                value={writtenDate}
                onChange={(e) => setWrittenDate(e.target.value)}
                className="scrap-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Visibility
              </label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setVisibility('shared')}
                  className={cn(
                    'flex flex-1 items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-bold transition',
                    visibility === 'shared'
                      ? 'border-[#c8d4c1] bg-[#e4eae0] text-[#4c6044]'
                      : 'border-[#e6d9c7] bg-[#fffdf9] text-[#7f6e65]',
                  )}
                >
                  <Globe className="h-3 w-3" /> Shared
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={cn(
                    'flex flex-1 items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-bold transition',
                    visibility === 'private'
                      ? 'border-[#e6c2c0] bg-[#f4dfde] text-[#8e4b52]'
                      : 'border-[#e6d9c7] bg-[#fffdf9] text-[#7f6e65]',
                  )}
                >
                  <Lock className="h-3 w-3" /> Private
                </button>
              </div>
            </div>
          </div>

          {visibility === 'private' && (
            <p className="rounded-xl border border-[#e6c2c0] bg-[#fdf2f1] px-3 py-2 text-xs text-[#8a454c]">
              🔒 This letter will be <strong>strictly private</strong> — only your account can view,
              favourite, edit, or delete it.
            </p>
          )}

          <RichTextEditor
            value={bodyHtml}
            onChange={(html, text) => {
              setBodyHtml(html)
              setBodyText(text)
            }}
            placeholder="Dear you..."
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Envelope color
              </p>
              <div className="flex gap-2">
                {(['blush', 'cream', 'sage', 'butter', 'lavender'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setEnvelopeColor(c)}
                    className={cn(
                      'h-8 w-8 rounded-full border-2 transition',
                      ENVELOPE_STYLES[c].bg,
                      envelopeColor === c ? 'scale-110 border-[#4a3f3a]' : 'border-white shadow-sm',
                    )}
                    aria-label={c}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Wax seal
              </p>
              <div className="flex flex-wrap gap-1.5">
                {WAX_SEALS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    title={w.label}
                    onClick={() => setWaxSeal(w.id)}
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-full border text-base transition',
                      waxSeal === w.id
                        ? 'scale-110 border-[#b86f76] bg-[#f4dfde]'
                        : 'border-[#e6d9c7] bg-[#fffdf9] hover:bg-[#efe4d3]',
                    )}
                  >
                    {w.emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
              Tags (optional)
            </label>
            <input
              type="text"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="grateful, birthday, quiet..."
              className="scrap-input"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <SoftButton onClick={() => setModalOpen(false)}>Cancel</SoftButton>
            <PrimaryButton type="submit" disabled={busy}>
              {busy ? 'Sealing...' : editing ? 'Save changes' : 'Seal letter ♡'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this letter?"
        message={`Are you sure you want to delete "${toDelete?.title}"?`}
        isBusy={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}
