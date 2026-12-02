// Shared HTTP fetch client with uniform { ok, data | error } unwrapping and timeout handling

export class ApiError extends Error {
  constructor(message, { status = 0, payload = null } = {}) {
    super(message || 'API request failed')
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

function buildUrl(path, query) {
  const normalizedPath = path.startsWith('/api') || path.startsWith('http')
    ? path
    : `/api${path.startsWith('/') ? path : `/${path}`}`

  if (!query || typeof query !== 'object') return normalizedPath

  const params = new URLSearchParams()
  Object.entries(query).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      params.append(key, String(val))
    }
  })
  const qs = params.toString()
  if (!qs) return normalizedPath
  return normalizedPath.includes('?') ? `${normalizedPath}&${qs}` : `${normalizedPath}?${qs}`
}

export async function request(path, options = {}) {
  const {
    method = 'GET',
    body,
    query,
    headers = {},
    timeoutMs = 10000,
    signal,
  } = options

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  if (signal) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', () => controller.abort(), { once: true })
  }

  const finalHeaders = {
    Accept: 'application/json',
    ...headers,
  }

  const init = {
    method,
    headers: finalHeaders,
    signal: controller.signal,
  }

  if (body !== undefined && method !== 'GET' && method !== 'HEAD') {
    if (body instanceof FormData) {
      init.body = body
    } else {
      if (!finalHeaders['Content-Type']) {
        finalHeaders['Content-Type'] = 'application/json'
      }
      init.body = typeof body === 'string' ? body : JSON.stringify(body)
    }
  }

  try {
    const res = await fetch(buildUrl(path, query), init)
    const contentType = res.headers.get('content-type') || ''
    const isJson = contentType.includes('application/json')
    const payload = isJson ? await res.json().catch(() => null) : await res.text().catch(() => null)

    if (!res.ok) {
      const msg =
        (payload && typeof payload === 'object' && (payload.error || payload.message)) ||
        (typeof payload === 'string' && payload) ||
        `HTTP ${res.status} ${res.statusText}`
      throw new ApiError(msg, { status: res.status, payload })
    }

    if (payload && typeof payload === 'object' && Object.prototype.hasOwnProperty.call(payload, 'ok')) {
      if (!payload.ok) {
        throw new ApiError(payload.error || payload.message || 'Request returned ok: false', {
          status: res.status,
          payload,
        })
      }
      return payload.data
    }

    return payload
  } catch (err) {
    if (err instanceof ApiError) throw err
    if (err.name === 'AbortError') {
      throw new ApiError('Request timed out', { status: 408 })
    }
    throw new ApiError(err.message || 'Network error', { status: 0 })
  } finally {
    clearTimeout(timeoutId)
  }
}

export const apiClient = {
  request,
  get: (path, options = {}) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options = {}) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options = {}) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options = {}) => request(path, { ...options, method: 'DELETE' }),
}

export default apiClient
