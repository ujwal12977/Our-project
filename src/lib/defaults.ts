import type { Category, ColorTone, Profile } from '../types'

export const DEFAULT_PROFILES: Profile[] = [
  {
    id: 'local-partner-1',
    slot: 1,
    display_name: import.meta.env.VITE_PARTNER_1_LABEL || 'Person 1',
    nickname: 'Partner A',
    avatar_emoji: '🌸',
    color_theme: 'rose',
    bio: 'Collecting quiet mornings, good books & little notes.',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'local-partner-2',
    slot: 2,
    display_name: import.meta.env.VITE_PARTNER_2_LABEL || 'Person 2',
    nickname: 'Partner B',
    avatar_emoji: '🌿',
    color_theme: 'sage',
    bio: 'Saving study gems, inside jokes & plans for later.',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
]

type SeedCategory = {
  section: Category['section']
  name: string
  icon: string
  color: ColorTone
  sort_order: number
}

const SEED_CATEGORIES: SeedCategory[] = [
  // Study Corner
  { section: 'study', name: 'DSA & Competitive Programming', icon: '🧩', color: 'sage', sort_order: 1 },
  { section: 'study', name: 'Web Development', icon: '💻', color: 'sky', sort_order: 2 },
  { section: 'study', name: 'College Notes', icon: '📓', color: 'honey', sort_order: 3 },
  { section: 'study', name: 'Books & PDFs', icon: '📚', color: 'rose', sort_order: 4 },
  { section: 'study', name: 'Courses & Tutorials', icon: '🎓', color: 'lavender', sort_order: 5 },
  { section: 'study', name: 'Useful Study Websites', icon: '🌐', color: 'beige', sort_order: 6 },
  { section: 'study', name: 'Programming Resources', icon: '⚡', color: 'terracotta', sort_order: 7 },

  // Reading Corner
  { section: 'reading', name: 'Reading Websites', icon: '🌍', color: 'sage', sort_order: 1 },
  { section: 'reading', name: 'Online Books & Articles', icon: '📖', color: 'rose', sort_order: 2 },
  { section: 'reading', name: 'Blogs', icon: '✍️', color: 'honey', sort_order: 3 },
  { section: 'reading', name: 'Book Recommendations', icon: '💌', color: 'lavender', sort_order: 4 },
  { section: 'reading', name: 'Reading Lists', icon: '🔖', color: 'beige', sort_order: 5 },
  { section: 'reading', name: 'Useful Links', icon: '🔗', color: 'sky', sort_order: 6 },

  // Websites & Resources
  { section: 'websites', name: 'Movie Websites', icon: '🎬', color: 'rose', sort_order: 1 },
  { section: 'websites', name: 'Educational Websites', icon: '🧠', color: 'sage', sort_order: 2 },
  { section: 'websites', name: 'Entertainment Websites', icon: '✨', color: 'honey', sort_order: 3 },
  { section: 'websites', name: 'Useful Tools', icon: '🛠️', color: 'sky', sort_order: 4 },
  { section: 'websites', name: 'Interesting Websites', icon: '🪐', color: 'lavender', sort_order: 5 },

  // Google Drive
  { section: 'drive', name: 'Study Materials', icon: '📚', color: 'sage', sort_order: 1 },
  { section: 'drive', name: 'PDFs & Documents', icon: '📄', color: 'honey', sort_order: 2 },
  { section: 'drive', name: 'Videos & Recordings', icon: '🎞️', color: 'rose', sort_order: 3 },
  { section: 'drive', name: 'Shared Folders', icon: '🗂️', color: 'beige', sort_order: 4 },
  { section: 'drive', name: 'Other Drive Resources', icon: '☁️', color: 'sky', sort_order: 5 },

  // Notes (+) — handles movies, songs, reminders, thoughts, etc.
  { section: 'notes', name: 'Movies I Want to Watch', icon: '🎬', color: 'rose', sort_order: 1 },
  { section: 'notes', name: 'Things to Remember', icon: '📌', color: 'honey', sort_order: 2 },
  { section: 'notes', name: 'Random Thoughts', icon: '💭', color: 'lavender', sort_order: 3 },
  { section: 'notes', name: 'Future Plans', icon: '🌙', color: 'sage', sort_order: 4 },
  { section: 'notes', name: 'Songs to Listen To', icon: '🎵', color: 'sky', sort_order: 5 },
  { section: 'notes', name: 'Recommendations', icon: '🌟', color: 'terracotta', sort_order: 6 },
  { section: 'notes', name: 'Things We Want to Try', icon: '🍵', color: 'beige', sort_order: 7 },
  { section: 'notes', name: 'Important Information', icon: '🔐', color: 'rose', sort_order: 8 },
  { section: 'notes', name: 'Funny Conversations', icon: '😄', color: 'honey', sort_order: 9 },

  // Bucket List
  { section: 'bucket', name: 'Places to Visit', icon: '🗺️', color: 'sage', sort_order: 1 },
  { section: 'bucket', name: 'Food to Try', icon: '🍰', color: 'rose', sort_order: 2 },
  { section: 'bucket', name: 'Things to Experience', icon: '✨', color: 'honey', sort_order: 3 },
  { section: 'bucket', name: 'Adventures', icon: '⛰️', color: 'terracotta', sort_order: 4 },
  { section: 'bucket', name: 'Challenges', icon: '🏆', color: 'lavender', sort_order: 5 },
  { section: 'bucket', name: 'Personal Goals', icon: '🌱', color: 'sky', sort_order: 6 },
  { section: 'bucket', name: 'Future Plans', icon: '🏡', color: 'beige', sort_order: 7 },

  // Random Stuff
  { section: 'random', name: 'Inside Jokes', icon: '🤭', color: 'rose', sort_order: 1 },
  { section: 'random', name: 'Random Lists', icon: '📝', color: 'honey', sort_order: 2 },
  { section: 'random', name: 'Favourite Things', icon: '💖', color: 'rose', sort_order: 3 },
  { section: 'random', name: 'Quotes', icon: '🪶', color: 'lavender', sort_order: 4 },
  { section: 'random', name: 'Interesting Discoveries', icon: '🔭', color: 'sage', sort_order: 5 },
  { section: 'random', name: 'Funny Memories', icon: '📸', color: 'terracotta', sort_order: 6 },
  { section: 'random', name: 'Miscellaneous Notes', icon: '🧺', color: 'beige', sort_order: 7 },
]

export function buildDefaultCategories(): Category[] {
  const now = new Date().toISOString()
  return SEED_CATEGORIES.map((c, idx) => ({
    id: `cat-${c.section}-${idx + 1}`,
    section: c.section,
    name: c.name,
    icon: c.icon,
    color: c.color,
    is_default: true,
    sort_order: c.sort_order,
    created_by: null,
    created_at: now,
  }))
}

export const TONE_STYLES: Record<
  ColorTone,
  { bg: string; text: string; border: string; dot: string; washi: string }
> = {
  rose: {
    bg: 'bg-[#f4dfde]',
    text: 'text-[#8e4b52]',
    border: 'border-[#e6c2c0]',
    dot: 'bg-[#c98289]',
    washi: 'washi-rose',
  },
  sage: {
    bg: 'bg-[#e4eae0]',
    text: 'text-[#4c6044]',
    border: 'border-[#c8d4c1]',
    dot: 'bg-[#819977]',
    washi: 'washi-sage',
  },
  honey: {
    bg: 'bg-[#faf0d7]',
    text: 'text-[#8c6724]',
    border: 'border-[#ead5a1]',
    dot: 'bg-[#d8a74c]',
    washi: 'washi-honey',
  },
  beige: {
    bg: 'bg-[#efe4d3]',
    text: 'text-[#6c5540]',
    border: 'border-[#ddccb4]',
    dot: 'bg-[#b59777]',
    washi: 'washi-honey',
  },
  lavender: {
    bg: 'bg-[#eee8f5]',
    text: 'text-[#604c78]',
    border: 'border-[#d6cbe6]',
    dot: 'bg-[#9a84b5]',
    washi: 'washi-lavender',
  },
  sky: {
    bg: 'bg-[#e4edf2]',
    text: 'text-[#3e5f70]',
    border: 'border-[#c5d7e2]',
    dot: 'bg-[#7398ab]',
    washi: 'washi-sage',
  },
  terracotta: {
    bg: 'bg-[#f5e2d7]',
    text: 'text-[#844c31]',
    border: 'border-[#e6c5b3]',
    dot: 'bg-[#c47d5a]',
    washi: 'washi-rose',
  },
}

export const PAPER_STYLE_CLASSES: Record<string, string> = {
  cream: 'bg-[#fffcf7] border-[#e6d9c7]',
  blush: 'bg-[#fdf2f1] border-[#ecc9c7]',
  sage: 'bg-[#f2f6ef] border-[#cbd8c4]',
  butter: 'bg-[#fdf7e7] border-[#ecd8a4]',
  lined: 'bg-[#fffdf9] border-[#e6d9c7] paper-lined',
}

export const ENVELOPE_STYLES: Record<
  string,
  { bg: string; flap: string; border: string; accent: string }
> = {
  blush: { bg: 'bg-[#f9e9e8]', flap: 'bg-[#f2d6d4]', border: 'border-[#e6c2c0]', accent: 'text-[#a35b62]' },
  cream: { bg: 'bg-[#fcf7ee]', flap: 'bg-[#f1e5d1]', border: 'border-[#dfd0ba]', accent: 'text-[#7c6148]' },
  sage: { bg: 'bg-[#ecf1e8]', flap: 'bg-[#d9e4d3]', border: 'border-[#c5d4bd]', accent: 'text-[#4e6646]' },
  butter: { bg: 'bg-[#fcf3da]', flap: 'bg-[#f3e1b4]', border: 'border-[#e6cf93]', accent: 'text-[#8f6a24]' },
  lavender: { bg: 'bg-[#f2edf8]', flap: 'bg-[#e1d6ef]', border: 'border-[#cfc0e3]', accent: 'text-[#624d7d]' },
}

export const WAX_SEALS: { id: string; emoji: string; label: string }[] = [
  { id: 'rose', emoji: '🌹', label: 'Rose' },
  { id: 'heart', emoji: '💌', label: 'Heart' },
  { id: 'daisy', emoji: '🌼', label: 'Daisy' },
  { id: 'moon', emoji: '🌙', label: 'Moon' },
  { id: 'butterfly', emoji: '🦋', label: 'Butterfly' },
  { id: 'sparkle', emoji: '✨', label: 'Sparkle' },
  { id: 'coffee', emoji: '☕', label: 'Coffee' },
]

export const LETTER_TYPES = [
  { value: 'to_partner', label: 'Letter to You', icon: '💌' },
  { value: 'unsent', label: 'Unsent Letter', icon: '🕯️' },
  { value: 'personal', label: 'Personal Thought', icon: '📓' },
  { value: 'appreciation', label: 'Appreciation Note', icon: '🌷' },
  { value: 'quote', label: 'Favourite Quote', icon: '🪶' },
] as const

export const EVENT_TYPES = [
  { value: 'birthday', label: 'Birthday', icon: '🎂', color: 'rose' as const },
  { value: 'anniversary', label: 'Anniversary', icon: '💕', color: 'rose' as const },
  { value: 'important', label: 'Important Date', icon: '⭐', color: 'honey' as const },
  { value: 'event', label: 'Event', icon: '🎈', color: 'lavender' as const },
  { value: 'plan', label: 'Plan', icon: '🗓️', color: 'sage' as const },
  { value: 'activity', label: 'Activity', icon: '🌿', color: 'sky' as const },
]

export const PRIORITY_META = {
  dream: { label: 'Big Dream', icon: '✨', classes: 'bg-[#eee8f5] text-[#604c78] border-[#d6cbe6]' },
  high: { label: 'High', icon: '💗', classes: 'bg-[#f4dfde] text-[#8e4b52] border-[#e6c2c0]' },
  medium: { label: 'Medium', icon: '🌼', classes: 'bg-[#faf0d7] text-[#8c6724] border-[#ead5a1]' },
  low: { label: 'Whenever', icon: '🍃', classes: 'bg-[#e4eae0] text-[#4c6044] border-[#c8d4c1]' },
} as const
