import { NextRequest, NextResponse } from 'next/server'
import { translateEnToRuManyDirect } from '@/lib/translateEnRu'

export const runtime = 'nodejs'

const MAX_BATCH = 40
const MAX_CHARS = 12000
const RATE_WINDOW_MS = 60_000
const RATE_LIMIT = 30
const MAX_RATE_KEYS = 2000

const rateHits = new Map<string, number[]>()

function isCrossSiteRequest(req: NextRequest): boolean {
  const secFetchSite = req.headers.get('sec-fetch-site')
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return true
  }
  const origin = req.headers.get('origin')
  if (origin) {
    try {
      if (new URL(origin).origin !== req.nextUrl.origin) return true
    } catch {
      return true
    }
  }
  return false
}

function isRateLimited(req: NextRequest): boolean {
  const forwarded = req.headers.get('x-forwarded-for')
  const ip =
    forwarded?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    'unknown'
  const now = Date.now()
  const cutoff = now - RATE_WINDOW_MS
  const prev = rateHits.get(ip)
  const recent = prev ? prev.filter((ts) => ts > cutoff) : []
  if (recent.length >= RATE_LIMIT) {
    rateHits.set(ip, recent)
    return true
  }
  recent.push(now)
  if (!rateHits.has(ip) && rateHits.size >= MAX_RATE_KEYS) {
    const oldest = rateHits.keys().next().value
    if (oldest !== undefined) rateHits.delete(oldest)
  }
  rateHits.set(ip, recent)
  return false
}

export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }
  if (isRateLimited(req)) {
    return NextResponse.json({ error: 'too many requests' }, { status: 429 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'bad json' }, { status: 400 })
  }

  const texts = (body as { texts?: unknown })?.texts
  if (!Array.isArray(texts) || texts.some((t) => typeof t !== 'string')) {
    return NextResponse.json({ error: 'texts required' }, { status: 400 })
  }
  if (texts.length === 0) {
    return NextResponse.json({ translations: [] })
  }
  if (texts.length > MAX_BATCH) {
    return NextResponse.json({ error: 'batch too large' }, { status: 400 })
  }
  const total = (texts as string[]).reduce((n, t) => n + t.length, 0)
  if (total > MAX_CHARS) {
    return NextResponse.json({ error: 'payload too large' }, { status: 400 })
  }

  try {
    const translations = await translateEnToRuManyDirect(texts as string[])
    return NextResponse.json({ translations })
  } catch {
    return NextResponse.json({ error: 'translate failed' }, { status: 502 })
  }
}
