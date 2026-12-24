import { useState } from 'react'
import {
  CheckCircle2,
  Database,
  Download,
  KeyRound,
  LogOut,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useData } from '../contexts/DataContext'
import { useToast } from '../contexts/ToastContext'
import { cn } from '../lib/utils'
import { ConfirmDialog, PrimaryButton, SectionHeader, SoftButton } from '../components/ui'

const AVATARS = ['🌸', '🌿', '🧸', '🌙', '☕', '🦋', '🍓', '🌻', '💌', '🎨', '🐰', '✨']

export function SettingsPage() {
  const { profile, isLocalPreview, updateMyProfile, changePasscode, logout } = useAuth()
  const { exportBackupJson, loadSampleInPreview, clearAllInPreview } = useData()
  const { notify } = useToast()

  const [displayName, setDisplayName] = useState(profile?.display_name || '')
  const [nickname, setNickname] = useState(profile?.nickname || '')
  const [avatarEmoji, setAvatarEmoji] = useState(profile?.avatar_emoji || '🌸')
  const [bio, setBio] = useState(profile?.bio || '')
  const [savingProfile, setSavingProfile] = useState(false)

  const [newPasscode, setNewPasscode] = useState('')
  const [savingPass, setSavingPass] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!displayName.trim()) return
    setSavingProfile(true)
    try {
      await updateMyProfile({
        display_name: displayName.trim(),
        nickname: nickname.trim() || null,
        avatar_emoji: avatarEmoji,
        bio: bio.trim() || null,
      })
      notify('Profile updated ♡')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update profile', 'error')
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleChangePasscode(e: React.FormEvent) {
    e.preventDefault()
    setSavingPass(true)
    try {
      const res = await changePasscode(newPasscode)
      if (res.ok) {
        setNewPasscode('')
        notify('Shared passcode updated securely 🔒')
      } else {
        notify(res.error || 'Could not update passcode', 'error')
      }
    } finally {
      setSavingPass(false)
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        emoji="⚙️"
        title="Settings & Setup"
        subtitle="Customize your profile, security passcode, backups, and Supabase connection."
        accentTone="beige"
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile Customization */}
        <section className="scrap-card p-5 sm:p-6">
          <h2 className="font-hand text-3xl font-bold text-[#4a3f3a]">Your Little Profile</h2>
          <p className="mb-4 text-xs text-[#87766e]">
            This name and sticker appear on your notes, letters, and timeline memories.
          </p>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Avatar sticker
              </label>
              <div className="flex flex-wrap gap-1.5">
                {AVATARS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setAvatarEmoji(em)}
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-xl border text-xl transition',
                      avatarEmoji === em
                        ? 'scale-105 border-[#b86f76] bg-[#f4dfde]'
                        : 'border-[#e6d9c7] bg-[#fffdf9] hover:bg-[#efe4d3]',
                    )}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                  Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="scrap-input"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                  Nickname (optional)
                </label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="scrap-input"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
                Tiny Bio
              </label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="A little line about you..."
                className="scrap-input"
              />
            </div>
            <PrimaryButton type="submit" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save profile ♡'}
            </PrimaryButton>
          </form>
        </section>

        {/* Security & Passcode */}
        <div className="space-y-6">
          <section className="scrap-card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-hand text-3xl font-bold text-[#4a3f3a]">
              <KeyRound className="h-5 w-5 text-[#c98289]" />
              Shared Passcode
            </h2>
            <p className="mb-4 text-xs text-[#87766e]">
              Initial passcode is <code className="rounded bg-[#f5ede2] px-1.5 py-0.5 font-bold">1120</code>.
              You can rotate it anytime — on Supabase mode it is hashed and stored strictly server-side.
            </p>
            <form onSubmit={handleChangePasscode} className="flex flex-wrap gap-2.5">
              <input
                type="password"
                value={newPasscode}
                onChange={(e) => setNewPasscode(e.target.value)}
                placeholder="New passcode (min 4 chars)"
                className="scrap-input flex-1"
                minLength={4}
                required
              />
              <PrimaryButton type="submit" disabled={savingPass || newPasscode.length < 4}>
                {savingPass ? 'Updating...' : 'Update'}
              </PrimaryButton>
            </form>
          </section>

          <section className="scrap-card p-5 sm:p-6">
            <h2 className="font-hand text-3xl font-bold text-[#4a3f3a]">Backups & Session</h2>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <SoftButton
                onClick={() => {
                  exportBackupJson()
                  notify('Downloaded JSON backup of your visible scrapbook!')
                }}
              >
                <Download className="h-4 w-4" />
                Export JSON backup
              </SoftButton>
              <SoftButton onClick={() => void logout()} className="text-[#9e4f56]">
                <LogOut className="h-4 w-4" />
                Log out
              </SoftButton>
            </div>
          </section>
        </div>
      </div>

      {/* Supabase Connection Status & Setup Guide */}
      <section className="scrap-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex h-11 w-11 items-center justify-center rounded-2xl border',
                isLocalPreview
                  ? 'border-[#ead5a1] bg-[#fcf4df] text-[#9a7228]'
                  : 'border-[#c8d4c1] bg-[#e4eae0] text-[#4c6044]',
              )}
            >
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-hand text-3xl font-bold leading-none text-[#4a3f3a]">
                Supabase Connection
              </h2>
              <p className="mt-1 text-xs font-semibold text-[#7f6e65]">
                {isLocalPreview ? (
                  'Running in Local Preview Mode (browser storage only — no cloud sync yet)'
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#4c6044]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Connected to Supabase PostgreSQL + Auth + RLS
                  </span>
                )}
              </p>
            </div>
          </div>
          {isLocalPreview && (
            <div className="flex flex-wrap gap-2">
              <SoftButton
                onClick={() => {
                  loadSampleInPreview()
                  notify('Loaded sample scrapbook items!')
                }}
              >
                <Sparkles className="h-4 w-4 text-[#b88b3a]" />
                Load sample data
              </SoftButton>
              <SoftButton onClick={() => setConfirmClear(true)} className="text-[#9e4f56]">
                <Trash2 className="h-4 w-4" />
                Reset local data
              </SoftButton>
            </div>
          )}
        </div>

        {isLocalPreview && (
          <div className="mt-5 rounded-2xl border border-[#e6d9c7] bg-[#faf4ea] p-4 text-xs leading-relaxed text-[#5e4f47]">
            <p className="mb-2 font-bold text-[#4a3f3a]">Quick steps to connect real Supabase + Vercel:</p>
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>Create a free project at Supabase.com and copy your Project URL & Anon Key.</li>
              <li>
                Open SQL Editor and run <code className="rounded bg-white px-1.5 py-0.5">supabase/schema.sql</code>{' '}
                (creates all tables, RLS policies, private-letter security, 2-member cap, and default categories).
              </li>
              <li>
                In <strong>Authentication → Users</strong>, create the 2 authorized user accounts for you and your partner.
              </li>
              <li>
                Copy <code className="rounded bg-white px-1.5 py-0.5">.env.example</code> to{' '}
                <code className="rounded bg-white px-1.5 py-0.5">.env.local</code>, fill in your keys (and Vercel env vars for production), and restart <code className="rounded bg-white px-1.5 py-0.5">npm run dev</code>.
              </li>
            </ol>
            <p className="mt-3 inline-flex items-center gap-1.5 font-semibold text-[#6b7f62]">
              <RefreshCw className="h-3.5 w-3.5" /> Full step-by-step instructions are in README.md!
            </p>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmClear}
        title="Reset local preview data?"
        message="This clears all notes, letters, resources, bucket-list items, and events saved in this browser's Local Preview Mode."
        confirmLabel="Yes, reset"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          clearAllInPreview()
          setConfirmClear(false)
          notify('Cleared local preview data')
        }}
      />
    </div>
  )
}
