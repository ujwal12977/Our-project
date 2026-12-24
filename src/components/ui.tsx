import { useEffect, useState, type ReactNode } from 'react'
import { Heart, Plus, Trash2, X } from 'lucide-react'
import type { Category, ColorTone, SectionKey } from '../types'
import { TONE_STYLES } from '../lib/defaults'
import { cn } from '../lib/utils'
import { DaisyDoodle } from './Doodles'

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  maxWidth?: string
}) {
  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKey)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#3f312b]/35 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={cn(
          'animate-pop-in relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[1.75rem] border border-[#e6d9c7] bg-[#fffcf7] shadow-paper-lg sm:rounded-[1.75rem]',
          maxWidth,
        )}
      >
        <span
          className="washi-tape washi-rose pointer-events-none absolute -top-2.5 left-1/2 hidden w-24 -translate-x-1/2 -rotate-2 sm:block"
          aria-hidden="true"
        />
        <div className="flex items-start justify-between gap-4 border-b border-[#efe4d3] px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-hand text-3xl font-bold leading-tight text-[#4a3f3a]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-[#87766e]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e6d9c7] bg-[#fdf8f1] text-[#6d5e57] transition hover:bg-[#f4dfde] hover:text-[#8e4b52]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">{children}</div>
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title = 'Delete this memory?',
  message = 'This cannot be undone. Are you sure you want to remove it from Our Little World?',
  confirmLabel = 'Yes, delete',
  onCancel,
  onConfirm,
  isBusy = false,
}: {
  open: boolean
  title?: string
  message?: string
  confirmLabel?: string
  onCancel: () => void
  onConfirm: () => void
  isBusy?: boolean
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-[#6d5e57]">{message}</p>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-[#e6d9c7] bg-[#fdf8f1] px-4 py-2 text-sm font-semibold text-[#6d5e57] transition hover:bg-[#efe4d3]"
          >
            Keep it
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#c98289] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#b86f76] disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {isBusy ? 'Deleting...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export function Badge({
  children,
  tone = 'beige',
  className,
}: {
  children: ReactNode
  tone?: ColorTone
  className?: string
}) {
  const s = TONE_STYLES[tone]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        s.bg,
        s.text,
        s.border,
        className,
      )}
    >
      {children}
    </span>
  )
}

