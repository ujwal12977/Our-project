# Our Little World ♡

A cozy, private two-person digital scrapbook for organizing study resources, reading materials, websites, Google Drive links, flexible notes, letters, bucket lists, important dates, random thoughts, and memories worth keeping.

**One little world. Two people. Everything worth keeping. ♡**

---

## ✨ Features

- **Cozy Scrapbook Aesthetic** — Cream, ivory, beige, sage, butter, and dusty pink palette; Polaroid cards, washi tape accents, subtle paper textures, floral doodles, handwritten headings (`Caveat`), editorial serif titles (`Playfair Display`), and readable body copy (`Nunito`).
- **Two-Person Authentication & Privacy** — Real server-side passcode authentication (`1120` initial passcode via `/api/auth/passcode` + Supabase Auth JWT) and standard Email/Password sign-in, strict PostgreSQL Row Level Security (RLS), hard 2-member cap on `public.profiles`, and **author-only private letters** (including private-letter protection inside `favourites` and `letter_tags`).
- **Dashboard** — Greeting, current date, global search bar, Quick Add (`+`), Random Memory jar, recently added items, favourites, upcoming important dates, and quick corner cards.
- **Study Corner** — DSA & Competitive Programming, Web Development, College Notes, Books & PDFs, Courses & Tutorials, Useful Study Websites, Programming Resources, plus custom categories, Drive links, small PDF/image attachments (≤ 5 MB), tags, search, filter, sort, and favourites.
- **Reading Corner** — Reading websites, online books & articles, blogs, book recommendations, reading lists, and useful links.
- **Websites & Resources** — Movie sites, educational sites, entertainment, useful tools, and interesting websites with one-click **Open Website** buttons.
- **Google Drive** — Organize study materials, PDFs, videos, recordings, and shared folders by pasting Google Drive links. **Never duplicates large files into Supabase.**
- **Notes (+)** — Universal flexible notebook (including Movies I Want to Watch, Songs to Listen To, Things to Remember, Random Thoughts, Future Plans, Recommendations, Things We Want to Try, Important Information, Funny Conversations, and custom categories). Includes paper styles, pinning, tags, favourites, search, filter, and sort. *(No separate movie/music sections — kept cleanly in Notes.)*
- **Letters & Words** — Envelope & wax-seal styling, TipTap rich text editor, DOMPurify HTML sanitization, letters to each other, unsent letters, personal thoughts, appreciation notes, favourite quotes, and **strictly private author-only letters**.
- **Our Bucket List** — Polaroid dream cards, categories, target dates, priorities, image URLs or small uploads, completion checkboxes, and progress bar.
- **Calendar** — Monthly grid, birthdays, anniversaries, important dates, plans, yearly recurrence, and in-app upcoming reminders.
- **Random Stuff** — Inside jokes, random lists, favourite things, quotes, discoveries, and funny memories.
- **Special Features** — Global Search, Random Memory modal, chronological Timeline, unified Favourites page, persistent floating Quick Add (`+`) button, JSON backup export, and real-time cross-device sync via Supabase Realtime.

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide Icons, TipTap Rich Text Editor, DOMPurify, `date-fns`
- **Backend / Database / Auth / Storage:** Supabase (PostgreSQL + Auth + Row Level Security + Realtime + private Storage bucket limited to 5 MB uploads)
- **Serverless Auth Endpoints & Hosting:** Vercel (`api/auth/passcode.ts`, `api/auth/passcode-update.ts`) — plus an optional Supabase Edge Function (`supabase/functions/passcode-login/index.ts`)

---

## 🚀 Local Installation

```bash
npm install
npm run dev
```

The app starts at `http://localhost:5173`.

> **Without Supabase configured yet:** The app runs in an explicitly labeled **Local Preview Mode** (passcode `1120`) using browser storage so you can immediately explore every feature and even switch between Person 1 and Person 2 to test private-letter visibility. You can also click **"Load sample scrapbook"** on the empty dashboard or Settings page to preview example cards. For real multi-device sync, server-side auth, and database-enforced RLS, follow the Supabase setup below.

---

## 🗄️ Supabase Setup (Free Plan Friendly)

