import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { Lock } from 'lucide-react'
import { useData } from '../contexts/DataContext'
import type { FavouriteItemType, TimelineEntry } from '../types'
import { TONE_STYLES } from '../lib/defaults'
import { cn, formatNiceDate, stripHtml } from '../lib/utils'
import { Badge, EmptyState, SectionHeader } from '../components/ui'
import { AuthorPill } from '../components/AuthorPill'

const KIND_FILTERS: { id: 'all' | FavouriteItemType; label: string; emoji: string }[] = [
  { id: 'all', label: 'Everything', emoji: '✨' },
  { id: 'note', label: 'Notes & Random', emoji: '📝' },
  { id: 'letter', label: 'Letters', emoji: '💌' },
  { id: 'resource', label: 'Resources', emoji: '🔗' },
  { id: 'bucket_item', label: 'Bucket List', emoji: '🗺️' },
  { id: 'calendar_event', label: 'Dates', emoji: '📅' },
]

export function TimelinePage() {
  const { notes, letters, resources, bucketItems, calendarEvents } = useData()
  const [filter, setFilter] = useState<'all' | FavouriteItemType>('all')

  const entries = useMemo<TimelineEntry[]>(() => {
    const list: TimelineEntry[] = []

    for (const n of notes) {
      list.push({
        id: `n-${n.id}`,
        kind: 'note',
        title: n.title,
        subtitle: n.content.slice(0, 140) || 'A note saved in our scrapbook',
        date: n.created_at,
        icon: n.space === 'random' ? '🧺' : '📝',
        tone: n.space === 'random' ? 'honey' : 'rose',
        href: n.space === 'random' ? '/random' : '/notes',
        authorId: n.created_by,
        badge: n.space === 'random' ? 'Random Stuff' : 'Note',
      })
    }
    for (const l of letters) {
      list.push({
        id: `l-${l.id}`,
        kind: 'letter',
        title: l.title,
        subtitle: (l.body_text || stripHtml(l.body_html)).slice(0, 140) || 'A written letter',
        date: `${l.written_date}T12:00:00Z`,
        icon: '💌',
        tone: 'lavender',
        href: '/letters',
        authorId: l.created_by,
        isPrivate: l.visibility === 'private',
        badge: l.visibility === 'private' ? 'Private Letter' : 'Letter',
      })
    }
    for (const r of resources) {
      list.push({
        id: `r-${r.id}`,
        kind: 'resource',
        title: r.title,
        subtitle: r.description || r.url || 'Saved resource',
        date: r.created_at,
        icon: r.section === 'study' ? '📚' : r.section === 'reading' ? '📖' : r.section === 'drive' ? '☁️' : '🌐',
        tone: r.section === 'study' ? 'sage' : r.section === 'drive' ? 'sky' : 'beige',
        href: `/${r.section}`,
        authorId: r.created_by,
        badge:
          r.section === 'study'
            ? 'Study Corner'
            : r.section === 'reading'
              ? 'Reading Corner'
              : r.section === 'drive'
                ? 'Google Drive'
                : 'Website',
      })
    }
    for (const b of bucketItems) {
      list.push({
        id: `b-${b.id}`,
        kind: 'bucket_item',
        title: b.title,
        subtitle: b.is_completed ? 'Checked off together! 🎉' : b.description || 'Added to our bucket list',
        date: b.completed_at || b.created_at,
        icon: b.is_completed ? '🎉' : '✨',
        tone: 'sage',
        href: '/bucket-list',
        authorId: b.created_by,
        badge: b.is_completed ? 'Completed Dream' : 'Bucket List',
      })
    }
    for (const ev of calendarEvents) {
      list.push({
        id: `e-${ev.id}`,
        kind: 'calendar_event',
        title: ev.title,
        subtitle: ev.description || ev.location || 'Important calendar date',
        date: `${ev.event_date}T12:00:00Z`,
        icon: '📅',
        tone: ev.color,
        href: '/calendar',
        authorId: ev.created_by,
        badge: 'Calendar Date',
      })
    }

    return list
      .filter((item) => filter === 'all' || item.kind === filter)
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [notes, letters, resources, bucketItems, calendarEvents, filter])

  // Group by Month Year
  const grouped = useMemo(() => {
    const map = new Map<string, TimelineEntry[]>()
    for (const entry of entries) {
      let label = 'Earlier'
      try {
        label = format(parseISO(entry.date), 'MMMM yyyy')
      } catch {
        label = 'Earlier'
      }
      const list = map.get(label) || []
      list.push(entry)
      map.set(label, list)
    }
    return Array.from(map.entries())
  }, [entries])

  return (
    <div>
      <SectionHeader
        emoji="🕰️"
        title="Timeline"
        subtitle="Every note, letter, saved gem, bucket-list dream, and special date arranged chronologically."
        accentTone="beige"
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {KIND_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-bold transition',
              filter === f.id
                ? 'border-[#b86f76] bg-[#c98289] text-white shadow-sm'
                : 'border-[#e6d9c7] bg-[#fffcf7] text-[#6d5e57] hover:bg-[#f4dfde]',
            )}
          >
            {f.emoji} {f.label}
          </button>
        ))}
      </div>

      {grouped.length === 0 ? (
        <EmptyState
          emoji="🕰️"
          title="Our timeline is just beginning"
          description="As you add notes, letters, bucket-list dreams, and dates, they will unfold here chapter by chapter."
        />
      ) : (
        <div className="space-y-8">
          {grouped.map(([monthLabel, list]) => (
            <section key={monthLabel}>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#e3d2bc] bg-[#f7efe3] px-4 py-1 font-hand text-2xl font-bold text-[#5c4c43]">
                <span>🌸</span> {monthLabel}
              </div>
              <div className="relative ml-4 space-y-4 border-l-2 border-dashed border-[#dcc9b3] pl-6">
                {list.map((item) => {
                  const s = TONE_STYLES[item.tone]
                  return (
                    <Link
                      key={item.id}
                      to={item.href}
                      className="scrap-card scrap-card-interactive relative block p-4 sm:p-5"
                    >
                      <span
                        className={cn(
                          'absolute -left-[35px] top-5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#fffcf7] text-xs shadow-sm',
                          s.bg,
                        )}
                      >
                        {item.icon}
                      </span>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={item.tone}>{item.badge}</Badge>
                          {item.isPrivate && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#f4dfde] px-2 py-0.5 text-[10.5px] font-bold text-[#8a454c]">
                              <Lock className="h-2.5 w-2.5" /> Private
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <AuthorPill authorId={item.authorId} prefix="by" />
                          <span className="text-[11px] font-medium text-[#9b897f]">
                            {formatNiceDate(item.date)}
                          </span>
                        </div>
                      </div>
                      <h3 className="mt-2 font-serif-warm text-lg font-semibold text-[#4a3f3a]">
                        {item.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6b5c54]">
                        {item.subtitle}
                      </p>
                    </Link>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
