// Optional Supabase Edge Function alternative to api/auth/passcode.ts
// Deploy with: supabase functions deploy passcode-login
// Secrets required: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
//                   PARTNER_1_EMAIL, PARTNER_2_EMAIL, WORLD_PASSCODE

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const { passcode, slot } = await req.json()
  const cleanCode = String(passcode || '').trim()
  const slotNum = Number(slot)

  if (!cleanCode || (slotNum !== 1 && slotNum !== 2)) {
    return new Response(JSON.stringify({ error: 'Select a person and enter the passcode.' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const targetEmail =
    slotNum === 1 ? Deno.env.get('PARTNER_1_EMAIL') : Deno.env.get('PARTNER_2_EMAIL')
  const fallbackPasscode = Deno.env.get('WORLD_PASSCODE') || '1120'

  if (!targetEmail) {
    return new Response(JSON.stringify({ error: 'Authorized emails not configured.' }), {
      status: 503,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data: configRow } = await admin
    .from('world_config')
    .select('value')
    .eq('key', 'passcode_sha256')
    .maybeSingle()

  const expectedHash = configRow?.value || (await sha256Hex(fallbackPasscode))
  const providedHash = await sha256Hex(cleanCode)

  if (!timingSafeEqual(providedHash, expectedHash)) {
    return new Response(JSON.stringify({ error: 'Incorrect passcode ♡' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email: targetEmail,
  })
  if (linkError || !linkData?.properties?.hashed_token) {
    return new Response(JSON.stringify({ error: 'Authorized user not found.' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const anon = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { data: sessionData, error: verifyErr } = await anon.auth.verifyOtp({
    token_hash: linkData.properties.hashed_token,
    type: 'magiclink',
  })

  if (verifyErr || !sessionData.session) {
    return new Response(JSON.stringify({ error: 'Failed to create session.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  return new Response(
    JSON.stringify({
      session: {
        access_token: sessionData.session.access_token,
        refresh_token: sessionData.session.refresh_token,
      },
      user: sessionData.user,
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  )
})
