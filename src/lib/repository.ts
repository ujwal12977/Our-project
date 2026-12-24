import { MAX_UPLOAD_BYTES, STORAGE_BUCKET, supabase } from './supabase'
import type {
  AppDataSnapshot,
  BucketItem,
  CalendarEvent,
  Category,
  FavouriteItem,
  LetterItem,
  NoteItem,
  Profile,
  ResourceItem,
} from '../types'

// Helper: ensure tags exist in `tags` table and return their IDs
async function upsertTagIds(tagNames: string[], userId: string): Promise<string[]> {
  if (!supabase || !tagNames.length) return []
  const cleaned = Array.from(new Set(tagNames.map((t) => t.trim().toLowerCase()).filter(Boolean)))
  if (!cleaned.length) return []

  const { data: existing, error: selErr } = await supabase.from('tags').select('id, name').in('name', cleaned)
  if (selErr) throw new Error(selErr.message)
  const existingMap = new Map<string, string>((existing || []).map((r) => [r.name, r.id]))

  const missing = cleaned.filter((name) => !existingMap.has(name))
  if (missing.length) {
    const { error: upsErr } = await supabase
      .from('tags')
      .upsert(
        missing.map((name) => ({ name, created_by: userId })),
        { onConflict: 'name', ignoreDuplicates: true },
      )
    if (upsErr) throw new Error(upsErr.message)
    const { data: reloaded, error: reErr } = await supabase.from('tags').select('id, name').in('name', cleaned)
    if (reErr) throw new Error(reErr.message)
    for (const row of reloaded || []) {
      existingMap.set(row.name, row.id)
    }
  }
  return cleaned.map((name) => existingMap.get(name)).filter((id): id is string => Boolean(id))
}

async function syncJoinTags(
  joinTable: 'resource_tags' | 'note_tags' | 'letter_tags',
  fkColumn: 'resource_id' | 'note_id' | 'letter_id',
  itemId: string,
  tagNames: string[],
  userId: string,
) {
  if (!supabase) return
  const { error: delErr } = await supabase.from(joinTable).delete().eq(fkColumn, itemId)
  if (delErr) throw new Error(delErr.message)
  const tagIds = await upsertTagIds(tagNames, userId)
  if (!tagIds.length) return
  const { error: insErr } = await supabase
    .from(joinTable)
    .insert(tagIds.map((tag_id) => ({ [fkColumn]: itemId, tag_id })))
  if (insErr) throw new Error(insErr.message)
}

export async function fetchAllSupabaseData(): Promise<AppDataSnapshot> {
  if (!supabase) throw new Error('Supabase is not configured.')

  const [
    profilesRes,
    categoriesRes,
    resourcesRes,
    notesRes,
    lettersRes,
    bucketRes,
    eventsRes,
    favRes,
    tagsRes,
    resTagsRes,
    noteTagsRes,
    letterTagsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').order('slot', { ascending: true }),
    supabase.from('categories').select('*').order('sort_order', { ascending: true }).order('name', { ascending: true }),
    supabase.from('resources').select('*').order('created_at', { ascending: false }),
    supabase.from('notes').select('*').order('is_pinned', { ascending: false }).order('updated_at', { ascending: false }),
    // RLS strictly ensures private letters only return to their author
    supabase.from('letters').select('*').order('written_date', { ascending: false }).order('created_at', { ascending: false }),
    supabase.from('bucket_items').select('*').order('is_completed', { ascending: true }).order('created_at', { ascending: false }),
    supabase.from('calendar_events').select('*').order('event_date', { ascending: true }),
    supabase.from('favourites').select('*').order('created_at', { ascending: false }),
    supabase.from('tags').select('id, name'),
    supabase.from('resource_tags').select('resource_id, tag_id'),
    supabase.from('note_tags').select('note_id, tag_id'),
    supabase.from('letter_tags').select('letter_id, tag_id'),
  ])

  const firstErr =
    profilesRes.error ||
    categoriesRes.error ||
    resourcesRes.error ||
    notesRes.error ||
    lettersRes.error ||
    bucketRes.error ||
    eventsRes.error ||
    favRes.error ||
    tagsRes.error ||
    resTagsRes.error ||
    noteTagsRes.error ||
    letterTagsRes.error

  if (firstErr) {
    throw new Error(firstErr.message)
  }

  const tagNameById = new Map<string, string>((tagsRes.data || []).map((t) => [t.id, t.name]))

  const buildTagMap = (rows: Record<string, string>[] | null, fk: string) => {
    const map = new Map<string, string[]>()
    for (const r of rows || []) {
      const name = tagNameById.get(r.tag_id)
      if (!name) continue
      const list = map.get(r[fk]) || []
      list.push(name)
      map.set(r[fk], list)
    }
    return map
  }

  const rTags = buildTagMap((resTagsRes.data as Record<string, string>[]) || [], 'resource_id')
  const nTags = buildTagMap((noteTagsRes.data as Record<string, string>[]) || [], 'note_id')
  const lTags = buildTagMap((letterTagsRes.data as Record<string, string>[]) || [], 'letter_id')

  return {
    profiles: (profilesRes.data as Profile[]) || [],
    categories: (categoriesRes.data as Category[]) || [],
    resources: ((resourcesRes.data || []) as Omit<ResourceItem, 'tags'>[]).map((r) => ({
      ...r,
      tags: rTags.get(r.id) || [],
    })),
    notes: ((notesRes.data || []) as Omit<NoteItem, 'tags'>[]).map((n) => ({
      ...n,
      tags: nTags.get(n.id) || [],
    })),
    letters: ((lettersRes.data || []) as Omit<LetterItem, 'tags'>[]).map((l) => ({
      ...l,
      tags: lTags.get(l.id) || [],
    })),
    bucketItems: (bucketRes.data as BucketItem[]) || [],
    calendarEvents: (eventsRes.data as CalendarEvent[]) || [],
    favourites: (favRes.data as FavouriteItem[]) || [],
  }
}