1. **Create a Supabase project** at https://supabase.com.
2. **Run the database schema:**
   - Open **SQL Editor** in your Supabase dashboard.
   - Paste and run the full contents of [`supabase/schema.sql`](./supabase/schema.sql).
   - This creates all tables (`profiles`, `world_config`, `categories`, `tags`, `resources`, `resource_tags`, `notes`, `note_tags`, `letters`, `letter_tags`, `bucket_items`, `calendar_events`, `favourites`), triggers (2-member cap + `updated_at`), strict RLS policies, author-only private letter rules, the private `our-little-world` storage bucket (5 MB max), default categories, and the initial hashed passcode (`1120`).
3. **Create your 2 authorized user accounts:**
   - Go to **Authentication → Users → Add user**.
   - Create Person 1's account and Person 2's account (use strong unique passwords).
   - Note: Each user's `profiles` row is automatically created on their first passcode login via `/api/auth/passcode`, or you can insert them manually in SQL Editor:
     ```sql
     insert into public.profiles (id, slot, display_name, avatar_emoji, color_theme)
     values
       ('<USER_1_UUID>', 1, 'Person 1', '🌸', 'rose'),
       ('<USER_2_UUID>', 2, 'Person 2', '🌿', 'sage');
     ```
4. **Configure Storage Optimization:**
   - Keep large PDFs, lecture recordings, and videos in **Google Drive** and paste their links into **Google Drive** or **Study Corner**.
   - Supabase Storage is reserved only for small images/PDFs (≤ 5 MB).

---

## 🔐 Environment Variables

Copy `.env.example` to `.env.local` for local development (never commit `.env.local`):

```env
# Safe for browser (public anon key protected by RLS)
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key

# SECRET — server-side / Vercel Serverless Functions ONLY (never prefix with VITE_)
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Shared passcode (initial: 1120; rotate anytime inside Settings -> Security)
WORLD_PASSCODE=1120

# Emails of your 2 authorized Supabase Auth accounts
PARTNER_1_EMAIL=person1@example.com
PARTNER_2_EMAIL=person2@example.com

# Optional login button labels
VITE_PARTNER_1_LABEL=Person 1
VITE_PARTNER_2_LABEL=Person 2
```

> **Note:** When running locally with `npm run dev`, Vite does not execute `api/` serverless functions — you can either sign in with **Email & Password** on the login page, or run `vercel dev` to test `/api/auth/passcode` locally.

---

## ☁️ Deploying to Vercel

1. Push this repository to GitHub/GitLab.
2. Import the project in [Vercel](https://vercel.com).
3. Build settings (auto-detected):
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add **all** environment variables from `.env.example` in **Vercel Project Settings → Environment Variables**.
5. Deploy! `vercel.json` handles SPA routing, `/api/*` passthrough, and security headers automatically.

### Optional: Supabase Edge Function instead of Vercel API

If you prefer hosting passcode verification inside Supabase, deploy [`supabase/functions/passcode-login/index.ts`](./supabase/functions/passcode-login/index.ts):

```bash
supabase functions deploy passcode-login
supabase secrets set SUPABASE_URL=... SUPABASE_ANON_KEY=... SUPABASE_SERVICE_ROLE_KEY=... PARTNER_1_EMAIL=... PARTNER_2_EMAIL=... WORLD_PASSCODE=1120
```

---

## 🔒 Security Summary

- **No frontend password secrets:** The shared passcode (`1120`) is verified server-side via SHA-256 + `crypto.timingSafeEqual`, and returns a real Supabase Auth JWT session.
- **No service role key in client bundle:** `SUPABASE_SERVICE_ROLE_KEY` lives strictly inside `api/auth/*` (or Edge Function).
- **Private letters stay private:** Both PostgreSQL RLS (`letters_select_shared_or_author`, `can_access_letter`) and client-side filtering prevent the other person from reading, editing, deleting, or seeing favourited private letters.
- **HTML sanitization:** Letter bodies rendered via tip-tap HTML are sanitized with `DOMPurify`.
- **Two-person cap:** Database trigger `trg_profiles_limit` rejects creating more than 2 profiles.

---

Made with warmth & paper textures for **Our Little World ♡**.
