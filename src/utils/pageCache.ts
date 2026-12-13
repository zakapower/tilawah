/**
 * Site-wide client cache: memory + per-entry localStorage with LRU eviction.
 * Survives navigation and reloads within the same browser.
 */

const mem = new Map<string, unknown>()
const INDEX_KEY = 'tilawah:cache:index'
const KEY_PREFIX = 'tilawah:cache:'
const LEGACY_PREFIX = 'tilawah-cache-v4:'
const MAX_PERSISTED = 28

function itemStorageKey(ns: string, key: string) {
  return `${KEY_PREFIX}${ns}:${key}`
}

function canUseStorage() {
  return typeof window !== 'undefined' && typeof localStorage !== 'undefined'
}

function readIndex(): string[] {
  if (!canUseStorage()) return []
  try {
    const raw = localStorage.getItem(INDEX_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed)
      ? parsed.filter((k): k is string => typeof k === 'string')
      : []
  } catch {
    return []
  }
}

function writeIndex(index: string[]) {
  try {
    localStorage.setItem(INDEX_KEY, JSON.stringify(index))
  } catch {
    /* ignore */
  }
}

function purgeLegacyCache() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const k = localStorage.key(i)
      if (k?.startsWith(LEGACY_PREFIX)) localStorage.removeItem(k)
    }
  } catch {
    /* ignore */
  }
}

function persistItem(storageKey: string, value: unknown) {
  if (!canUseStorage()) return
  let payload: string
  try {
    payload = JSON.stringify(value)
  } catch {
    return
  }

  const index = readIndex().filter((k) => k !== storageKey)

  let written = false
  try {
    localStorage.setItem(storageKey, payload)
    written = true
  } catch {
    // QuotaExceededError: clear any legacy blobs first, then evict oldest entries.
    purgeLegacyCache()
    while (index.length > 0 && !written) {
      const oldest = index.shift()!
      try {
        localStorage.removeItem(oldest)
        localStorage.setItem(storageKey, payload)
        written = true
      } catch {
        /* continue evicting */
      }
    }
  }

  if (!written) {
    writeIndex(index)
    return
  }

  index.push(storageKey)
  while (index.length > MAX_PERSISTED) {
    const oldest = index.shift()!
    try {
      localStorage.removeItem(oldest)
    } catch {
      /* ignore */
    }
  }
  writeIndex(index)
}

export function cacheGet<T>(ns: string, key: string): T | null {
  const full = `${ns}:${key}`
  if (mem.has(full)) return mem.get(full) as T

  if (!canUseStorage()) return null
  try {
    const raw = localStorage.getItem(itemStorageKey(ns, key))
    if (raw == null) return null
    const value = JSON.parse(raw) as T
    mem.set(full, value)
    return value
  } catch {
    return null
  }
}

export function cacheSet<T>(
  ns: string,
  key: string,
  value: T,
  options?: { persist?: boolean },
) {
  const full = `${ns}:${key}`
  mem.set(full, value)
  if (options?.persist === false) return
  persistItem(itemStorageKey(ns, key), value)
}

/** Fire-and-forget warm of a loader; errors ignored. */
export function warmCache(task: () => Promise<unknown>) {
  void task().catch(() => {})
}
