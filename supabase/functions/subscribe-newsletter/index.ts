import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'
import {
  getClientIp,
  getCorsHeaders,
  hashValue,
  isOriginAllowed,
  jsonResponse,
} from '../_shared/cors.ts'

interface SubscribeBody {
  email?: string
  locale?: string
  source?: string
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) })
  }

  if (!isOriginAllowed(req)) {
    return jsonResponse({ error: 'forbidden' }, 403, req)
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'method_not_allowed' }, 405, req)
  }

  let body: SubscribeBody
  try {
    body = await req.json()
  } catch {
    return jsonResponse({ error: 'validation' }, 400, req)
  }

  const email = body.email?.trim().toLowerCase() ?? ''
  const locale = body.locale === 'en' ? 'en' : 'fr'
  const source = ['portfolio', 'contact', 'game'].includes(body.source ?? '')
    ? body.source
    : 'portfolio'

  if (!isValidEmail(email) || email.length > 254) {
    return jsonResponse({ error: 'validation' }, 400, req)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const ipSalt = Deno.env.get('IP_HASH_SALT') ?? 'portfolio-newsletter'

  if (!supabaseUrl || !serviceKey) {
    console.error('[subscribe-newsletter] Missing Supabase env')
    return jsonResponse({ error: 'server_error' }, 500, req)
  }

  const supabase = createClient(supabaseUrl, serviceKey)
  const clientIp = getClientIp(req)
  const ipHash = await hashValue(clientIp, ipSalt)

  // Rate limiting: 5 subscriptions per hour per IP
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const maxPerHour = Number.parseInt(Deno.env.get('NEWSLETTER_RATE_LIMIT_MAX') ?? '5', 10)

  const { count, error: countError } = await supabase
    .from('newsletter_subscribers')
    .select('*', { count: 'exact', head: true })
    .eq('ip_hash', ipHash)
    .gte('subscribed_at', oneHourAgo)

  if (countError) {
    console.error('[subscribe-newsletter] Rate limit check failed:', countError)
    return jsonResponse({ error: 'server_error' }, 500, req)
  }

  if ((count ?? 0) >= maxPerHour) {
    return jsonResponse({ error: 'rate_limit' }, 429, req)
  }

  const { data: existing } = await supabase
    .from('newsletter_subscribers')
    .select('id, unsubscribed_at')
    .eq('email', email)
    .maybeSingle()

  if (existing && !existing.unsubscribed_at) {
    return jsonResponse({ error: 'already_subscribed' }, 409, req)
  }

  if (existing?.unsubscribed_at) {
    const { error } = await supabase
      .from('newsletter_subscribers')
      .update({
        locale,
        source,
        subscribed_at: new Date().toISOString(),
        unsubscribed_at: null,
        ip_hash: ipHash,
      })
      .eq('id', existing.id)

    if (error) {
      console.error('[subscribe-newsletter] resubscribe failed:', error.message)
      return jsonResponse({ error: 'server_error' }, 500, req)
    }

    return jsonResponse({ success: true }, 200, req)
  }

  const { error } = await supabase.from('newsletter_subscribers').insert({
    email,
    locale,
    source,
    ip_hash: ipHash,
  })

  if (error) {
    if (error.code === '23505') {
      return jsonResponse({ error: 'already_subscribed' }, 409, req)
    }
    console.error('[subscribe-newsletter] insert failed:', error.message)
    return jsonResponse({ error: 'server_error' }, 500, req)
  }

  return jsonResponse({ success: true }, 200, req)
})
