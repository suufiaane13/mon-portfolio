import { describe, expect, it } from 'vitest'
import { extractEdgeErrorCode } from './edgeFunction'

describe('extractEdgeErrorCode', () => {
  it('extracts JSON error code and status from a Response context', async () => {
    const response = new Response(JSON.stringify({ error: 'rate_limit' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    })
    const result = await extractEdgeErrorCode({ context: response })
    expect(result).toEqual({ errorCode: 'rate_limit', status: 429 })
  })

  it('extracts 409 already_subscribed from a Response context', async () => {
    const response = new Response(JSON.stringify({ error: 'already_subscribed' }), {
      status: 409,
      headers: { 'Content-Type': 'application/json' },
    })
    const result = await extractEdgeErrorCode({ context: response })
    expect(result).toEqual({ errorCode: 'already_subscribed', status: 409 })
  })

  it('handles non-JSON response bodies gracefully', async () => {
    const response = new Response('Gateway Timeout', { status: 504 })
    const result = await extractEdgeErrorCode({ context: response })
    expect(result).toEqual({ errorCode: null, status: 504 })
  })

  it('returns nulls for unknown error shapes', async () => {
    expect(await extractEdgeErrorCode(null)).toEqual({ errorCode: null, status: null })
    expect(await extractEdgeErrorCode(new Error('network'))).toEqual({
      errorCode: null,
      status: null,
    })
  })
})
