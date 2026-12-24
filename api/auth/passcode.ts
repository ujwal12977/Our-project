import crypto from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

interface VercelReq {
  method?: string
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

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const partner1Email = process.env.PARTNER_1_EMAIL
  const partner2Email = process.env.PARTNER_2_EMAIL
  const fallbackPasscode = process.env.WORLD_PASSCODE || '1120'

  if (!supabaseUrl || !anonKey || !serviceRoleKey || !partner1Email || !partner2Email) {
    return res.status(503).json({
      error: 'Server authentication is not configured yet. Please check your environment variables.',
    })
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) as {
    passcode?: string
    slot?: number
  }

  const passcode = String(body.passcode || '').trim()
  const slot = Number(body.slot)

  if (!passcode || (slot !== 1 && slot !== 2)) {
    return res.status(400).json({ error: 'Please select who you are and enter the shared passcode.' })
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // Check hashed passcode stored in world_config first, fall back to WORLD_PASSCODE env var
  const { data: configRow } = await admin
    .from('world_config')
    .select('value')
    .eq('key', 'passcode_sha256')
    .maybeSingle()

  const expectedHash = configRow?.value || sha256Hex(fallbackPasscode)
  const providedHash = sha256Hex(passcode)

  if (!safeEqualHex(providedHash, expectedHash)) {
    return res.status(401).json({ error: 'Incorrect passcode. Please try again ♡' })
  }

  const targetEmail = slot === 1 ? partner1Email.trim().toLowerCase() : partner2Email.trim().toLowerCase()

  // Generate a magic link server-side and exchange it immediately for a real Supabase session JWT
  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email: targetEmail,
  })

  if (linkError || !linkData?.properties?.hashed_token) {
    return res.status(401).json({
      error: `Authorized account for slot ${slot} was not found in Supabase Auth. Please create it in your dashboard first.`,
    })
  }

  const anonClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data: sessionData, error: verifyError } = await anonClient.auth.verifyOtp({
    token_hash: linkData.properties.hashed_token,
    type: 'magiclink',
  })

  if (verifyError || !sessionData.session || !sessionData.user) {
    return res.status(500).json({ error: 'Could not establish session. Please try again.' })
  }

  // Ensure profile exists for this authorized slot
  await admin.from('profiles').upsert(
    {
      id: sessionData.user.id,
      slot,
      display_name:
        slot === 1
          ? process.env.VITE_PARTNER_1_LABEL || 'Person 1'
          : process.env.VITE_PARTNER_2_LABEL || 'Person 2',
      avatar_emoji: slot === 1 ? '🌸' : '🌿',
      color_theme: slot === 1 ? 'rose' : 'sage',
    },
    { onConflict: 'id', ignoreDuplicates: true },
  )

  return res.status(200).json({
    session: {
      access_token: sessionData.session.access_token,
      refresh_token: sessionData.session.refresh_token,
    },
    user: sessionData.user,
  })
}
