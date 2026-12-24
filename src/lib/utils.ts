import { format, formatDistanceToNow, parseISO, differenceInCalendarDays } from 'date-fns'
import DOMPurify from 'dompurify'

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

export function uid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

export function isValidHttpUrl(raw: string): boolean {
  if (!raw.trim()) return true
  try {
    const u = new URL(normalizeUrl(raw))
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

export function getHostname(raw: string | null | undefined): string {
  if (!raw) return ''
  try {
    return new URL(normalizeUrl(raw)).hostname.replace(/^www\./, '')
  } catch {
    return raw
  }
}

export function extractGoogleDriveId(raw: string | null | undefined): string | null {
  if (!raw) return null
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/,
    /drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/,
    /docs\.google\.com\/(?:document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]{10,})/,
  ]
  for (const p of patterns) {
    const match = raw.match(p)
    if (match?.[1]) return match[1]
  }
  return null
}

export function isGoogleDriveUrl(raw: string | null | undefined): boolean {
  if (!raw) return false
  return /(?:drive|docs)\.google\.com/i.test(raw)
}

export function parseTagsInput(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((t) => t.trim().replace(/^#/, '').toLowerCase())
        .filter((t) => t.length > 0 && t.length <= 32),
    ),
  )
}

export function formatNiceDate(dateStr: string | null | undefined): string {
  if (!dateStr) return ''
  try {
    const d = dateStr.length === 10 ? parseISO(`${dateStr}T12:00:00`) : parseISO(dateStr)
    return format(d, 'MMM d, yyyy')
  } catch {
    return dateStr
  }
}

export function formatRelativeDate(dateStr: string): string {
  try {
    return formatDistanceToNow(parseISO(dateStr), { addSuffix: true })
  } catch {
    return ''
  }
}

export function getNextOccurrence(dateStr: string, recurringYearly: boolean): Date {
  const base = parseISO(`${dateStr.slice(0, 10)}T12:00:00`)
  if (!recurringYearly) return base
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const candidate = new Date(today.getFullYear(), base.getMonth(), base.getDate(), 12, 0, 0)
  if (candidate < today) {
    candidate.setFullYear(today.getFullYear() + 1)
  }
  return candidate
}

export function daysUntil(date: Date): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(date)
  target.setHours(0, 0, 0, 0)
  return differenceInCalendarDays(target, today)
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ALLOWED_TAGS: [
      'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'mark', 'h1', 'h2', 'h3',
      'ul', 'ol', 'li', 'blockquote', 'hr', 'span',
    ],
    ALLOWED_ATTR: ['class'],
  })
}
