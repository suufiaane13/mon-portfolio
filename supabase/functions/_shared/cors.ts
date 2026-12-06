const DEFAULT_ALLOWED_ORIGINS = [
  'https://suufiaane.vercel.app',
  'https://mon-portfolio-suufiaane13.vercel.app',
  'https://suufiaane.netlify.app',
]

function getAllowedOrigins(): string[] {
  const extra = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const isLocal =
    Deno.env.get('ALLOW_LOCALHOST') === 'true' ||
    supabaseUrl.startsWith('http://127.0.0.1') ||
    supabaseUrl.startsWith('http://localhost')

  const localOrigins = isLocal ? ['http://localhost:5173', 'http://127.0.0.1:5173'] : []

  return [...DEFAULT_ALLOWED_ORIGINS, ...extra, ...localOrigins]
}

export function getCorsHeaders(req?: Request): Record<string, string> {
  const origin = req?.headers?.get('origin') ?? ''
  const allowedList = getAllowedOrigins()
  const allowed = allowedList.includes(origin) ? origin : allowedList[0]

  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS',
    Vary: 'Origin',
  }
}

export function isOriginAllowed(req: Request): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return true // same-origin / curl / server-to-server
  return getAllowedOrigins().includes(origin)
}

export function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
  req?: Request,
  extraHeaders: Record<string, string> = {},
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...getCorsHeaders(req),
      ...extraHeaders,
      'Content-Type': 'application/json',
    },
  })
}

export function getClientIp(req: Request): string {
  return (
    req.headers.get('cf-connecting-ip')?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  )
}

export async function hashValue(value: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${value}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}
