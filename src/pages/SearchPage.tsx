import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowUpRight, Lock, Search } from 'lucide-react'
import { useData } from '../contexts/DataContext'
import type { ColorTone } from '../types'
import { formatNiceDate, stripHtml } from '../lib/utils'
import { Badge, EmptyState, SectionHeader } from '../components/ui'
import { AuthorPill } from '../components/AuthorPill'

interface SearchHit {
  id: string
  title: string
  excerpt: string
  kind: string
  emoji: string
  tone: ColorTone
  href: string
  date: string
  authorId: string
  isPrivate?: boolean
}

export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') || ''
  const { notes, letters, resources, bucketItems, calendarEvents, getCategory } = useData()

  const hits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const out: SearchHit[] = []

    for (const n of notes) {
      const catName = getCategory(n.category_id)?.name || ''
      const hay = `${n.title} ${n.content} ${n.tags.join(' ')} ${catName}`.toLowerCase()
      if (hay.includes(q)) {
        out.push({
          id: `n-${n.id}`,
          title: n.title,
          excerpt: n.content.slice(0, 150),
          kind: n.space === 'random' ? 'Random Stuff' : 'Notes',
          emoji: n.space === 'random' ? '🧺' : '📝',
          tone: 'rose',
          href: n.space === 'random' ? '/random' : '/notes',
          date: n.updated_at || n.created_at,
          authorId: n.created_by,
        })
      }
    }
    for (const l of letters) {
      const text = l.body_text || stripHtml(l.body_html)
      const hay = `${l.title} ${text} ${l.tags.join(' ')}`.toLowerCase()
      if (hay.includes(q)) {
        out.push({
          id: `l-${l.id}`,
          title: l.title,
          excerpt: text.slice(0, 150),
          kind: 'Letters',
          emoji: '💌',
          tone: 'lavender',
          href: '/letters',
          date: l.written_date,
          authorId: l.created_by,
          isPrivate: l.visibility === 'private',
        })
      }
    }
    for (const r of resources) {
      const catName = getCategory(r.category_id)?.name || ''
      const hay = `${r.title} ${r.description} ${r.url || ''} ${r.tags.join(' ')} ${catName}`.toLowerCase()
      if (hay.includes(q)) {
        out.push({
          id: `r-${r.id}`,
          title: r.title,
          excerpt: r.description || r.url || '',
          kind:
            r.section === 'study'
              ? 'Study Corner'
              : r.section === 'reading'
                ? 'Reading Corner'
                : r.section === 'drive'
                  ? 'Google Drive'
                  : 'Websites',
          emoji: r.section === 'drive' ? '☁️' : r.section === 'study' ? '📚' : r.section === 'reading' ? '📖' : '🌐',
          tone: r.section === 'study' ? 'sage' : 'sky',
          href: `/${r.section}`,
          date: r.created_at,
          authorId: r.created_by,
        })
      }
    }
    for (const b of bucketItems) {
      const hay = `${b.title} ${b.description} ${getCategory(b.category_id)?.name || ''}`.toLowerCase()
      if (hay.includes(q)) {
        out.push({
          id: `b-${b.id}`,
          title: b.title,
          excerpt: b.description || (b.is_completed ? 'Completed!' : 'Bucket list dream'),
          kind: 'Bucket List',
          emoji: '✨',
          tone: 'honey',
          href: '/bucket-list',
          date: b.created_at,
          authorId: b.created_by,
        })
      }
    }
    for (const e of calendarEvents) {
      const hay = `${e.title} ${e.description} ${e.location} ${e.event_type}`.toLowerCase()
      if (hay.includes(q)) {
        out.push({
          id: `e-${e.id}`,
          title: e.title,
          excerpt: e.description || e.location || '',
          kind: 'Calendar',
          emoji: '📅',
          tone: e.color,
          href: '/calendar',
          date: e.event_date,
          authorId: e.created_by,
        })
      }
    }
    return out
  }, [query, notes, letters, resources, bucketItems, calendarEvents, getCategory])

  return (
    <div>
      <SectionHeader
        emoji="🔍"
        title="Global Search"
        subtitle="Find any note, letter, quote, study link, Drive folder, bucket-list dream, or special date."
        accentTone="sky"
      />

      <div className="relative mb-6 max-w-2xl">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#9b897f]" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })
          }}
          placeholder="Type a word, tag, title, movie, book, or URL..."
          className="scrap-input rounded-full py-3.5 pl-11 pr-5 text-[15px]"
          autoFocus
        />
      </div>

      {!query.trim() ? (
        <EmptyState
          emoji="🔎"
          title="Search across Our Little World"
          description="Try searching for a movie name, DSA topic, quote, tag, or friend's birthday."
        />
      ) : hits.length === 0 ? (
        <EmptyState
          emoji="🌙"
          title={`No matches for "${query}"`}
          description="Try a shorter keyword or check another spelling."
        />
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#8c786e]">
            Found {hits.length} {hits.length === 1 ? 'memory' : 'memories'}
          </p>
          <div className="grid gap-3.5 sm:grid-cols-2">
            {hits.map((h) => (
              <Link
                key={h.id}
                to={h.href}
                className="scrap-card scrap-card-interactive block p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Badge tone={h.tone}>
                      {h.emoji} {h.kind}
                    </Badge>
                    {h.isPrivate && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#f4dfde] px-2 py-0.5 text-[10px] font-bold text-[#8a454c]">
                        <Lock className="h-2.5 w-2.5" /> Private
                      </span>
                    )}
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[#9b897f]" />
                </div>
                <h3 className="mt-2.5 font-serif-warm text-lg font-semibold text-[#4a3f3a]">
                  {h.title}
                </h3>
                {h.excerpt && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6b5c54]">
                    {h.excerpt}
                  </p>
                )}
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <AuthorPill authorId={h.authorId} prefix="by" />
                  <span className="text-[11px] text-[#9b897f]">{formatNiceDate(h.date)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