export function FavouriteButton({
  active,
  onClick,
  size = 'sm',
}: {
  active: boolean
  onClick: () => void
  size?: 'sm' | 'md'
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      title={active ? 'Remove from Favourites' : 'Save to Favourites'}
      aria-label={active ? 'Remove from Favourites' : 'Save to Favourites'}
      className={cn(
        'inline-flex items-center justify-center rounded-full border transition active:scale-90',
        size === 'md' ? 'h-9 w-9' : 'h-8 w-8',
        active
          ? 'border-[#e6c2c0] bg-[#f4dfde] text-[#b86f76]'
          : 'border-[#e6d9c7] bg-[#fffdf9] text-[#9b897f] hover:border-[#e6c2c0] hover:bg-[#fdf2f1] hover:text-[#b86f76]',
      )}
    >
      <Heart className={cn(size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5', active && 'fill-current')} />
    </button>
  )
}

export function SectionHeader({
  emoji,
  title,
  subtitle,
  action,
  accentTone = 'rose',
}: {
  emoji: string
  title: string
  subtitle: string
  action?: ReactNode
  accentTone?: ColorTone
}) {
  const s = TONE_STYLES[accentTone]
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3.5">
        <div
          className={cn(
            'flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border text-2xl shadow-sm',
            s.bg,
            s.border,
          )}
        >
          {emoji}
        </div>
        <div>
          <h1 className="font-hand text-4xl font-bold leading-none text-[#4a3f3a] sm:text-[2.7rem]">
            {title}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-[#7f6e65]">{subtitle}</p>
        </div>
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  )
}

export function EmptyState({
  emoji = '🌸',
  title,
  description,
  action,
}: {
  emoji?: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="scrap-card relative mx-auto flex max-w-lg flex-col items-center overflow-hidden px-6 py-12 text-center">
      <DaisyDoodle className="pointer-events-none absolute -right-3 -top-3 h-14 w-14 text-[#e6c2c0] opacity-70" />
      <DaisyDoodle className="pointer-events-none absolute -bottom-4 -left-4 h-12 w-12 text-[#c8d4c1] opacity-70" />
      <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-[#efe4d3] bg-[#fdf8f1] text-3xl shadow-inner">
        {emoji}
      </div>
      <h3 className="font-hand text-3xl font-bold text-[#4a3f3a]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[#7f6e65]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

const EMOJI_CHOICES = ['📌', '🌸', '📚', '🎬', '🎵', '💭', '🍵', '✨', '🌙', '💻', '📖', '🗺️', '🍰', '💌', '😄', '🌿', '🧸', '⭐']
const COLOR_CHOICES: ColorTone[] = ['rose', 'sage', 'honey', 'beige', 'lavender', 'sky', 'terracotta']

export function CategoryPillBar({
  categories,
  activeId,
  onSelect,
  onAddCategory,
  onDeleteCategory,
  counts,
}: {
  categories: Category[]
  activeId: string
  onSelect: (id: string) => void
  onAddCategory: (name: string, icon: string, color: ColorTone) => Promise<void>
  onDeleteCategory?: (id: string) => Promise<void>
  counts?: Record<string, number>
}) {
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('📌')
  const [color, setColor] = useState<ColorTone>('rose')
  const [busy, setBusy] = useState(false)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    try {
      await onAddCategory(name.trim(), icon, color)
      setName('')
      setCreating(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mb-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onSelect('all')}
          className={cn(
            'rounded-full border px-3.5 py-1.5 text-xs font-bold transition',
            activeId === 'all'
              ? 'border-[#b86f76] bg-[#c98289] text-white shadow-sm'
              : 'border-[#e6d9c7] bg-[#fffcf7] text-[#6d5e57] hover:border-[#d99b9b] hover:bg-[#fdf2f1]',
          )}
        >
          All
        </button>
        {categories.map((cat) => {
          const isActive = activeId === cat.id
          const s = TONE_STYLES[cat.color]
          const count = counts?.[cat.id]
          return (
            <div key={cat.id} className="group relative inline-flex items-center">
              <button
                type="button"
                onClick={() => onSelect(cat.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
                  isActive
                    ? 'border-[#b86f76] bg-[#c98289] text-white shadow-sm'
                    : cn(s.bg, s.text, s.border, 'hover:brightness-97'),
                  !cat.is_default && onDeleteCategory && 'pr-7',
                )}
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
                {typeof count === 'number' && count > 0 && (
                  <span
                    className={cn(
                      'ml-0.5 rounded-full px-1.5 text-[10px]',
                      isActive ? 'bg-white/25 text-white' : 'bg-white/65',
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
              {!cat.is_default && onDeleteCategory && (
                <button
                  type="button"
                  title={`Remove "${cat.name}"`}
                  onClick={() => void onDeleteCategory(cat.id)}
                  className={cn(
                    'absolute right-1.5 flex h-4 w-4 items-center justify-center rounded-full opacity-60 transition hover:opacity-100',
                    isActive ? 'text-white hover:bg-white/20' : 'hover:bg-black/10',
                  )}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )
        })}
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#c9b49d] bg-[#fdf8f1] px-3 py-1.5 text-xs font-semibold text-[#7f6e65] transition hover:border-[#c98289] hover:text-[#b86f76]"
        >
          <Plus className="h-3.5 w-3.5" />
          New category
        </button>
      </div>

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Add a custom category"
        subtitle="Personalize this corner however you two like ♡"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
              Category name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Comfort Reads, Exam Prep..."
              className="scrap-input"
              required
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
              Little sticker icon
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EMOJI_CHOICES.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setIcon(em)}
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-xl border text-lg transition',
                    icon === em
                      ? 'border-[#b86f76] bg-[#f4dfde] scale-105'
                      : 'border-[#e6d9c7] bg-[#fffdf9] hover:bg-[#efe4d3]',
                  )}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#87766e]">
              Label tint
            </label>
            <div className="flex flex-wrap gap-2">
              {COLOR_CHOICES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn(
                    'h-7 w-7 rounded-full border-2 transition',
                    TONE_STYLES[c].dot,
                    color === c ? 'scale-110 border-[#4a3f3a]' : 'border-white shadow-sm',
                  )}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-full border border-[#e6d9c7] bg-[#fdf8f1] px-4 py-2 text-sm font-semibold text-[#6d5e57]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !name.trim()}
              className="rounded-full bg-[#c98289] px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#b86f76] disabled:opacity-60"
            >
              {busy ? 'Adding...' : 'Create category'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export function PrimaryButton({
  children,
  onClick,
  type = 'button',
  disabled,
  className,
}: {
  children: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  className?: string
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full bg-[#c98289] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#b86f76] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function SoftButton({
  children,
  onClick,
  type = 'button',
  disabled,
  className,
}: {
  children: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  className?: string
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full border border-[#e6d9c7] bg-[#fffcf7] px-4 py-2 text-sm font-semibold text-[#5b4d46] transition hover:border-[#d99b9b] hover:bg-[#fdf2f1] active:scale-[0.98] disabled:opacity-60',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function SectionCategorySelect({
  section,
  categories,
  value,
  onChange,
  onQuickCreate,
}: {
  section: SectionKey
  categories: Category[]
  value: string
  onChange: (val: string) => void
  onQuickCreate?: (name: string) => Promise<void>
}) {
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const options = categories.filter((c) => c.section === section)

  async function handleAdd() {
    if (!newName.trim() || !onQuickCreate) return
    await onQuickCreate(newName.trim())
    setNewName('')
    setAdding(false)
  }

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-[#87766e]">Category</label>
        {onQuickCreate && (
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="text-xs font-semibold text-[#b86f76] hover:underline"
          >
            {adding ? 'Cancel' : '+ New category'}
          </button>
        )}
      </div>
      {adding ? (
        <div className="flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Custom category name"
            className="scrap-input"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void handleAdd()
              }
            }}
          />
          <button
            type="button"
            onClick={() => void handleAdd()}
            className="shrink-0 rounded-xl bg-[#9eb095] px-3.5 text-xs font-bold text-white hover:bg-[#84997a]"
          >
            Add
          </button>
        </div>
      ) : (
        <select value={value} onChange={(e) => onChange(e.target.value)} className="scrap-input">
          <option value="">Uncategorized</option>
          {options.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.icon} {cat.name}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}
