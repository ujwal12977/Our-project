import { useState } from 'react'
import { Lock, Globe } from 'lucide-react'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import type {
  BucketPriority,
  EventType,
  LetterType,
  LetterVisibility,
  QuickAddKind,
  ResourceSection,
} from '../types'
import { EVENT_TYPES, LETTER_TYPES } from '../lib/defaults'
import {
  cn,
  extractGoogleDriveId,
  isValidHttpUrl,
  normalizeUrl,
  parseTagsInput,
} from '../lib/utils'
import { Modal, PrimaryButton, SectionCategorySelect, SoftButton } from './ui'

const TABS: { id: QuickAddKind; label: string; emoji: string }[] = [
  { id: 'note', label: 'Note', emoji: '📝' },
  { id: 'letter', label: 'Letter', emoji: '💌' },
  { id: 'resource', label: 'Resource', emoji: '🔗' },
  { id: 'bucket', label: 'Bucket Item', emoji: '✨' },
  { id: 'event', label: 'Date', emoji: '📅' },
]

function QuickAddInner({
  initialKind,
  onClose,
}: {
  initialKind: QuickAddKind
  onClose: () => void
}) {
  const {
    categories,
    saveNote,
    saveLetter,
    saveResource,
    saveBucketItem,
    saveEvent,
    addCategory,
  } = useData()
  const { notify } = useToast()

  const [tab, setTab] = useState<QuickAddKind>(initialKind)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [url, setUrl] = useState('')
  const [tagsRaw, setTagsRaw] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [resourceSection, setResourceSection] = useState<ResourceSection>('study')
  const [letterType, setLetterType] = useState<LetterType>('to_partner')
  const [visibility, setVisibility] = useState<LetterVisibility>('shared')
  const [priority, setPriority] = useState<BucketPriority>('medium')
  const [eventType, setEventType] = useState<EventType>('event')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [location, setLocation] = useState('')
  const [recurring, setRecurring] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      setError('Please add a title ♡')
      return
    }
    setBusy(true)
    setError('')
    try {
      if (tab === 'note') {
        await saveNote({
          space: 'notes',
          title: title.trim(),
          content: body.trim(),
          category_id: categoryId || null,
          paper_style: 'cream',
          is_pinned: false,
          tags: parseTagsInput(tagsRaw),
        })
        notify('Note saved ♡')
      } else if (tab === 'letter') {
        const html = body
          .trim()
          .split(/\n{2,}/)
          .map((p) => `<p>${p.replace(/\n/g, '<br/>')}</p>`)
          .join('')
        await saveLetter({
          title: title.trim(),
          body_html: html || `<p>${body.trim()}</p>`,
          body_text: body.trim(),
          letter_type: letterType,
          visibility,
          envelope_color: visibility === 'private' ? 'cream' : 'blush',
          wax_seal: 'rose',
          written_date: date,
          tags: parseTagsInput(tagsRaw),
        })
        notify(visibility === 'private' ? 'Private letter tucked away safely 🔒' : 'Letter sealed ♡')
      } else if (tab === 'resource') {
        if (url.trim() && !isValidHttpUrl(url)) {
          setError('Please enter a valid URL.')
          setBusy(false)
          return
        }
        const normalized = url.trim() ? normalizeUrl(url) : null
        await saveResource({
          section: resourceSection,
          title: title.trim(),
          url: normalized,
          resource_type: resourceSection === 'drive' ? 'drive' : 'website',
          description: body.trim(),
          category_id: categoryId || null,
          drive_file_id: extractGoogleDriveId(normalized),
          attachment_path: null,
          attachment_name: null,
          attachment_size: null,
          thumbnail_url: null,
          tags: parseTagsInput(tagsRaw),
        })
        notify('Resource added ♡')
      } else if (tab === 'bucket') {
        await saveBucketItem({
          title: title.trim(),
          description: body.trim(),
          category_id: categoryId || null,
          target_date: date || null,
          priority,
          image_url: null,
          image_path: null,
          is_completed: false,
          completed_at: null,
          completed_by: null,
        })
        notify('Added to Our Bucket List ✨')
      } else {
        const meta = EVENT_TYPES.find((ev) => ev.value === eventType)
        await saveEvent({
          title: title.trim(),
          description: body.trim(),
          event_type: eventType,
          event_date: date,
          end_date: null,
          event_time: null,
          is_all_day: true,
          is_recurring_yearly: recurring,
          location: location.trim(),
          color: meta?.color || 'rose',
          reminder_days_before: 3,
        })
        notify('Saved to our calendar 📅')
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id)
              setCategoryId('')
              setError('')
            }}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition',
              tab === t.id
                ? 'border-[#b86f76] bg-[#c98289] text-white shadow-sm'
                : 'border-[#e6d9c7] bg-[#fdf8f1] text-[#6d5e57] hover:bg-[#f4dfde]',
            )}
          >
            <span>{t.emoji}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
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
            placeholder={
              tab === 'note'
                ? 'Movie idea, song, reminder, random thought...'
                : tab === 'letter'
                  ? 'A title for this letter...'
                  : tab === 'resource'
                    ? 'Name of the website or Drive file...'
                    : tab === 'bucket'
                      ? 'Something we dream of doing...'
                      : 'Event or special date...'
            }
            className="scrap-input"
            required
            autoFocus
          />
        </div>

        {tab === 'resource' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Section
              </label>
              <select
                value={resourceSection}
                onChange={(e) => {
                  setResourceSection(e.target.value as ResourceSection)
                  setCategoryId('')
                }}
                className="scrap-input"
              >
                <option value="study">📚 Study Corner</option>
                <option value="reading">📖 Reading Corner</option>
                <option value="websites">🌐 Websites & Resources</option>
                <option value="drive">☁️ Google Drive</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Link URL
              </label>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="scrap-input"
              />
            </div>
          </div>
        )}

        {(tab === 'note' || tab === 'resource' || tab === 'bucket') && (
          <SectionCategorySelect
            section={tab === 'note' ? 'notes' : tab === 'bucket' ? 'bucket' : resourceSection}
            categories={categories}
            value={categoryId}
            onChange={setCategoryId}
            onQuickCreate={async (name) => {
              const sec = tab === 'note' ? 'notes' : tab === 'bucket' ? 'bucket' : resourceSection
              const created = await addCategory(sec, name, '📌', 'rose')
              setCategoryId(created.id)
            }}
          />
        )}

        {tab === 'letter' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Type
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
                Visibility
              </label>
              <div className="flex gap-2">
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
                  <Globe className="h-3.5 w-3.5" />
                  Shared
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
                  <Lock className="h-3.5 w-3.5" />
                  Private
                </button>
              </div>
            </div>
          </div>
        )}

        {(tab === 'bucket' || tab === 'event') && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                {tab === 'bucket' ? 'Target Date (optional)' : 'Date *'}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="scrap-input"
                required={tab === 'event'}
              />
            </div>
            {tab === 'bucket' ? (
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
            ) : (
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                  Event Type
                </label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value as EventType)}
                  className="scrap-input"
                >
                  {EVENT_TYPES.map((ev) => (
                    <option key={ev.value} value={ev.value}>
                      {ev.icon} {ev.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {tab === 'event' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (optional)"
              className="scrap-input flex-1"
            />
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#6d5e57]">
              <input
                type="checkbox"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
                className="h-4 w-4 accent-[#c98289]"
              />
              Repeats yearly
            </label>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
            {tab === 'letter' ? 'Words' : 'Description / Details'}
          </label>
          <textarea
            rows={tab === 'note' || tab === 'letter' ? 4 : 2}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={
              tab === 'letter'
                ? 'Write a quick note from the heart (you can use the rich editor in Letters too)...'
                : 'Add any extra details...'
            }
            className="scrap-input resize-none"
          />
        </div>

        {(tab === 'note' || tab === 'letter' || tab === 'resource') && (
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
              Tags (optional, comma separated)
            </label>
            <input
              type="text"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="cozy, important, weekend..."
              className="scrap-input"
            />
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-1">
          <SoftButton onClick={onClose}>Cancel</SoftButton>
          <PrimaryButton type="submit" disabled={busy}>
            {busy ? 'Saving...' : 'Save ♡'}
          </PrimaryButton>
        </div>
      </form>
    </>
  )
}

export function QuickAddModal() {
  const { quickAddOpen, quickAddKind, closeQuickAdd } = useData()
  return (
    <Modal
      open={quickAddOpen}
      onClose={closeQuickAdd}
      title="Quick Add +"
      subtitle="Capture anything worth keeping in seconds ♡"
      maxWidth="max-w-lg"
    >
      {quickAddOpen && <QuickAddInner key={quickAddKind} initialKind={quickAddKind} onClose={closeQuickAdd} />}
    </Modal>
  )
}
