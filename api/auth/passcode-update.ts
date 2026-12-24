import crypto from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

interface VercelReq {
  method?: string
  headers: Record<string, string | string[] | undefined>
  body?: unknown
}

interface VercelRes {
  status: (code: number) => VercelRes
  json: (data: unknown) => void
  setHeader: (name: string, value: string) => void
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex')
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return res.status(503).json({ error: 'Server environment variables are not configured.' })
  }

  const authHeader = String(req.headers.authorization || '')
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' })
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { data: userData, error: userErr } = await userClient.auth.getUser()
  if (userErr || !userData.user) {
    return res.status(401).json({ error: 'Invalid or expired session.' })
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // Confirm caller is one of the 2 authorized members
  const { data: profile } = await admin
    .from('profiles')
    .select('id')
    .eq('id', userData.user.id)
    .maybeSingle()

  if (!profile) {
    return res.status(403).json({ error: 'Not authorized to change the passcode.' })
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) as {
    newPasscode?: string
  }
  const newPasscode = String(body.newPasscode || '').trim()
  if (newPasscode.length < 4 || newPasscode.length > 64) {
    return res.status(400).json({ error: 'Passcode must be between 4 and 64 characters.' })
  }

  const { error: updateErr } = await admin.from('world_config').upsert(
    {
      key: 'passcode_sha256',
      value: sha256Hex(newPasscode),
      updated_by: userData.user.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' },
  )

  if (updateErr) {
    return res.status(500).json({ error: 'Failed to update passcode.' })
  }

  return res.status(200).json({ ok: true })
}
