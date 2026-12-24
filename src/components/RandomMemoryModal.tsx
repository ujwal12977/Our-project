import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Shuffle, Sparkles } from 'lucide-react'
import { useData } from '../contexts/DataContext'
import { formatNiceDate, stripHtml } from '../lib/utils'
import { Modal, PrimaryButton, SoftButton } from './ui'
import { DaisyDoodle } from './Doodles'

interface MemoryCandidate {
  id: string
  kindLabel: string
  emoji: string
  title: string
  excerpt: string
  date: string
  author: string
  href: string
  tone: string
}

function RandomMemoryBody({
  candidates,
  onClose,
}: {
  candidates: MemoryCandidate[]
  onClose: () => void
}) {
  const navigate = useNavigate()
  const [pickedId, setPickedId] = useState<string | null>(() => {
    if (!candidates.length) return null
    return candidates[Math.floor(Math.random() * candidates.length)].id
  })

  function pickAnother(avoidId?: string | null) {
    if (!candidates.length) {
      setPickedId(null)
      return
    }
    const pool = candidates.length > 1 ? candidates.filter((c) => c.id !== avoidId) : candidates
    setPickedId(pool[Math.floor(Math.random() * pool.length)].id)
  }

  const current = candidates.find((c) => c.id === pickedId) || candidates[0] || null

  if (!current) {
    return (
      <div className="py-8 text-center">
        <p className="mb-2 text-4xl">🫙</p>
        <h3 className="font-hand text-2xl font-bold text-[#4a3f3a]">The memory jar is empty</h3>
        <p className="mt-1 text-sm text-[#7f6e65]">
          Save a note, letter, bucket-list dream, or favorite link and it will appear right here!
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="polaroid relative mx-auto -rotate-1 transition duration-300 hover:rotate-0">
        <span
          className="washi-tape washi-honey pointer-events-none absolute -top-3 left-1/2 w-20 -translate-x-1/2 rotate-2"
          aria-hidden="true"
        />
        <div className={`relative overflow-hidden rounded-lg border p-5 ${current.tone}`}>
          <DaisyDoodle className="pointer-events-none absolute -right-2 -top-2 h-12 w-12 text-[#d99b9b] opacity-40" />
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6d5e57]">
            <span>{current.emoji}</span>
            <span>{current.kindLabel}</span>
          </div>
          <h3 className="font-serif-warm text-xl font-semibold text-[#4a3f3a]">{current.title}</h3>
          {current.excerpt && (
            <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-[#5c4f49]">
              {current.excerpt}
              {current.excerpt.length >= 260 ? '…' : ''}
            </p>
          )}
          <div className="mt-4 flex items-center justify-between text-xs text-[#7f6e65]">
            <span>by {current.author}</span>
            <span>{formatNiceDate(current.date)}</span>
          </div>
        </div>
        <p className="mt-2.5 flex items-center justify-center gap-1 font-hand text-lg text-[#87766e]">
          <Sparkles className="h-3.5 w-3.5 text-[#d8a74c]" />
          Worth keeping forever
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <SoftButton onClick={() => pickAnother(current.id)}>
          <Shuffle className="h-4 w-4" />
          Pick another
        </SoftButton>
        <PrimaryButton
          onClick={() => {
            onClose()
            navigate(current.href)
          }}
        >
          Open section
          <ArrowRight className="h-4 w-4" />
        </PrimaryButton>
      </div>
    </div>
  )
}

export function RandomMemoryModal() {
  const {
    randomMemoryOpen,
    setRandomMemoryOpen,
    notes,
    letters,
    bucketItems,
    calendarEvents,
    resources,
    getAuthorName,
  } = useData()

  const candidates = useMemo<MemoryCandidate[]>(() => {
    const list: MemoryCandidate[] = []
    for (const n of notes) {
      list.push({
        id: `note-${n.id}`,
        kindLabel: n.space === 'random' ? 'Random Stuff' : 'Saved Note',
        emoji: n.space === 'random' ? '🧺' : '📝',
        title: n.title,
        excerpt: n.content.slice(0, 260),
        date: n.updated_at || n.created_at,
        author: getAuthorName(n.created_by),
        href: n.space === 'random' ? '/random' : '/notes',
        tone: 'bg-[#fdf2f1] border-[#ecc9c7]',
      })
    }
    for (const l of letters) {
      list.push({
        id: `letter-${l.id}`,
        kindLabel: l.visibility === 'private' ? 'Private Letter' : 'Letter',
        emoji: '💌',
        title: l.title,
        excerpt: (l.body_text || stripHtml(l.body_html)).slice(0, 260),
        date: l.written_date || l.created_at,
        author: getAuthorName(l.created_by),
        href: '/letters',
        tone: 'bg-[#faf0d7] border-[#ead5a1]',
      })
    }
    for (const b of bucketItems) {
      list.push({
        id: `bucket-${b.id}`,
        kindLabel: b.is_completed ? 'Completed Dream' : 'Bucket List Wish',
        emoji: b.is_completed ? '🎉' : '✨',
        title: b.title,
        excerpt:
          b.description ||
          (b.is_completed ? 'We crossed this one off together!' : 'Waiting for the right day.'),
        date: b.completed_at || b.target_date || b.created_at,
        author: getAuthorName(b.created_by),
        href: '/bucket-list',
        tone: 'bg-[#e4eae0] border-[#c8d4c1]',
      })
    }
    for (const e of calendarEvents) {
      list.push({
        id: `evt-${e.id}`,
        kindLabel: 'Calendar Date',
        emoji: '📅',
        title: e.title,
        excerpt: e.description || e.location || 'A date worth remembering.',
        date: e.event_date,
        author: getAuthorName(e.created_by),
        href: '/calendar',
        tone: 'bg-[#eee8f5] border-[#d6cbe6]',
      })
    }
    for (const r of resources) {
      list.push({
        id: `res-${r.id}`,
        kindLabel:
          r.section === 'study'
            ? 'Study Gem'
            : r.section === 'reading'
              ? 'Reading Pick'
              : r.section === 'drive'
                ? 'Drive Resource'
                : 'Saved Website',
        emoji: r.section === 'drive' ? '☁️' : r.section === 'reading' ? '📖' : '🌐',
        title: r.title,
        excerpt: r.description || r.url || 'A resource we wanted to keep close.',
        date: r.created_at,
        author: getAuthorName(r.created_by),
        href: `/${r.section}`,
        tone: 'bg-[#e4edf2] border-[#c5d7e2]',
      })
    }
    return list
  }, [notes, letters, bucketItems, calendarEvents, resources, getAuthorName])

  return (
    <Modal
      open={randomMemoryOpen}
      onClose={() => setRandomMemoryOpen(false)}
      title="A Random Memory ✨"
      subtitle="Reaching into our scrapbook jar for a little surprise..."
      maxWidth="max-w-md"
    >
      {randomMemoryOpen && (
        <RandomMemoryBody
          candidates={candidates}
          onClose={() => setRandomMemoryOpen(false)}
        />
      )}
    </Modal>
  )
}
