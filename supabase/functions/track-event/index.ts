import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'
import {
  getClientIp,
  getCorsHeaders,
  hashValue,
  isOriginAllowed,
  jsonResponse,
} from '../_shared/cors.ts'

const ALLOWED_EVENTS = new Set([
  'page_view',
  'section_view',
  'project_click',
  'cv_download',
  'contact_submit',
  'game_win',
  'game_score_submit',
  'game_chess_start',
  'game_chess_win',
  'game_chess_draw',
  'lang_switch',
  'theme_switch',
  'chat_query',
  'guide_topic',
])

const MAX_METADATA_BYTES = 2048

interface TrackEventBody {
  event_type?: string
  path?: string
  section_id?: string
  project_id?: string
  locale?: string
  metadata?: Record<string, unknown>
  session_id?: string
  website?: string
}

function sanitizeText(value: string | undefined, maxLength: number) {
  const trimmed = value?.trim() ?? ''
  if (!trimmed) return null
  return trimmed.slice(0, maxLength)
}

function validatePayload(body: TrackEventBody) {
  const eventType = body.event_type?.trim() ?? ''
  if (!ALLOWED_EVENTS.has(eventType)) return null

  const locale = body.locale === 'en' || body.locale === 'fr' ? body.locale : null
  const path = sanitizeText(body.path, 200)
  const sectionId = sanitizeText(body.section_id, 80)
  const projectId = sanitizeText(body.project_id, 80)
  const sessionId = sanitizeText(body.session_id, 64)

  let metadata: Record<string, unknown> = {}
  if (body.metadata && typeof body.metadata === 'object' && !Array.isArray(body.metadata)) {
    const serialized = JSON.stringify(body.metadata)
    if (serialized.length > MAX_METADATA_BYTES) return null
    metadata = body.metadata
  }

  return { eventType, locale, path, sectionId, projectId, sessionId, metadata }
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

  try {
    const body = (await req.json()) as TrackEventBody

    if (body.website?.trim()) {
      return jsonResponse({ success: true }, 200, req)
    }

    const payload = validatePayload(body)
    if (!payload) {
      return jsonResponse({ error: 'validation' }, 400, req)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[track-event] Missing Supabase environment variables')
      return jsonResponse({ error: 'server_misconfigured' }, 500, req)
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey)
    const salt = Deno.env.get('IP_HASH_SALT') ?? 'portfolio-events'

    const ip = getClientIp(req)
    const ipHash = await hashValue(ip, salt)
    const sessionHash = payload.sessionId ? await hashValue(payload.sessionId, salt) : null

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
    const maxPerHour = Number.parseInt(Deno.env.get('EVENT_RATE_LIMIT_MAX') ?? '120', 10)

    // Always rate-limit by IP hash so callers cannot bypass limits by omitting or rotating session_id
    const { count: ipCount, error: ipCountError } = await supabase
      .from('portfolio_events')
      .select('*', { count: 'exact', head: true })
      .eq('ip_hash', ipHash)
      .gte('created_at', oneHourAgo)

    if (ipCountError) {
      console.error('[track-event] IP rate limit check failed:', ipCountError)
      return jsonResponse({ error: 'database_error' }, 500, req)
    }

    if ((ipCount ?? 0) >= maxPerHour) {
      return jsonResponse({ success: true, skipped: 'rate_limit' }, 200, req)
    }

    const userAgent = req.headers.get('user-agent')

    const { error: insertError } = await supabase.from('portfolio_events').insert({
      event_type: payload.eventType,
      path: payload.path,
      section_id: payload.sectionId,
      project_id: payload.projectId,
      locale: payload.locale,
      metadata: payload.metadata,
      session_hash: sessionHash,
      ip_hash: ipHash,
      user_agent: userAgent?.slice(0, 500) ?? null,
    })

    if (insertError) {
      console.error('[track-event] Insert failed:', insertError)
      return jsonResponse({ error: 'database_error' }, 500, req)
    }

    return jsonResponse({ success: true }, 200, req)
  } catch (error) {
    console.error('[track-event] Unexpected error:', error)
    return jsonResponse({ error: 'internal_error' }, 500, req)
  }
})
