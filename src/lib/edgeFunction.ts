/**
 * Extract structured `{ error?: string }` from a Supabase `functions.invoke` error.
 * In `@supabase/supabase-js` v2, any non-2xx Edge Function response (400, 409, 429…)
 * returns `{ data: null, error: FunctionsHttpError }` where `error.context` is the raw `Response`.
 */
export async function extractEdgeErrorCode(invokeError: unknown): Promise<{
  errorCode: string | null
  status: number | null
}> {
  if (!invokeError || typeof invokeError !== 'object') {
    return { errorCode: null, status: null }
  }

  const context = (invokeError as { context?: unknown }).context
  if (!context || typeof context !== 'object') {
    return { errorCode: null, status: null }
  }

  const response = context as Partial<Response>
  const status = typeof response.status === 'number' ? response.status : null

  if (typeof response.clone === 'function') {
    try {
      const json = (await response.clone().json()) as { error?: unknown } | null
      if (json && typeof json.error === 'string') {
        return { errorCode: json.error, status }
      }
    } catch {
      // Response body was not JSON
    }
  } else if (typeof response.json === 'function') {
    try {
      const json = (await response.json()) as { error?: unknown } | null
      if (json && typeof json.error === 'string') {
        return { errorCode: json.error, status }
      }
    } catch {
      // Response body was not JSON
    }
  }

  return { errorCode: null, status }
}
