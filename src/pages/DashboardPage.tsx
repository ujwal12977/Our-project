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
import { EVENT_TYPES } from '../lib/defaults'
import { cn, daysUntil, formatNiceDate, getNextOccurrence } from '../lib/utils'
import { DaisyDoodle, LeafSprig } from '../components/Doodles'
import { PrimaryButton, SoftButton } from '../components/ui'

export function DashboardPage() {
  const { profile, isLocalPreview } = useAuth()
  const {
    resources,
    notes,
    bucketItems,
    calendarEvents,
    favourites,
    openQuickAdd,
    setRandomMemoryOpen,
    loadSampleInPreview,
  } = useData()
  const { notify } = useToast()
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  const [todayFormatted] = useState(() => format(new Date(), 'EEEE, MMMM d, yyyy'))

  const totalItems =
    resources.filter((r) => r.section === 'study' || r.section === 'websites').length +
    notes.length +
    bucketItems.length +
    calendarEvents.length

  const favCards = useMemo(() => {
    const out: { id: string; title: string; kind: string; emoji: string; href: string }[] = []
    for (const f of favourites) {
      if (f.item_type === 'note') {
        const n = notes.find((x) => x.id === f.item_id)
        if (n) out.push({ id: f.id, title: n.title, kind: n.space === 'random' ? 'Random' : 'Note', emoji: '📝', href: n.space === 'random' ? '/random' : '/notes' })
      } else if (f.item_type === 'resource') {
        const r = resources.find((x) => x.id === f.item_id)
        if (r && (r.section === 'study' || r.section === 'websites')) {
          out.push({ id: f.id, title: r.title, kind: r.section, emoji: r.section === 'study' ? '📚' : '🌐', href: `/${r.section}` })
        }
      } else if (f.item_type === 'bucket_item') {
        const b = bucketItems.find((x) => x.id === f.item_id)
        if (b) out.push({ id: f.id, title: b.title, kind: 'Bucket List', emoji: '✨', href: '/bucket-list' })
      } else if (f.item_type === 'calendar_event') {
        const e = calendarEvents.find((x) => x.id === f.item_id)
        if (e) out.push({ id: f.id, title: e.title, kind: 'Date', emoji: '📅', href: '/calendar' })
      }
    }
    return out.slice(0, 5)
  }, [favourites, notes, resources, bucketItems, calendarEvents])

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

  const shortcuts = [
    {
      to: '/notes',
      emoji: '📝',
      label: 'Notes',
      sub: 'Movies, songs, thoughts & reminders',
      count: notes.filter((n) => n.space === 'notes').length,
      tone: 'bg-[#fdf2f1] border-[#ecc9c7]',
    },
    {
      to: '/bucket-list',
      emoji: '✨',
      label: 'Bucket List',
      sub: bucketItems.length ? `${completedBucket}/${bucketItems.length} dreams checked off` : 'Dreams & checklists together',
      count: bucketItems.length,
      tone: 'bg-[#e4edf2] border-[#c5d7e2]',
    },
    {
      to: '/calendar',
      emoji: '📅',
      label: 'Calendar',
      sub: 'Birthdays, anniversaries & plans',
      count: calendarEvents.length,
      tone: 'bg-[#f5e2d7] border-[#e6c5b3]',
    },
    {
      to: '/study',
      emoji: '📚',
      label: 'Study Corner',
      sub: 'Quick-click study resources',
      count: resources.filter((r) => r.section === 'study').length,
      tone: 'bg-[#e4eae0] border-[#c8d4c1]',
    },
    {
      to: '/websites',
      emoji: '🌐',
      label: 'Websites',
      sub: 'Saved sites & handy tools',
      count: resources.filter((r) => r.section === 'websites').length,
      tone: 'bg-[#faf0d7] border-[#ead5a1]',
    },
    {
      to: '/random',
      emoji: '🧺',
      label: 'Random Stuff',
      sub: 'Inside jokes, quotes & lists',
      count: notes.filter((n) => n.space === 'random').length,
      tone: 'bg-[#eee8f5] border-[#d6cbe6]',
    },
    {
      to: '/favourites',
      emoji: '💗',
      label: 'Favourites',
      sub: 'Everything you hearted',
      count: favCards.length ? favourites.length : 0,
      tone: 'bg-[#fdf2f1] border-[#e6c2c0]',
    },
    {
      to: '/timeline',
      emoji: '🕰️',
      label: 'Timeline',
      sub: 'Our story in order',
      count: undefined,
      tone: 'bg-[#f6eee2] border-[#dfd0ba]',
    },
    {
      to: '/settings',
      emoji: '⚙️',
      label: 'Settings',
      sub: 'Profile, passcode & backups',
      count: undefined,
      tone: 'bg-[#f2f6ef] border-[#cbd8c4]',
    },
  ]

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
              cozy corner for our study links, notes, websites, bucket list, and every small thing
              worth keeping.
            </p>
          </div>

          <form onSubmit={handleSearch} className="relative max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9b897f]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search notes, study links, websites, bucket list, dates..."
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

      {/* Tab Shortcuts */}
      <section>
        <div className="mb-3.5 flex items-baseline justify-between">
          <h2 className="font-hand text-3xl font-bold leading-none text-[#4a3f3a]">
            Quick Shortcuts
          </h2>
          <p className="text-xs text-[#8c786e]">Jump right into any corner</p>
        </div>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
          {shortcuts.map((tile) => (
            <Link
              key={tile.to}
              to={tile.to}
              className={cn(
                'scrap-card-interactive group flex flex-col justify-between rounded-2xl border p-4 shadow-sm transition sm:p-5',
                tile.tone,
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-2xl sm:text-3xl">{tile.emoji}</span>
                {typeof tile.count === 'number' ? (
                  <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-[#5b4d46]">
                    {tile.count}
                  </span>
                ) : (
                  <ArrowRight className="h-4 w-4 text-[#8c786e] transition group-hover:translate-x-0.5 group-hover:text-[#4a3f3a]" />
                )}
              </div>
              <div className="mt-4">
                <p className="font-serif-warm text-lg font-semibold leading-tight text-[#4a3f3a]">
                  {tile.label}
                </p>
                <p className="mt-0.5 text-xs text-[#6f5f57]">{tile.sub}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Upcoming Dates & Favourites */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="scrap-card relative p-5 sm:p-6">
          <span
            className="washi-tape washi-honey pointer-events-none absolute -top-2.5 right-6 w-16 rotate-3"
            aria-hidden="true"
          />
          <div className="mb-3.5 flex items-center justify-between">
            <h2 className="font-hand text-[1.9rem] font-bold leading-none text-[#4a3f3a]">
              Upcoming Dates
            </h2>
            <Link to="/calendar" className="text-xs font-bold text-[#b86f76] hover:underline">
              Calendar
            </Link>
          </div>
          {upcomingEvents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#e3d2bc] bg-[#fdf8f1] p-5 text-center text-xs text-[#7f6e65]">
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

        <section className="scrap-card p-5 sm:p-6">
          <div className="mb-3.5 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 font-hand text-[1.9rem] font-bold leading-none text-[#4a3f3a]">
              <Heart className="h-4.5 w-4.5 fill-[#d99b9b] text-[#c98289]" />
              Favourites
            </h2>
            <Link to="/favourites" className="text-xs font-bold text-[#b86f76] hover:underline">
              View all
            </Link>
          </div>
          {favCards.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#e3d2bc] bg-[#fdf8f1] p-5 text-center text-xs text-[#7f6e65]">
              Tap the little heart on any note, link, or dream to keep it close here ♡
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
        </section>
      </div>
    </div>
  )
}
