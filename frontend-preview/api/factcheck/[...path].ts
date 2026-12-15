const ALLOWED_ENDPOINTS = new Set(['model-info', 'youtube-preview', 'verify'])
const UPSTREAM_TIMEOUT_MS = 55_000

function jsonResponse(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  })
}

async function proxyHandler(request: Request): Promise<Response> {
  const backendBase = (process.env.FACTCHECK_BACKEND_URL || '').trim().replace(/\/+$/u, '')
  if (!backendBase || !/^https?:\/\//u.test(backendBase)) {
    return jsonResponse(
      {
        code: 'BACKEND_NOT_CONFIGURED',
        detail: 'Layanan AI FactCheck belum dihubungkan pada konfigurasi server (FACTCHECK_BACKEND_URL).',
      },
      503,
    )
  }

  const incomingUrl = new URL(request.url)
  const suffix = incomingUrl.pathname.replace(/^\/api\/factcheck\/?/u, '').replace(/\/+$/u, '')
  if (!ALLOWED_ENDPOINTS.has(suffix)) {
    return jsonResponse({ code: 'ENDPOINT_NOT_FOUND', detail: 'Endpoint AI FactCheck tidak dikenali.' }, 404)
  }

  const targetUrl = `${backendBase}/api/factcheck/${suffix}${incomingUrl.search}`
  const forwardHeaders = new Headers()
  const contentType = request.headers.get('content-type')
  if (contentType) forwardHeaders.set('content-type', contentType)
  const authorization = request.headers.get('authorization')
  if (authorization) forwardHeaders.set('authorization', authorization)
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) forwardHeaders.set('x-forwarded-for', forwardedFor)
  forwardHeaders.set('accept', 'application/json')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS)

  try {
    const hasBody = request.method !== 'GET' && request.method !== 'HEAD'
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers: forwardHeaders,
      body: hasBody ? await request.arrayBuffer() : undefined,
      signal: controller.signal,
    })

    const responseHeaders = new Headers()
    responseHeaders.set('Content-Type', upstream.headers.get('content-type') || 'application/json; charset=utf-8')
    responseHeaders.set('Cache-Control', 'no-store, no-cache, must-revalidate')

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    })
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return jsonResponse(
        {
          code: 'UPSTREAM_TIMEOUT',
          detail: 'Server AI FactCheck melebihi batas waktu respons. Jika layanan baru bangun dari mode tidur, coba ulangi sebentar lagi.',
        },
        504,
      )
    }
    return jsonResponse(
      {
        code: 'UPSTREAM_UNREACHABLE',
        detail: 'Server AI FactCheck sedang tidak dapat dijangkau. Coba beberapa saat lagi.',
      },
      502,
    )
  } finally {
    clearTimeout(timer)
  }
}

export async function GET(request: Request): Promise<Response> {
  return proxyHandler(request)
}

export async function POST(request: Request): Promise<Response> {
  return proxyHandler(request)
}
