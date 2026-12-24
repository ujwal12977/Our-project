import { useState } from 'react'
import { KeyRound, Lock, Mail, Sparkles } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { cn } from '../lib/utils'
import { BrandMark, DaisyDoodle, LeafSprig } from '../components/Doodles'

export function LoginPage() {
  const { loginWithPasscode, loginWithEmail, isLocalPreview, profiles } = useAuth()
  const [mode, setMode] = useState<'passcode' | 'email'>('passcode')
  const [slot, setSlot] = useState<1 | 2>(1)
  const [passcode, setPasscode] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const p1 = profiles.find((p) => p.slot === 1)
  const p2 = profiles.find((p) => p.slot === 2)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res =
        mode === 'passcode'
          ? await loginWithPasscode(passcode, slot)
          : await loginWithEmail(email, password)
      if (!res.ok) setError(res.error || 'Could not unlock. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      {/* Decorative scrapbook background elements */}
      <DaisyDoodle className="animate-float-slow pointer-events-none absolute left-[8%] top-[10%] h-16 w-16 text-[#e6c2c0] opacity-70" />
      <DaisyDoodle className="animate-float-slow pointer-events-none absolute bottom-[12%] right-[10%] h-20 w-20 text-[#c8d4c1] opacity-65 [animation-delay:1.5s]" />
      <LeafSprig className="pointer-events-none absolute bottom-[22%] left-[12%] hidden h-12 w-20 -rotate-12 text-[#9eb095]/50 md:block" />
      <div className="polaroid pointer-events-none absolute right-[7%] top-[15%] hidden w-36 rotate-6 opacity-80 lg:block">
        <div className="flex h-28 items-center justify-center rounded bg-[#f4dfde] text-4xl">💌</div>
        <p className="mt-1.5 text-center font-hand text-base text-[#7f6e65]">little notes</p>
      </div>
      <div className="polaroid pointer-events-none absolute bottom-[10%] left-[6%] hidden w-36 -rotate-6 opacity-80 lg:block">
        <div className="flex h-28 items-center justify-center rounded bg-[#e4eae0] text-4xl">📚</div>
        <p className="mt-1.5 text-center font-hand text-base text-[#7f6e65]">study gems</p>
      </div>

      {/* Main Login Scrapbook Card */}
      <div className="animate-pop-in relative w-full max-w-md rounded-[2rem] border border-[#e6d9c7] bg-[#fffcf7]/95 p-7 shadow-paper-lg sm:p-9">
        <span
          className="washi-tape washi-rose pointer-events-none absolute -top-3 left-1/2 w-28 -translate-x-1/2 -rotate-2"
          aria-hidden="true"
        />

        <div className="mb-6 flex flex-col items-center text-center">
          <BrandMark size="lg" />
          <h1 className="mt-4 font-hand text-5xl font-bold leading-none text-[#4a3f3a]">
            Our Little World ♡
          </h1>
          <p className="mt-2 text-sm text-[#7f6e65]">
            A quiet digital scrapbook for two. Enter to open our shared space.
          </p>
        </div>

        {isLocalPreview && (
          <div className="mb-4 rounded-2xl border border-[#ead5a1] bg-[#fcf4df] px-3.5 py-2.5 text-center text-xs leading-relaxed text-[#755723]">
            <strong>Local Preview Mode</strong> — Supabase env vars are not set yet. Use passcode{' '}
            <code className="rounded bg-white/80 px-1.5 py-0.5 font-bold">1120</code> to explore
            locally. Connect Supabase for real server-side auth & cross-device sync.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-[#e6c2c0] bg-[#fdf2f1] px-3.5 py-2.5 text-center text-xs font-semibold text-[#8a454c]">
              {error}
            </div>
          )}

          {mode === 'passcode' ? (
            <>
              <div>
                <p className="mb-2 text-center text-xs font-bold uppercase tracking-wider text-[#87766e]">
                  Who is visiting?
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSlot(1)}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-2xl border px-3 py-3 transition',
                      slot === 1
                        ? 'border-[#d99b9b] bg-[#f4dfde] text-[#7c3e45] shadow-sm'
                        : 'border-[#e6d9c7] bg-[#fdf8f1] text-[#6d5e57] hover:bg-[#efe4d3]/60',
                    )}
                  >
                    <span className="text-2xl">{p1?.avatar_emoji || '🌸'}</span>
                    <span className="text-xs font-bold">{p1?.display_name || 'Person 1'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlot(2)}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-2xl border px-3 py-3 transition',
                      slot === 2
                        ? 'border-[#a3b89a] bg-[#e4eae0] text-[#455a3d] shadow-sm'
                        : 'border-[#e6d9c7] bg-[#fdf8f1] text-[#6d5e57] hover:bg-[#efe4d3]/60',
                    )}
                  >
                    <span className="text-2xl">{p2?.avatar_emoji || '🌿'}</span>
                    <span className="text-xs font-bold">{p2?.display_name || 'Person 2'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#87766e]">
                  <KeyRound className="h-3.5 w-3.5" />
                  Shared Passcode
                </label>
                <input
                  type="password"
                  inputMode="text"
                  autoComplete="current-password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="• • • •"
                  className="scrap-input text-center text-lg font-bold tracking-[0.35em]"
                  required
                  autoFocus
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                  Email
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="scrap-input"
                  required
                  autoFocus
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                  Password
                </label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="scrap-input"
                  required
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#c98289] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#b86f76] active:scale-[0.98] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            {busy ? 'Unlocking...' : 'Unlock Our Little World ♡'}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-center">
          <button
            type="button"
            onClick={() => {
              setMode((m) => (m === 'passcode' ? 'email' : 'passcode'))
              setError('')
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#87766e] transition hover:text-[#b86f76]"
          >
            {mode === 'passcode' ? (
              <>
                <Mail className="h-3.5 w-3.5" />
                Sign in with email & password instead
              </>
            ) : (
              <>
                <KeyRound className="h-3.5 w-3.5" />
                Sign in with shared passcode instead
              </>
            )}
          </button>
        </div>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#a39187]">
          <Sparkles className="h-3 w-3 text-[#d8a74c]" />
          One little world. Two people. Everything worth keeping.
        </p>
      </div>
    </div>
  )
}
