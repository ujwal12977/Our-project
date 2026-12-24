import { useState } from 'react'
import { Pin } from 'lucide-react'
import type { NoteItem, PaperStyle } from '../types'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import { cn, parseTagsInput } from '../lib/utils'
import { Modal, PrimaryButton, SectionCategorySelect, SoftButton } from './ui'

const PAPERS: { id: PaperStyle; label: string; swatch: string }[] = [
  { id: 'cream', label: 'Ivory', swatch: 'bg-[#fffcf7] border-[#dfd0ba]' },
  { id: 'blush', label: 'Dusty Pink', swatch: 'bg-[#fdf2f1] border-[#e6c2c0]' },
  { id: 'sage', label: 'Sage', swatch: 'bg-[#f2f6ef] border-[#c5d4bd]' },
  { id: 'butter', label: 'Butter', swatch: 'bg-[#fdf7e7] border-[#e6cf93]' },
  { id: 'lined', label: 'Lined', swatch: 'bg-[#fffdf9] border-[#d99b9b] paper-lined' },
]

function NoteFormInner({
  onClose,
  space,
  editing,
}: {
  onClose: () => void
  space: 'notes' | 'random'
  editing?: NoteItem | null
}) {
  const { categories, saveNote, addCategory } = useData()
  const { notify } = useToast()

  const defaultCat = editing
    ? editing.category_id || ''
    : categories.find((c) => c.section === space)?.id || ''

  const [title, setTitle] = useState(editing?.title || '')
  const [content, setContent] = useState(editing?.content || '')
  const [categoryId, setCategoryId] = useState(defaultCat)
  const [paperStyle, setPaperStyle] = useState<PaperStyle>(
    editing?.paper_style || (space === 'random' ? 'butter' : 'cream'),
  )
  const [tagsRaw, setTagsRaw] = useState(editing ? editing.tags.join(', ') : '')
  const [isPinned, setIsPinned] = useState(editing?.is_pinned || false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      setError('Give your note a little title ♡')
      return
    }
    setBusy(true)
    setError('')
    try {
      await saveNote(
        {
          space: editing?.space || space,
          title: title.trim(),
          content: content.trim(),
          category_id: categoryId || null,
          paper_style: paperStyle,
          is_pinned: isPinned,
          tags: parseTagsInput(tagsRaw),
        },
        editing?.id,
      )
      notify(editing ? 'Note updated ♡' : 'Pinned to our scrapbook ♡')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save note.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-[#e6c2c0] bg-[#fdf2f1] px-3.5 py-2.5 text-sm text-[#8a454c]">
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
          placeholder={
            space === 'random'
              ? 'e.g. Funny thing we said at the café'
              : 'e.g. Movies for our cozy weekend'
          }
          className="scrap-input"
          required
          autoFocus
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SectionCategorySelect
          section={editing?.space || space}
          categories={categories}
          value={categoryId}
          onChange={setCategoryId}
          onQuickCreate={async (name) => {
            const cat = await addCategory(editing?.space || space, name, '📝', 'honey')
            setCategoryId(cat.id)
            notify(`Created "${cat.name}"`)
          }}
        />
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
            Tags (optional)
          </label>
          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            placeholder="movies, cozy, remember..."
            className="scrap-input"
          />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
          Note content
        </label>
        <textarea
          rows={7}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write freely... lists, lyrics, thoughts, quotes, reminders ♡"
          className={cn(
            'scrap-input resize-y leading-relaxed',
            paperStyle === 'lined' && 'paper-lined leading-7',
            paperStyle === 'blush' && 'bg-[#fdf2f1]',
            paperStyle === 'sage' && 'bg-[#f2f6ef]',
            paperStyle === 'butter' && 'bg-[#fdf7e7]',
          )}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#87766e]">
            Paper style
          </p>
          <div className="flex items-center gap-2">
            {PAPERS.map((p) => (
              <button
                key={p.id}
                type="button"
                title={p.label}
                onClick={() => setPaperStyle(p.id)}
                className={cn(
                  'h-7 w-7 rounded-full border-2 transition',
                  p.swatch,
                  paperStyle === p.id ? 'scale-110 ring-2 ring-[#c98289] ring-offset-1' : '',
                )}
              />
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsPinned((v) => !v)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition',
            isPinned
              ? 'border-[#e6c2c0] bg-[#f4dfde] text-[#8e4b52]'
              : 'border-[#e6d9c7] bg-[#fdf8f1] text-[#6d5e57] hover:bg-[#efe4d3]',
          )}
        >
          <Pin className={cn('h-3.5 w-3.5', isPinned && 'fill-current')} />
          {isPinned ? 'Pinned to top' : 'Pin note'}
        </button>
      </div>

      <div className="flex justify-end gap-2.5 pt-2">
        <SoftButton onClick={onClose}>Cancel</SoftButton>
        <PrimaryButton type="submit" disabled={busy}>
          {busy ? 'Saving...' : editing ? 'Save changes' : 'Save note ♡'}
        </PrimaryButton>
      </div>
    </form>
  )
}

export function NoteFormModal({
  open,
  onClose,
  space = 'notes',
  editing,
}: {
  open: boolean
  onClose: () => void
  space?: 'notes' | 'random'
  editing?: NoteItem | null
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        editing
          ? 'Edit Note'
          : space === 'random'
            ? 'Toss into Random Stuff 🧺'
            : 'Write a New Note ♡'
      }
      subtitle={
        space === 'random'
          ? 'Inside jokes, funny memories, quotes, or little discoveries.'
          : 'Movies to watch, songs to hear, reminders, thoughts — literally anything.'
      }
    >
      {open && (
        <NoteFormInner
          key={editing?.id || `new-${space}`}
          onClose={onClose}
          space={space}
          editing={editing}
        />
      )}
    </Modal>
  )
}
