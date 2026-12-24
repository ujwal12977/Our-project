import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Heart } from 'lucide-react'
import { useData } from '../contexts/DataContext'
import type { ColorTone, FavouriteItemType } from '../types'
import { cn, formatNiceDate, stripHtml } from '../lib/utils'
import { Badge, EmptyState, FavouriteButton, SectionHeader } from '../components/ui'
import { AuthorPill } from '../components/AuthorPill'

interface ResolvedFav {
  favId: string
  itemType: FavouriteItemType
  itemId: string
  title: string
  excerpt: string
  date: string
  badge: string
  emoji: string
  tone: ColorTone
  href: string
  authorId: string
}

export function FavouritesPage() {
  const {
    favourites,
    notes,
    letters,
    resources,
    bucketItems,
    calendarEvents,
    toggleFavourite,
  } = useData()

  const [filter, setFilter] = useState<'all' | FavouriteItemType>('all')

  const resolved = useMemo<ResolvedFav[]>(() => {
    const out: ResolvedFav[] = []
    for (const f of favourites) {
      if (f.item_type === 'note') {
        const n = notes.find((x) => x.id === f.item_id)
        if (n) {
          out.push({
            favId: f.id,
            itemType: 'note',
            itemId: n.id,
            title: n.title,
            excerpt: n.content.slice(0, 130),
            date: n.updated_at || n.created_at,
            badge: n.space === 'random' ? 'Random Stuff' : 'Note',
            emoji: n.space === 'random' ? '🧺' : '📝',
            tone: 'rose',
            href: n.space === 'random' ? '/random' : '/notes',
            authorId: n.created_by,
          })
        }
      } else if (f.item_type === 'letter') {
        const l = letters.find((x) => x.id === f.item_id)
        if (l) {
          out.push({
            favId: f.id,
            itemType: 'letter',
            itemId: l.id,
            title: l.title,
            excerpt: (l.body_text || stripHtml(l.body_html)).slice(0, 130),
            date: l.written_date,
            badge: l.visibility === 'private' ? 'Private Letter' : 'Letter',
            emoji: '💌',
            tone: 'lavender',
            href: '/letters',
            authorId: l.created_by,
          })
        }
      } else if (f.item_type === 'resource') {
        const r = resources.find((x) => x.id === f.item_id)
        if (r) {
          out.push({
            favId: f.id,
            itemType: 'resource',
            itemId: r.id,
            title: r.title,
            excerpt: r.description || r.url || '',
            date: r.created_at,
            badge:
              r.section === 'study'
                ? 'Study'
                : r.section === 'reading'
                  ? 'Reading'
                  : r.section === 'drive'
                    ? 'Google Drive'
                    : 'Website',
            emoji: r.section === 'drive' ? '☁️' : r.section === 'reading' ? '📖' : '🔗',
            tone: r.section === 'study' ? 'sage' : 'sky',
            href: `/${r.section}`,
            authorId: r.created_by,
          })
        }
      } else if (f.item_type === 'bucket_item') {
        const b = bucketItems.find((x) => x.id === f.item_id)
        if (b) {
          out.push({
            favId: f.id,
            itemType: 'bucket_item',
            itemId: b.id,
            title: b.title,
            excerpt: b.description || (b.is_completed ? 'Completed together! 🎉' : 'Dream on our list'),
            date: b.created_at,
            badge: 'Bucket List',
            emoji: '✨',
            tone: 'honey',
            href: '/bucket-list',
            authorId: b.created_by,
          })
        }
      } else if (f.item_type === 'calendar_event') {
        const e = calendarEvents.find((x) => x.id === f.item_id)
        if (e) {
          out.push({
            favId: f.id,
            itemType: 'calendar_event',
            itemId: e.id,
            title: e.title,
            excerpt: e.description || e.location || '',
            date: e.event_date,
            badge: 'Date',
            emoji: '📅',
            tone: e.color,
            href: '/calendar',
            authorId: e.created_by,
          })
        }
      }
    }
    return out.filter((x) => filter === 'all' || x.itemType === filter)
  }, [favourites, notes, letters, resources, bucketItems, calendarEvents, filter])

  return (
    <div>
      <SectionHeader
        emoji="💗"
        title="Favourites"
        subtitle="Everything we've bookmarked with a little heart across all corners of Our Little World."
        accentTone="rose"
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All Favourites' },
          { id: 'note', label: '📝 Notes' },
          { id: 'letter', label: '💌 Letters' },
          { id: 'resource', label: '🔗 Resources' },
          { id: 'bucket_item', label: '✨ Bucket List' },
          { id: 'calendar_event', label: '📅 Dates' },
        ].map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setFilter(p.id as typeof filter)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-bold transition',
              filter === p.id
                ? 'border-[#b86f76] bg-[#c98289] text-white shadow-sm'
                : 'border-[#e6d9c7] bg-[#fffcf7] text-[#6d5e57] hover:bg-[#f4dfde]',
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      {resolved.length === 0 ? (
        <EmptyState
          emoji="💗"
          title="No favourites tucked in yet"
          description="Tap the heart icon on any note, letter, website, Drive link, bucket-list dream, or date to gather it here."
          action={
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#c98289] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#b86f76]"
            >
              <Heart className="h-4 w-4" /> Back to Home
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resolved.map((item) => (
            <article
              key={item.favId}
              className="scrap-card scrap-card-interactive flex flex-col justify-between p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Badge tone={item.tone}>
                    {item.emoji} {item.badge}
                  </Badge>
                  <FavouriteButton
                    active
                    onClick={() => void toggleFavourite(item.itemType, item.itemId)}
                  />
                </div>
                <h3 className="mt-3 font-serif-warm text-lg font-semibold text-[#4a3f3a]">
                  {item.title}
                </h3>
                {item.excerpt && (
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#6b5c54]">
                    {item.excerpt}
                  </p>
                )}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e6d8] pt-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <AuthorPill authorId={item.authorId} prefix="by" />
                  <span className="text-[11px] text-[#9b897f]">{formatNiceDate(item.date)}</span>
                </div>
                <Link
                  to={item.href}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#b86f76] hover:underline"
                >
                  Open <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
