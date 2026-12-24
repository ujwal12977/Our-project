import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import {
  ArrowRight,
  CalendarDays,
  Heart,
  Plus,
  Search,
  Shuffle,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import { EVENT_TYPES, TONE_STYLES } from '../lib/defaults'
import { cn, daysUntil, formatNiceDate, formatRelativeDate, getNextOccurrence, stripHtml } from '../lib/utils'
import { DaisyDoodle, LeafSprig } from '../components/Doodles'
import { PrimaryButton, SoftButton } from '../components/ui'
import { AuthorPill } from '../components/AuthorPill'

export function DashboardPage() {
  const { profile, isLocalPreview } = useAuth()
  const {
    resources,
    notes,
    letters,
    bucketItems,
    calendarEvents,
    favourites,
    openQuickAdd,
    setRandomMemoryOpen,
    getAuthorName,
    getCategory,
    loadSampleInPreview,
  } = useData()
  const { notify } = useToast()
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')

  const [todayFormatted] = useState(() => format(new Date(), 'EEEE, MMMM d, yyyy'))

  const totalItems =
    resources.length + notes.length + letters.length + bucketItems.length + calendarEvents.length

  // Recently added across all sections
  const recentItems = useMemo(() => {
    const items: {
      id: string
      title: string
      subtitle: string
      kind: string
      emoji: string
      date: string
      href: string
      authorId: string
      tone: 'rose' | 'sage' | 'honey' | 'lavender' | 'sky' | 'beige'
    }[] = []

    for (const n of notes) {
      items.push({
        id: `n-${n.id}`,
        title: n.title,
        subtitle: n.content.slice(0, 80) || getCategory(n.category_id)?.name || 'Note',
        kind: n.space === 'random' ? 'Random Stuff' : 'Note',
        emoji: n.space === 'random' ? '🧺' : '📝',
        date: n.updated_at || n.created_at,
        href: n.space === 'random' ? '/random' : '/notes',
        authorId: n.created_by,
        tone: n.space === 'random' ? 'honey' : 'rose',
      })
    }
    for (const l of letters) {
      items.push({
        id: `l-${l.id}`,
        title: l.title,
        subtitle: (l.body_text || stripHtml(l.body_html)).slice(0, 80) || 'A letter',
        kind: l.visibility === 'private' ? 'Private Letter' : 'Letter',
        emoji: '💌',
        date: l.created_at,
        href: '/letters',
        authorId: l.created_by,
        tone: 'lavender',
      })
    }
    for (const r of resources) {
      items.push({
        id: `r-${r.id}`,
        title: r.title,
        subtitle: r.description.slice(0, 80) || r.url || 'Saved resource',
        kind:
          r.section === 'study'
            ? 'Study'
            : r.section === 'reading'
              ? 'Reading'
              : r.section === 'drive'
                ? 'Drive'
                : 'Website',
        emoji: r.section === 'study' ? '📚' : r.section === 'reading' ? '📖' : r.section === 'drive' ? '☁️' : '🌐',
        date: r.created_at,
        href: `/${r.section}`,
        authorId: r.created_by,
        tone: r.section === 'study' ? 'sage' : r.section === 'drive' ? 'sky' : 'beige',
      })
    }
    for (const b of bucketItems) {
      items.push({
        id: `b-${b.id}`,
        title: b.title,
        subtitle: b.is_completed ? 'Completed together! ✨' : b.description.slice(0, 80) || 'Bucket list dream',
        kind: 'Bucket List',
        emoji: b.is_completed ? '🎉' : '✨',
        date: b.updated_at || b.created_at,
        href: '/bucket-list',
        authorId: b.created_by,
        tone: 'sage',
      })
    }

    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6)
  }, [notes, letters, resources, bucketItems, getCategory])

  // Favourites resolved
  const favCards = useMemo(() => {
    const out: { id: string; title: string; kind: string; emoji: string; href: string }[] = []
    for (const f of favourites) {
      if (f.item_type === 'note') {
        const n = notes.find((x) => x.id === f.item_id)
        if (n) out.push({ id: f.id, title: n.title, kind: n.space === 'random' ? 'Random' : 'Note', emoji: '📝', href: n.space === 'random' ? '/random' : '/notes' })
      } else if (f.item_type === 'letter') {
        const l = letters.find((x) => x.id === f.item_id)
        if (l) out.push({ id: f.id, title: l.title, kind: 'Letter', emoji: '💌', href: '/letters' })
      } else if (f.item_type === 'resource') {
        const r = resources.find((x) => x.id === f.item_id)
        if (r) out.push({ id: f.id, title: r.title, kind: r.section, emoji: r.section === 'drive' ? '☁️' : '🔗', href: `/${r.section}` })
      } else if (f.item_type === 'bucket_item') {
        const b = bucketItems.find((x) => x.id === f.item_id)
        if (b) out.push({ id: f.id, title: b.title, kind: 'Bucket List', emoji: '✨', href: '/bucket-list' })
      } else if (f.item_type === 'calendar_event') {
        const e = calendarEvents.find((x) => x.id === f.item_id)
        if (e) out.push({ id: f.id, title: e.title, kind: 'Date', emoji: '📅', href: '/calendar' })
      }
    }
    return out.slice(0, 5)
  }, [favourites, notes, letters, resources, bucketItems, calendarEvents])

  // Upcoming dates
  const upcomingEvents = useMemo(() => {
    return calendarEvents
      .map((ev) => {
        const next = getNextOccurrence(ev.event_date, ev.is_recurring_yearly)
        return { event: ev, nextDate: next, days: daysUntil(next) }
      })
      .filter((x) => x.days >= 0)
      .sort((a, b) => a.days - b.days)
      .slice(0, 4)
  }, [calendarEvents])

  const completedBucket = bucketItems.filter((b) => b.is_completed).length

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    navigate(searchTerm.trim() ? `/search?q=${encodeURIComponent(searchTerm.trim())}` : '/search')
  }

  return (
    <div className="space-y-7">
      {/* Cozy Hero Greeting */}
      <section className="scrap-card relative overflow-hidden bg-gradient-to-br from-[#fffcf7] via-[#fdf4ef] to-[#f6e8e4] px-6 py-7 sm:px-9 sm:py-9">
        <span
          className="washi-tape washi-rose pointer-events-none absolute -top-2 left-10 w-24 -rotate-3"
          aria-hidden="true"
        />
        <span
          className="washi-tape washi-sage pointer-events-none absolute -top-2 right-12 w-20 rotate-3"
          aria-hidden="true"
        />
        <DaisyDoodle className="pointer-events-none absolute -bottom-5 right-8 h-24 w-24 text-[#d99b9b] opacity-30" />
        <LeafSprig className="pointer-events-none absolute right-24 top-6 hidden h-10 w-16 text-[#8ba082]/45 sm:block" />

        <div className="relative flex flex-col gap-5">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-[#e6d9c7] bg-[#fffcf7]/90 px-3 py-1 text-xs font-bold text-[#7f6e65]">
              <CalendarDays className="h-3.5 w-3.5 text-[#c98289]" />
              {todayFormatted}
            </p>
            <h1 className="mt-3 font-hand text-4xl font-bold leading-[1.05] text-[#4a3f3a] sm:text-6xl">
              Welcome to Our Little World ♡
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#6f5f57] sm:text-[15px]">
              Hi {profile?.avatar_emoji} <strong>{profile?.display_name || 'friend'}</strong> — one
              cozy corner for our study links, notes, letters, bucket list, and every small thing
              worth keeping.
            </p>
          </div>

          <form onSubmit={handleSearch} className="relative max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9b897f]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search notes, letters, study links, bucket list, dates..."
              className="w-full rounded-full border-[1.5px] border-[#e6d9c7] bg-[#fffdf9]/95 py-3 pl-11 pr-24 text-sm text-[#4a3f3a] shadow-sm placeholder:text-[#a8988f] focus:border-[#d99b9b] focus:outline-none focus:ring-3 focus:ring-[#d99b9b]/20"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-[#efe4d3] px-4 py-1.5 text-xs font-bold text-[#5b4d46] transition hover:bg-[#e3d2bc]"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2.5">
            <PrimaryButton onClick={() => openQuickAdd('note')}>
              <Plus className="h-4 w-4" />
              Quick Add
            </PrimaryButton>
            <SoftButton onClick={() => setRandomMemoryOpen(true)}>
              <Shuffle className="h-4 w-4 text-[#b86f76]" />
              Random Memory
            </SoftButton>
            <SoftButton onClick={() => navigate('/letters')}>
              💌 Write a Letter
            </SoftButton>
          </div>
        </div>
      </section>

      {/* Optional Sample Scrapbook helper when empty in Local Preview Mode */}
      {isLocalPreview && totalItems === 0 && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-[#d9b98c] bg-[#fdf6e7] px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-[#6e5225]">
              Your scrapbook starts fresh & empty ✨
            </p>
            <p className="text-xs text-[#876a38]">
              Start adding your own real notes above, or optionally load a few starter examples to
              preview the layout.
            </p>
          </div>
          <SoftButton
            onClick={() => {
              loadSampleInPreview()
              notify('Loaded sample scrapbook examples (local preview only)')
            }}
            className="shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#b88b3a]" />
            Load sample scrapbook
          </SoftButton>
        </div>
      )}

      {/* Cozy Corner Shortcuts */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { to: '/notes', emoji: '📝', label: 'Notes', count: notes.filter((n) => n.space === 'notes').length, tone: 'bg-[#fdf2f1] border-[#ecc9c7]' },
          { to: '/letters', emoji: '💌', label: 'Letters', count: letters.length, tone: 'bg-[#eee8f5] border-[#d6cbe6]' },
          { to: '/study', emoji: '📚', label: 'Study', count: resources.filter((r) => r.section === 'study').length, tone: 'bg-[#e4eae0] border-[#c8d4c1]' },
          { to: '/websites', emoji: '🌐', label: 'Websites', count: resources.filter((r) => r.section === 'websites').length, tone: 'bg-[#faf0d7] border-[#ead5a1]' },
          { to: '/bucket-list', emoji: '✨', label: 'Bucket List', count: bucketItems.length, sub: bucketItems.length ? `${completedBucket}/${bucketItems.length} done` : undefined, tone: 'bg-[#e4edf2] border-[#c5d7e2]' },
          { to: '/drive', emoji: '☁️', label: 'Drive', count: resources.filter((r) => r.section === 'drive').length, tone: 'bg-[#f5e2d7] border-[#e6c5b3]' },
        ].map((tile) => (
          <Link
            key={tile.to}
            to={tile.to}
            className={cn(
              'scrap-card-interactive flex flex-col justify-between rounded-2xl border p-3.5 shadow-sm transition',
              tile.tone,
            )}
          >
            <div className="flex items-start justify-between">
              <span className="text-2xl">{tile.emoji}</span>
              <span className="rounded-full bg-white/75 px-2 py-0.5 text-[11px] font-bold text-[#5b4d46]">
                {tile.count}
              </span>
            </div>
            <div className="mt-3">
              <p className="text-sm font-bold text-[#4a3f3a]">{tile.label}</p>
              {tile.sub && <p className="text-[11px] font-semibold text-[#75645b]">{tile.sub}</p>}
            </div>
          </Link>
        ))}
      </section>

      {/* Main Two-Column Scrapbook Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recently Added */}
        <section className="scrap-card p-5 sm:p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-hand text-3xl font-bold leading-none text-[#4a3f3a]">
                Recently Added
              </h2>
              <p className="mt-0.5 text-xs text-[#87766e]">The latest pages tucked into our scrapbook</p>
            </div>
            <Link
              to="/timeline"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#b86f76] hover:underline"
            >
              Timeline <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#e3d2bc] bg-[#fdf8f1] px-5 py-10 text-center">
              <p className="text-3xl">📓</p>
              <p className="mt-2 font-hand text-2xl font-bold text-[#4a3f3a]">Nothing added yet</p>
              <p className="mt-1 text-xs text-[#7f6e65]">
                Tap Quick Add to save your first note, letter, or study link.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {recentItems.map((item) => {
                const s = TONE_STYLES[item.tone]
                return (
                  <Link
                    key={item.id}
                    to={item.href}
                    className="group rounded-2xl border border-[#efe4d3] bg-[#fffdf9] p-4 transition hover:-translate-y-0.5 hover:border-[#e6c2c0] hover:shadow-paper"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold',
                          s.bg,
                          s.text,
                          s.border,
                        )}
                      >
                        {item.emoji} {item.kind}
                      </span>
                      <span className="text-[10.5px] text-[#9b897f]">
                        {formatRelativeDate(item.date)}
                      </span>
                    </div>
                    <h3 className="mt-2.5 line-clamp-1 font-serif-warm text-[15.5px] font-semibold text-[#4a3f3a] group-hover:text-[#9f545c]">
                      {item.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#7c6b63]">
                      {item.subtitle}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <AuthorPill authorId={item.authorId} prefix="by" />
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </section>

        {/* Right Column: Upcoming Dates & Favourites */}
        <div className="space-y-6">
          {/* Upcoming Dates */}
          <section className="scrap-card relative p-5">
            <span
              className="washi-tape washi-honey pointer-events-none absolute -top-2.5 right-6 w-16 rotate-3"
              aria-hidden="true"
            />
            <div className="mb-3.5 flex items-center justify-between">
              <h2 className="font-hand text-[1.75rem] font-bold leading-none text-[#4a3f3a]">
                Upcoming Dates
              </h2>
              <Link to="/calendar" className="text-xs font-bold text-[#b86f76] hover:underline">
                Calendar
              </Link>
            </div>
            {upcomingEvents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#e3d2bc] bg-[#fdf8f1] p-4 text-center text-xs text-[#7f6e65]">
                No upcoming dates saved yet.
                <button
                  type="button"
                  onClick={() => openQuickAdd('event')}
                  className="mt-1 block w-full font-bold text-[#b86f76] hover:underline"
                >
                  + Add a birthday or anniversary
                </button>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {upcomingEvents.map(({ event, nextDate, days }) => {
                  const meta = EVENT_TYPES.find((t) => t.value === event.event_type)
                  return (
                    <li
                      key={event.id}
                      className="flex items-start justify-between gap-2.5 rounded-xl border border-[#f0e6d8] bg-[#fffdf9] p-3"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="text-lg">{meta?.icon || '📅'}</span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#4a3f3a]">{event.title}</p>
                          <p className="text-[11px] text-[#8c786e]">
                            {formatNiceDate(nextDate.toISOString().slice(0, 10))}
                            {event.location ? ` · ${event.location}` : ''}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold',
                          days === 0
                            ? 'bg-[#f4dfde] text-[#8e4b52]'
                            : days <= 7
                              ? 'bg-[#faf0d7] text-[#8c6724]'
                              : 'bg-[#e4eae0] text-[#4c6044]',
                        )}
                      >
                        {days === 0 ? 'Today!' : days === 1 ? 'Tomorrow' : `${days}d`}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {/* Favourites */}
          <section className="scrap-card p-5">
            <div className="mb-3.5 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 font-hand text-[1.75rem] font-bold leading-none text-[#4a3f3a]">
                <Heart className="h-4.5 w-4.5 fill-[#d99b9b] text-[#c98289]" />
                Favourites
              </h2>
              <Link to="/favourites" className="text-xs font-bold text-[#b86f76] hover:underline">
                View all
              </Link>
            </div>
            {favCards.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#e3d2bc] bg-[#fdf8f1] p-4 text-center text-xs text-[#7f6e65]">
                Tap the little heart on any note, letter, or link to keep it close here ♡
              </p>
            ) : (
              <ul className="space-y-2">
                {favCards.map((fav) => (
                  <li key={fav.id}>
                    <Link
                      to={fav.href}
                      className="flex items-center gap-2.5 rounded-xl border border-[#f0e6d8] bg-[#fffdf9] px-3 py-2.5 text-xs transition hover:border-[#e6c2c0] hover:bg-[#fdf2f1]"
                    >
                      <span>{fav.emoji}</span>
                      <span className="min-w-0 flex-1 truncate font-bold text-[#4a3f3a]">
                        {fav.title}
                      </span>
                      <span className="shrink-0 capitalize text-[10.5px] text-[#9b897f]">
                        {fav.kind}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {letters.length > 0 && (
              <p className="mt-3 text-center text-[11px] text-[#9b897f]">
                Latest letter by {getAuthorName(letters[0].created_by)}
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