export async function dbUpsertResource(
  payload: Omit<ResourceItem, 'id' | 'created_at' | 'updated_at'>,
  existingId?: string,
): Promise<ResourceItem> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { tags, ...row } = payload
  const res = existingId
    ? await supabase.from('resources').update(row).eq('id', existingId).select('*').single()
    : await supabase.from('resources').insert(row).select('*').single()
  if (res.error) throw new Error(res.error.message)
  await syncJoinTags('resource_tags', 'resource_id', res.data.id, tags, row.created_by)
  return { ...(res.data as Omit<ResourceItem, 'tags'>), tags }
}

export async function dbDeleteResource(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('resources').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function dbUpsertNote(
  payload: Omit<NoteItem, 'id' | 'created_at' | 'updated_at'>,
  existingId?: string,
): Promise<NoteItem> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { tags, ...row } = payload
  const res = existingId
    ? await supabase.from('notes').update(row).eq('id', existingId).select('*').single()
    : await supabase.from('notes').insert(row).select('*').single()
  if (res.error) throw new Error(res.error.message)
  await syncJoinTags('note_tags', 'note_id', res.data.id, tags, row.created_by)
  return { ...(res.data as Omit<NoteItem, 'tags'>), tags }
}

export async function dbDeleteNote(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('notes').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function dbUpsertLetter(
  payload: Omit<LetterItem, 'id' | 'created_at' | 'updated_at'>,
  existingId?: string,
): Promise<LetterItem> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { tags, ...row } = payload
  const res = existingId
    ? await supabase.from('letters').update(row).eq('id', existingId).select('*').single()
    : await supabase.from('letters').insert(row).select('*').single()
  if (res.error) throw new Error(res.error.message)
  await syncJoinTags('letter_tags', 'letter_id', res.data.id, tags, row.created_by)
  return { ...(res.data as Omit<LetterItem, 'tags'>), tags }
}

export async function dbDeleteLetter(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('letters').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function dbUpsertBucket(
  payload: Omit<BucketItem, 'id' | 'created_at' | 'updated_at'>,
  existingId?: string,
): Promise<BucketItem> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const res = existingId
    ? await supabase.from('bucket_items').update(payload).eq('id', existingId).select('*').single()
    : await supabase.from('bucket_items').insert(payload).select('*').single()
  if (res.error) throw new Error(res.error.message)
  return res.data as BucketItem
}

export async function dbDeleteBucket(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('bucket_items').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function dbUpsertEvent(
  payload: Omit<CalendarEvent, 'id' | 'created_at' | 'updated_at'>,
  existingId?: string,
): Promise<CalendarEvent> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const res = existingId
    ? await supabase.from('calendar_events').update(payload).eq('id', existingId).select('*').single()
    : await supabase.from('calendar_events').insert(payload).select('*').single()
  if (res.error) throw new Error(res.error.message)
  return res.data as CalendarEvent
}

export async function dbDeleteEvent(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('calendar_events').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function dbInsertCategory(
  payload: Omit<Category, 'id' | 'created_at'>,
): Promise<Category> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.from('categories').insert(payload).select('*').single()
  if (error) throw new Error(error.message)
  return data as Category
}

export async function dbDeleteCategory(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('categories').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function dbUploadSmallFile(
  file: File,
  folder: 'bucket' | 'resources',
): Promise<{ path: string; signedUrl: string; name: string; size: number }> {
  if (!supabase) throw new Error('Supabase Storage is only available when Supabase is connected.')
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('File exceeds 5 MB. Please upload large files to Google Drive and paste the link instead ♡')
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const path = `${folder}/${Date.now()}-${safeName}`
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
    upsert: false,
    cacheControl: '3600',
  })
  if (error) throw new Error(error.message)

  const { data: signed } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(path, 60 * 60 * 24 * 7) // 7-day signed URL
  return {
    path,
    signedUrl: signed?.signedUrl || '',
    name: file.name,
    size: file.size,
  }
}

export async function dbGetSignedUrl(path: string): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.storage.from(STORAGE_BUCKET).createSignedUrl(path, 60 * 60)
  return data?.signedUrl || null
}

export async function dbUpdateProfile(
  id: string,
  patch: Partial<Pick<Profile, 'display_name' | 'nickname' | 'avatar_emoji' | 'color_theme' | 'bio'>>,
): Promise<Profile> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.from('profiles').update(patch).eq('id', id).select('*').single()
  if (error) throw new Error(error.message)
  return data as Profile
}
