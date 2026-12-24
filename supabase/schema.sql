-- =============================================================================
-- Our Little World ♡ — Supabase PostgreSQL Schema & Row Level Security
-- =============================================================================
-- Run this entire script inside the Supabase SQL Editor (Project -> SQL Editor).
-- It is safe and idempotent to run on a fresh project.
--
-- Security model:
-- 1. Only two authorized accounts may exist in public.profiles (enforced by
--    unique slot IN (1, 2) and a trigger).
-- 2. Every table has RLS enabled. Anon users have ZERO access to any table.
-- 3. Every authenticated user must also exist in public.profiles
--    (checked via public.is_authorized_member()) to read or write shared data.
-- 4. Private letters (visibility = 'private') are ONLY readable, editable, and
--    deletable by their author (created_by = auth.uid()). The favourites table
--    also enforces this rule so private letter IDs cannot leak.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Utility trigger for updated_at timestamps
-- -----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Profiles (Strictly max 2 authorized people)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  slot smallint not null unique check (slot in (1, 2)),
  display_name text not null default 'Someone Special',
  nickname text,
  avatar_emoji text not null default '🌸',
  color_theme text not null default 'rose' check (color_theme in ('rose', 'sage', 'honey', 'lavender', 'terracotta')),
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.enforce_two_member_limit()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.profiles) >= 2 then
    raise exception 'Our Little World is a private space for only two people.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_limit on public.profiles;
create trigger trg_profiles_limit
  before insert on public.profiles
  for each row execute function public.enforce_two_member_limit();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Helper: returns true only if current auth.uid() is one of the 2 authorized members
create or replace function public.is_authorized_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid()
  );
$$;

-- -----------------------------------------------------------------------------
-- 3. Server-only world_config (for rotating shared passcode securely)
--    RLS enabled with NO client policies -> accessible only via service_role.
-- -----------------------------------------------------------------------------
create table if not exists public.world_config (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);

alter table public.world_config enable row level security;

-- -----------------------------------------------------------------------------
-- 4. Categories (shared across sections + custom user categories)
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('study', 'reading', 'websites', 'drive', 'notes', 'bucket', 'random')),
  name text not null check (char_length(trim(name)) between 1 and 80),
  icon text not null default '📌',
  color text not null default 'rose' check (color in ('rose', 'sage', 'honey', 'beige', 'lavender', 'sky', 'terracotta')),
  is_default boolean not null default false,
  sort_order integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (section, name)
);

-- -----------------------------------------------------------------------------
-- 5. Tags
-- -----------------------------------------------------------------------------
create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 1 and 40),
  color text not null default 'beige',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 6. Resources (Study Corner, Reading Corner, Websites & Resources, Google Drive)
-- -----------------------------------------------------------------------------
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('study', 'reading', 'websites', 'drive')),
  title text not null check (char_length(trim(title)) between 1 and 200),
  url text check (url is null or char_length(url) <= 2000),
  resource_type text not null default 'website' check (
    resource_type in ('website', 'drive', 'pdf', 'article', 'book', 'blog', 'video', 'folder', 'course', 'document', 'other')
  ),
  description text default '',
  category_id uuid references public.categories(id) on delete set null,
  drive_file_id text,
  attachment_path text,
  attachment_name text,
  attachment_size integer,
  thumbnail_url text,
  created_by uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_resources_section on public.resources(section, created_at desc);
create index if not exists idx_resources_category on public.resources(category_id);
create index if not exists idx_resources_created_by on public.resources(created_by);

drop trigger if exists trg_resources_updated_at on public.resources;
create trigger trg_resources_updated_at
  before update on public.resources
  for each row execute function public.handle_updated_at();

