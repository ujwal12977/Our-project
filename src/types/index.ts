export type SectionKey =
  | 'study'
  | 'reading'
  | 'websites'
  | 'drive'
  | 'notes'
  | 'bucket'
  | 'random'

export type ResourceSection = 'study' | 'reading' | 'websites' | 'drive'

export type ResourceType =
  | 'website'
  | 'drive'
  | 'pdf'
  | 'article'
  | 'book'
  | 'blog'
  | 'video'
  | 'folder'
  | 'course'
  | 'document'
  | 'other'

export type PaperStyle = 'cream' | 'blush' | 'sage' | 'butter' | 'lined'

export type LetterType =
  | 'to_partner'
  | 'unsent'
  | 'personal'
  | 'appreciation'
  | 'quote'

export type LetterVisibility = 'shared' | 'private'

export type BucketPriority = 'low' | 'medium' | 'high' | 'dream'

export type EventType =
  | 'birthday'
  | 'anniversary'
  | 'important'
  | 'event'
  | 'plan'
  | 'activity'

export type ColorTone =
  | 'rose'
  | 'sage'
  | 'honey'
  | 'beige'
  | 'lavender'
  | 'sky'
  | 'terracotta'

export type FavouriteItemType =
  | 'resource'
  | 'note'
  | 'letter'
  | 'bucket_item'
  | 'calendar_event'

export interface Profile {
  id: string
  slot: 1 | 2
  display_name: string
  nickname: string | null
  avatar_emoji: string
  color_theme: 'rose' | 'sage' | 'honey' | 'lavender' | 'terracotta'
  bio: string | null
  created_at: string
  updated_at: string
}

export interface Category {
  id: string
  section: SectionKey
  name: string
  icon: string
  color: ColorTone
  is_default: boolean
  sort_order: number
  created_by: string | null
  created_at: string
}

export interface Tag {
  id: string
  name: string
  color: string
  created_by: string | null
  created_at: string
}

export interface ResourceItem {
  id: string
  section: ResourceSection
  title: string
  url: string | null
  resource_type: ResourceType
  description: string
  category_id: string | null
  drive_file_id: string | null
  attachment_path: string | null
  attachment_name: string | null
  attachment_size: number | null
  thumbnail_url: string | null
  tags: string[]
  created_by: string
  created_at: string
  updated_at: string
}

export interface NoteItem {
  id: string
  space: 'notes' | 'random'
  title: string
  content: string
  category_id: string | null
  paper_style: PaperStyle
  is_pinned: boolean
  tags: string[]
  created_by: string
  created_at: string
  updated_at: string
}

export interface LetterItem {
  id: string
  title: string
  body_html: string
  body_text: string
  letter_type: LetterType
  visibility: LetterVisibility
  envelope_color: 'blush' | 'cream' | 'sage' | 'butter' | 'lavender'
  wax_seal: string
  written_date: string
  tags: string[]
  created_by: string
  created_at: string
  updated_at: string
}

export interface BucketItem {
  id: string
  title: string
  description: string
  category_id: string | null
  target_date: string | null
  priority: BucketPriority
  image_url: string | null
  image_path: string | null
  is_completed: boolean
  completed_at: string | null
  completed_by: string | null
  created_by: string
  created_at: string
  updated_at: string
}

export interface CalendarEvent {
  id: string
  title: string
  description: string
  event_type: EventType
  event_date: string
  end_date: string | null
  event_time: string | null
  is_all_day: boolean
  is_recurring_yearly: boolean
  location: string
  color: 'rose' | 'sage' | 'honey' | 'lavender' | 'terracotta' | 'sky'
  reminder_days_before: number
  created_by: string
  created_at: string
  updated_at: string
}

export interface FavouriteItem {
  id: string
  user_id: string
  item_type: FavouriteItemType
  item_id: string
  created_at: string
}

export interface AppDataSnapshot {
  profiles: Profile[]
  categories: Category[]
  resources: ResourceItem[]
  notes: NoteItem[]
  letters: LetterItem[]
  bucketItems: BucketItem[]
  calendarEvents: CalendarEvent[]
  favourites: FavouriteItem[]
}

export type QuickAddKind = 'note' | 'letter' | 'resource' | 'bucket' | 'event'

export interface TimelineEntry {
  id: string
  kind: FavouriteItemType
  title: string
  subtitle: string
  date: string
  icon: string
  tone: ColorTone
  href: string
  authorId: string
  isPrivate?: boolean
  badge?: string
}

export type ToastKind = 'success' | 'error' | 'info'

export interface ToastMessage {
  id: string
  kind: ToastKind
  text: string
}
