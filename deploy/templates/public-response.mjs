const redirects = new Set([301, 302, 303, 307, 308])

export class PublicResponseError extends Error {
  constructor(message, retryable = false) {
    super(message)
    this.retryable = retryable
  }
}

/**
 * @param {string} input
 * @param {string} origin
 * @param {{ signal?: AbortSignal, request?: (url: URL, init: RequestInit) => Promise<Response> }} [options]
 */
export async function getPublicResponse(input, origin, { signal, request = fetch } = {}) {
  let url = new URL(input)
  for (let hops = 0; hops <= 5; hops++) {
    if (url.origin !== origin || url.username || url.password) {
      throw new PublicResponseError(`Unexpected origin: ${url.origin}`)
    }
    let response
    try {
      const timeout = AbortSignal.timeout(12_000)
      response = await request(url, { redirect: 'manual', signal: signal ? AbortSignal.any([signal, timeout]) : timeout })
    } catch (error) {
      throw new PublicResponseError(`${url.href}: ${error.message}`, true)
    }
    if (response.status === 200) return response
    await response.body?.cancel()
    const location = response.headers.get('location')
    if (!redirects.has(response.status) || !location) {
      throw new PublicResponseError(`${url.href}: HTTP ${response.status}`, response.status === 429 || response.status >= 500)
    }
    url = new URL(location, url)
  }
  throw new PublicResponseError(`Too many redirects: ${input}`)
}