create table if not exists public.resource_tags (
  resource_id uuid not null references public.resources(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (resource_id, tag_id)
);

-- -----------------------------------------------------------------------------
-- 7. Notes & Random Stuff (flexible universal notes system)
--    space = 'notes' covers Notes (+), incl. movies, songs, thoughts, reminders.
--    space = 'random' covers Random Stuff (inside jokes, funny memories, quotes).
-- -----------------------------------------------------------------------------
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  space text not null default 'notes' check (space in ('notes', 'random')),
  title text not null check (char_length(trim(title)) between 1 and 200),
  content text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  paper_style text not null default 'cream' check (paper_style in ('cream', 'blush', 'sage', 'butter', 'lined')),
  is_pinned boolean not null default false,
  created_by uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_notes_space on public.notes(space, is_pinned desc, updated_at desc);
create index if not exists idx_notes_category on public.notes(category_id);

drop trigger if exists trg_notes_updated_at on public.notes;
create trigger trg_notes_updated_at
  before update on public.notes
  for each row execute function public.handle_updated_at();

create table if not exists public.note_tags (
  note_id uuid not null references public.notes(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (note_id, tag_id)
);

-- -----------------------------------------------------------------------------
-- 8. Letters & Words (with STRICT author-only private letters)
-- -----------------------------------------------------------------------------
create table if not exists public.letters (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 200),
  body_html text not null default '',
  body_text text not null default '',
  letter_type text not null default 'to_partner' check (
    letter_type in ('to_partner', 'unsent', 'personal', 'appreciation', 'quote')
  ),
  visibility text not null default 'shared' check (visibility in ('shared', 'private')),
  envelope_color text not null default 'blush' check (envelope_color in ('blush', 'cream', 'sage', 'butter', 'lavender')),
  wax_seal text not null default 'rose',
  written_date date not null default current_date,
  created_by uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_letters_visibility on public.letters(visibility, written_date desc);
create index if not exists idx_letters_created_by on public.letters(created_by);

drop trigger if exists trg_letters_updated_at on public.letters;
create trigger trg_letters_updated_at
  before update on public.letters
  for each row execute function public.handle_updated_at();

create table if not exists public.letter_tags (
  letter_id uuid not null references public.letters(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (letter_id, tag_id)
);

-- -----------------------------------------------------------------------------
-- 9. Bucket List
-- -----------------------------------------------------------------------------
create table if not exists public.bucket_items (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text default '',
  category_id uuid references public.categories(id) on delete set null,
  target_date date,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'dream')),
  image_url text,
  image_path text,
  is_completed boolean not null default false,
  completed_at timestamptz,
  completed_by uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bucket_completed on public.bucket_items(is_completed, created_at desc);

drop trigger if exists trg_bucket_updated_at on public.bucket_items;
create trigger trg_bucket_updated_at
  before update on public.bucket_items
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 10. Calendar Events
-- -----------------------------------------------------------------------------
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text default '',
  event_type text not null default 'event' check (
    event_type in ('birthday', 'anniversary', 'important', 'event', 'plan', 'activity')
  ),
  event_date date not null,
  end_date date,
  event_time time,
  is_all_day boolean not null default true,
  is_recurring_yearly boolean not null default false,
  location text default '',
  color text not null default 'rose' check (color in ('rose', 'sage', 'honey', 'lavender', 'terracotta', 'sky')),
  reminder_days_before smallint not null default 3 check (reminder_days_before between 0 and 60),
  created_by uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_calendar_date on public.calendar_events(event_date asc);

drop trigger if exists trg_calendar_updated_at on public.calendar_events;
create trigger trg_calendar_updated_at
  before update on public.calendar_events
  for each row execute function public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 11. Favourites (bookmarks across all sections)
-- -----------------------------------------------------------------------------
create table if not exists public.favourites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  item_type text not null check (item_type in ('resource', 'note', 'letter', 'bucket_item', 'calendar_event')),
  item_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);

create index if not exists idx_favourites_user on public.favourites(user_id, item_type);

-- Helper: prevents leaking private letters through favourites or letter_tags
create or replace function public.can_access_letter(p_letter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.letters
    where id = p_letter_id
      and (
        (visibility = 'shared' and public.is_authorized_member())
        or created_by = auth.uid()
      )
  );
$$;

-- =============================================================================
-- 12. ENABLE ROW LEVEL SECURITY & POLICIES
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.resources enable row level security;
alter table public.resource_tags enable row level security;
alter table public.notes enable row level security;
alter table public.note_tags enable row level security;
alter table public.letters enable row level security;
alter table public.letter_tags enable row level security;
alter table public.bucket_items enable row level security;
alter table public.calendar_events enable row level security;
alter table public.favourites enable row level security;

-- Profiles
drop policy if exists "profiles_select_members" on public.profiles;
create policy "profiles_select_members" on public.profiles
  for select using (public.is_authorized_member() or id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Categories (shared read/write for the 2 authorized members)
drop policy if exists "categories_all_members" on public.categories;
create policy "categories_all_members" on public.categories
  for all using (public.is_authorized_member()) with check (public.is_authorized_member());

-- Tags (shared read/write)
drop policy if exists "tags_all_members" on public.tags;
create policy "tags_all_members" on public.tags
  for all using (public.is_authorized_member()) with check (public.is_authorized_member());

-- Resources (shared read/write)
drop policy if exists "resources_all_members" on public.resources;
create policy "resources_all_members" on public.resources
  for all using (public.is_authorized_member()) with check (public.is_authorized_member());

drop policy if exists "resource_tags_all_members" on public.resource_tags;
create policy "resource_tags_all_members" on public.resource_tags
  for all using (public.is_authorized_member()) with check (public.is_authorized_member());

-- Notes & Random Stuff (shared read/write)
drop policy if exists "notes_all_members" on public.notes;
create policy "notes_all_members" on public.notes
  for all using (public.is_authorized_member()) with check (public.is_authorized_member());

drop policy if exists "note_tags_all_members" on public.note_tags;
create policy "note_tags_all_members" on public.note_tags
  for all using (public.is_authorized_member()) with check (public.is_authorized_member());

-- Letters (STRICT: private letters visible ONLY to author; only author edits/deletes)
drop policy if exists "letters_select_shared_or_author" on public.letters;
create policy "letters_select_shared_or_author" on public.letters
  for select using (
    (visibility = 'shared' and public.is_authorized_member())
    or (created_by = auth.uid() and public.is_authorized_member())
  );

drop policy if exists "letters_insert_author" on public.letters;
create policy "letters_insert_author" on public.letters
  for insert with check (public.is_authorized_member() and created_by = auth.uid());

drop policy if exists "letters_update_author" on public.letters;
create policy "letters_update_author" on public.letters
  for update using (public.is_authorized_member() and created_by = auth.uid())
  with check (public.is_authorized_member() and created_by = auth.uid());

drop policy if exists "letters_delete_author" on public.letters;
create policy "letters_delete_author" on public.letters
  for delete using (public.is_authorized_member() and created_by = auth.uid());

-- Letter tags respect letter visibility
drop policy if exists "letter_tags_select_visible" on public.letter_tags;
create policy "letter_tags_select_visible" on public.letter_tags
  for select using (public.can_access_letter(letter_id));

drop policy if exists "letter_tags_write_author" on public.letter_tags;
create policy "letter_tags_write_author" on public.letter_tags
  for all using (
    exists (select 1 from public.letters where id = letter_id and created_by = auth.uid())
  ) with check (
    exists (select 1 from public.letters where id = letter_id and created_by = auth.uid())
  );

-- Bucket List (shared read/write)
drop policy if exists "bucket_all_members" on public.bucket_items;
create policy "bucket_all_members" on public.bucket_items
  for all using (public.is_authorized_member()) with check (public.is_authorized_member());

-- Calendar Events (shared read/write)
drop policy if exists "calendar_all_members" on public.calendar_events;
create policy "calendar_all_members" on public.calendar_events
  for all using (public.is_authorized_member()) with check (public.is_authorized_member());

-- Favourites (visible to authorized members, EXCEPT private letter favourites stay author-only)
drop policy if exists "favourites_select" on public.favourites;
create policy "favourites_select" on public.favourites
  for select using (
    public.is_authorized_member()
    and (
      item_type <> 'letter'
      or public.can_access_letter(item_id)
    )
  );

drop policy if exists "favourites_insert" on public.favourites;
create policy "favourites_insert" on public.favourites
  for insert with check (
    public.is_authorized_member()
    and user_id = auth.uid()
    and (
      item_type <> 'letter'
      or public.can_access_letter(item_id)
    )
  );

drop policy if exists "favourites_delete" on public.favourites;
create policy "favourites_delete" on public.favourites
  for delete using (
    public.is_authorized_member()
    and (user_id = auth.uid() or (item_type <> 'letter'))
  );

-- =============================================================================
-- 13. Storage Bucket (small uploads only — 5 MB max, private bucket)
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'our-little-world',
  'our-little-world',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880;

drop policy if exists "storage_members_select" on storage.objects;
create policy "storage_members_select" on storage.objects
  for select using (bucket_id = 'our-little-world' and public.is_authorized_member());

drop policy if exists "storage_members_insert" on storage.objects;
create policy "storage_members_insert" on storage.objects
  for insert with check (bucket_id = 'our-little-world' and public.is_authorized_member());

drop policy if exists "storage_members_delete" on storage.objects;
create policy "storage_members_delete" on storage.objects
  for delete using (bucket_id = 'our-little-world' and public.is_authorized_member());

-- =============================================================================
-- 14. Seed Default Categories (idempotent)
-- =============================================================================
insert into public.categories (section, name, icon, color, is_default, sort_order) values
  -- Study Corner
  ('study', 'DSA & Competitive Programming', '🧩', 'sage', true, 1),
  ('study', 'Web Development', '💻', 'sky', true, 2),
  ('study', 'College Notes', '📓', 'honey', true, 3),
  ('study', 'Books & PDFs', '📚', 'rose', true, 4),
  ('study', 'Courses & Tutorials', '🎓', 'lavender', true, 5),
  ('study', 'Useful Study Websites', '🌐', 'beige', true, 6),
  ('study', 'Programming Resources', '⚡', 'terracotta', true, 7),

  -- Reading Corner
  ('reading', 'Reading Websites', '🌍', 'sage', true, 1),
  ('reading', 'Online Books & Articles', '📖', 'rose', true, 2),
  ('reading', 'Blogs', '✍️', 'honey', true, 3),
  ('reading', 'Book Recommendations', '💌', 'lavender', true, 4),
  ('reading', 'Reading Lists', '🔖', 'beige', true, 5),
  ('reading', 'Useful Links', '🔗', 'sky', true, 6),

  -- Websites & Resources
  ('websites', 'Movie Websites', '🎬', 'rose', true, 1),
  ('websites', 'Educational Websites', '🧠', 'sage', true, 2),
  ('websites', 'Entertainment Websites', '✨', 'honey', true, 3),
  ('websites', 'Useful Tools', '🛠️', 'sky', true, 4),
  ('websites', 'Interesting Websites', '🪐', 'lavender', true, 5),

  -- Google Drive
  ('drive', 'Study Materials', '📚', 'sage', true, 1),
  ('drive', 'PDFs & Documents', '📄', 'honey', true, 2),
  ('drive', 'Videos & Recordings', '🎞️', 'rose', true, 3),
  ('drive', 'Shared Folders', '🗂️', 'beige', true, 4),
  ('drive', 'Other Drive Resources', '☁️', 'sky', true, 5),

  -- Notes (+) — includes movies, songs, reminders, thoughts, etc.
  ('notes', 'Movies I Want to Watch', '🎬', 'rose', true, 1),
  ('notes', 'Things to Remember', '📌', 'honey', true, 2),
  ('notes', 'Random Thoughts', '💭', 'lavender', true, 3),
  ('notes', 'Future Plans', '🌙', 'sage', true, 4),
  ('notes', 'Songs to Listen To', '🎵', 'sky', true, 5),
  ('notes', 'Recommendations', '🌟', 'terracotta', true, 6),
  ('notes', 'Things We Want to Try', '🍵', 'beige', true, 7),
  ('notes', 'Important Information', '🔐', 'rose', true, 8),
  ('notes', 'Funny Conversations', '😄', 'honey', true, 9),

  -- Bucket List
  ('bucket', 'Places to Visit', '🗺️', 'sage', true, 1),
  ('bucket', 'Food to Try', '🍰', 'rose', true, 2),
  ('bucket', 'Things to Experience', '✨', 'honey', true, 3),
  ('bucket', 'Adventures', '⛰️', 'terracotta', true, 4),
  ('bucket', 'Challenges', '🏆', 'lavender', true, 5),
  ('bucket', 'Personal Goals', '🌱', 'sky', true, 6),
  ('bucket', 'Future Plans', '🏡', 'beige', true, 7),

  -- Random Stuff
  ('random', 'Inside Jokes', '🤭', 'rose', true, 1),
  ('random', 'Random Lists', '📝', 'honey', true, 2),
  ('random', 'Favourite Things', '💖', 'rose', true, 3),
  ('random', 'Quotes', '🪶', 'lavender', true, 4),
  ('random', 'Interesting Discoveries', '🔭', 'sage', true, 5),
  ('random', 'Funny Memories', '📸', 'terracotta', true, 6),
  ('random', 'Miscellaneous Notes', '🧺', 'beige', true, 7)
on conflict (section, name) do nothing;

-- =============================================================================
-- 15. Optional: Store initial SHA-256 hash of passcode '1120' in world_config
--     (Replace the passcode via Settings -> Security after first login.)
-- =============================================================================
insert into public.world_config (key, value)
values ('passcode_sha256', encode(digest('1120', 'sha256'), 'hex'))
on conflict (key) do nothing;

-- =============================================================================
-- 16. Explicit Grants (required for newer Supabase projects)
--     RLS still enforces every access rule & author-only private letters.
-- =============================================================================
grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on
  public.profiles,
  public.categories,
  public.tags,
  public.resources,
  public.resource_tags,
  public.notes,
  public.note_tags,
  public.letters,
  public.letter_tags,
  public.bucket_items,
  public.calendar_events,
  public.favourites
to authenticated;

grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on function public.is_authorized_member() to authenticated, service_role;
grant execute on function public.can_access_letter(uuid) to authenticated, service_role;

-- Keep server-only passcode config completely inaccessible to client roles
revoke all on public.world_config from anon, authenticated;
grant select, insert, update, delete on public.world_config to service_role;

-- =============================================================================
-- 17. Enable Realtime Sync for cross-device updates (safe if already added)
-- =============================================================================
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'categories',
    'resources',
    'notes',
    'letters',
    'bucket_items',
    'calendar_events',
    'favourites'
  ] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;
