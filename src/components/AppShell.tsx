import { useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  CalendarDays,
  CheckSquare,
  Clock,
  Cloud,
  Feather,
  Globe,
  GraduationCap,
  Heart,
  Home,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Shuffle,
  Sparkles,
  StickyNote,
  X,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useData } from '../contexts/DataContext'
import { cn } from '../lib/utils'
import { BrandMark, LeafSprig } from './Doodles'
import { QuickAddModal } from './QuickAddModal'
import { RandomMemoryModal } from './RandomMemoryModal'

interface NavItem {
  to: string
  label: string
  icon: typeof Home
  count?: number
  group: 'main' | 'keep' | 'more'
}

export function AppShell({ children }: { children: ReactNode }) {
  const { profile, profiles, logout, isLocalPreview, switchPreviewPartner } = useAuth()
  const {
    resources,
    notes,
    letters,
    bucketItems,
    calendarEvents,
    favourites,
    openQuickAdd,
    setRandomMemoryOpen,
    error: dataError,
    refresh: refreshData,
  } = useData()
  const navigate = useNavigate()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  const navItems: NavItem[] = [
    { to: '/', label: 'Home', icon: Home, group: 'main' },
    { to: '/notes', label: 'Notes', icon: StickyNote, count: notes.filter((n) => n.space === 'notes').length, group: 'main' },
    { to: '/letters', label: 'Letters & Words', icon: Feather, count: letters.length, group: 'main' },
    { to: '/bucket-list', label: 'Bucket List', icon: CheckSquare, count: bucketItems.filter((b) => !b.is_completed).length, group: 'main' },
    { to: '/calendar', label: 'Calendar', icon: CalendarDays, count: calendarEvents.length, group: 'main' },
    { to: '/study', label: 'Study Corner', icon: GraduationCap, count: resources.filter((r) => r.section === 'study').length, group: 'keep' },
    { to: '/reading', label: 'Reading Corner', icon: BookOpen, count: resources.filter((r) => r.section === 'reading').length, group: 'keep' },
    { to: '/websites', label: 'Websites', icon: Globe, count: resources.filter((r) => r.section === 'websites').length, group: 'keep' },
    { to: '/drive', label: 'Google Drive', icon: Cloud, count: resources.filter((r) => r.section === 'drive').length, group: 'keep' },
    { to: '/random', label: 'Random Stuff', icon: Sparkles, count: notes.filter((n) => n.space === 'random').length, group: 'keep' },
    { to: '/favourites', label: 'Favourites', icon: Heart, count: favourites.length, group: 'more' },
    { to: '/timeline', label: 'Timeline', icon: Clock, group: 'more' },
    { to: '/settings', label: 'Settings', icon: Settings, group: 'more' },
  ]

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    const q = searchTerm.trim()
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search')
    setDrawerOpen(false)
  }

  function renderNavGroup(group: NavItem['group'], heading?: string) {
    const items = navItems.filter((i) => i.group === group)
    return (
      <div className="space-y-0.5">
        {heading && (
          <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-[#a39187]">
            {heading}
          </p>
        )}
        {items.map(({ to, label, icon: Icon, count }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              cn(
                'group flex items-center justify-between rounded-2xl px-3 py-2 text-[13.5px] font-semibold transition',
                isActive
                  ? 'bg-[#f4dfde] text-[#84454c] shadow-[inset_0_0_0_1px_rgba(217,155,155,0.45)]'
                  : 'text-[#62534b] hover:bg-[#efe4d3]/65 hover:text-[#4a3f3a]',
              )
            }
          >
            <span className="flex items-center gap-2.5 truncate">
              <Icon className="h-4 w-4 shrink-0 opacity-80" />
              <span className="truncate">{label}</span>
            </span>
            {typeof count === 'number' && count > 0 && (
              <span className="rounded-full bg-[#fffcf7]/90 px-2 py-0.5 text-[10.5px] font-bold text-[#8c786e]">
                {count}
              </span>
            )}
          </NavLink>
        ))}
      </div>
    )
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#faf2e6]/95 px-3.5 py-5">
      <div className="mb-4 flex items-center gap-2.5 px-1.5">
        <BrandMark size="sm" />
        <div className="min-w-0">
          <p className="truncate pr-1 font-hand text-[1.45rem] font-bold leading-none text-[#4a3f3a]">
            Our Little World
          </p>
          <p className="mt-0.5 text-[10.5px] font-semibold tracking-wide text-[#9a867b]">
            two people · one space ♡
          </p>
        </div>
      </div>

      <form onSubmit={handleSearchSubmit} className="relative mb-3 px-0.5">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9b897f]" />
        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search everything..."
          className="w-full rounded-full border border-[#e6d9c7] bg-[#fffdf9] py-2 pl-8 pr-3 text-xs text-[#4a3f3a] placeholder:text-[#a8988f] focus:border-[#d99b9b] focus:outline-none focus:ring-2 focus:ring-[#d99b9b]/25"
        />
      </form>

      <nav className="flex-1 overflow-y-auto pr-0.5">
        {renderNavGroup('main')}
        {renderNavGroup('keep', 'Collections')}
        {renderNavGroup('more', 'Scrapbook')}

        <div className="mt-3 px-1">
          <button
            type="button"
            onClick={() => {
              setRandomMemoryOpen(true)
              setDrawerOpen(false)
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#d9c1ab] bg-[#fffcf7]/80 px-3 py-2 text-xs font-bold text-[#755e52] transition hover:border-[#c98289] hover:bg-[#fdf2f1] hover:text-[#8e4b52]"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Random Memory
          </button>
        </div>
      </nav>

      {/* Bottom user profile card */}
      <div className="mt-4 rounded-2xl border border-[#e6d9c7] bg-[#fffcf7] p-2.5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f4dfde] text-lg">
            {profile?.avatar_emoji || '🌸'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-[#4a3f3a]">
              {profile?.display_name || 'You'}
            </p>
            <p className="truncate text-[10.5px] text-[#8f7e75]">
              {isLocalPreview ? 'Local preview' : 'Synced with Supabase'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            title="Log out"
            aria-label="Log out"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[#8c786e] transition hover:bg-[#f4dfde] hover:text-[#8e4b52]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
        {isLocalPreview && profiles.length >= 2 && (
          <div className="mt-2 flex gap-1 border-t border-[#f0e6d8] pt-2">
            {profiles.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => switchPreviewPartner(p.slot)}
                className={cn(
                  'flex-1 truncate rounded-lg px-2 py-1 text-[10px] font-bold transition',
                  p.id === profile?.id
                    ? 'bg-[#f4dfde] text-[#84454c]'
                    : 'bg-[#faf3e8] text-[#7f6e65] hover:bg-[#efe4d3]',
                )}
              >
                {p.avatar_emoji} {p.display_name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[258px] shrink-0 border-r border-[#e8dbca] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-[60] flex bg-[#3f312b]/35 backdrop-blur-[2px] lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false)
          }}
        >
          <div className="relative h-full w-[280px] max-w-[85vw] border-r border-[#e6d9c7] shadow-paper-lg">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-[#e6d9c7] bg-[#fffcf7] text-[#6d5e57]"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Header */}
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-[#e8dbca] bg-[#fdf8f1]/90 px-4 py-2.5 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#e6d9c7] bg-[#fffcf7] text-[#5b4d46]"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <NavLink to="/" className="font-hand text-2xl font-bold text-[#4a3f3a]">
              Our Little World ♡
            </NavLink>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRandomMemoryOpen(true)}
              aria-label="Random Memory"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#e6d9c7] bg-[#fffcf7] text-[#7f6e65]"
            >
              <Shuffle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/search')}
              aria-label="Global Search"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#e6d9c7] bg-[#fffcf7] text-[#7f6e65]"
            >
              <Search className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Honest Local Preview Mode Banner (only shown if Supabase isn't configured) */}
        {isLocalPreview && (
          <div className="border-b border-[#ebd6a5] bg-[#fcf4df]/90 px-4 py-2 text-center text-xs font-semibold text-[#755723]">
            <span>
              🌿 <strong>Local Preview Mode:</strong> Add your Supabase keys in{' '}
              <code className="rounded bg-white/70 px-1.5 py-0.5">.env.local</code> for real cloud
              sync, server-side auth & cross-device privacy.{' '}
            </span>
            <NavLink to="/settings" className="underline hover:text-[#4a3f3a]">
              Setup guide
            </NavLink>
          </div>
        )}

        {dataError && (
          <div className="flex flex-wrap items-center justify-center gap-3 border-b border-[#e6c2c0] bg-[#fdf2f1] px-4 py-2.5 text-center text-xs font-semibold text-[#8a454c]">
            <span>Couldn&apos;t sync with Supabase: {dataError}</span>
            <button
              type="button"
              onClick={() => void refreshData()}
              className="rounded-full border border-[#e6c2c0] bg-white px-3 py-0.5 text-[11px] font-bold hover:bg-[#f4dfde]"
            >
              Retry
            </button>
          </div>
        )}

        <main className="relative mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 sm:px-7 sm:pb-16 sm:pt-7">
          <LeafSprig className="pointer-events-none fixed right-6 top-6 -z-10 hidden h-10 w-16 text-[#9eb095]/30 xl:block" />
          <div className="animate-fade-up">{children}</div>
        </main>
      </div>

      {/* Persistent Floating Quick Add (+) Button */}
      <button
        type="button"
        onClick={() => openQuickAdd('note')}
        title="Quick Add (+)"
        aria-label="Quick Add"
        className="fixed bottom-20 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#fffcf7] bg-[#c98289] text-white shadow-[0_10px_26px_-6px_rgba(184,111,118,0.58)] transition hover:scale-105 hover:bg-[#b86f76] active:scale-95 lg:bottom-7 lg:right-7"
      >
        <Plus className="h-7 w-7 stroke-[2.5]" />
      </button>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Quick mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-[#e8dbca] bg-[#fffcf7]/95 px-2 py-1.5 backdrop-blur-md lg:hidden"
      >
        {[
          { to: '/', label: 'Home', icon: Home },
          { to: '/notes', label: 'Notes', icon: StickyNote },
          { to: '/letters', label: 'Letters', icon: Feather },
          { to: '/bucket-list', label: 'Bucket', icon: CheckSquare },
          { to: '/calendar', label: 'Dates', icon: CalendarDays },
        ].map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10.5px] font-bold transition',
                isActive ? 'text-[#b86f76]' : 'text-[#8c786e]',
              )
            }
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <QuickAddModal />
      <RandomMemoryModal />
    </div>
  )
}
