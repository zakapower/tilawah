'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useRouter } from 'next/navigation'
import type { Lang } from '@/data/types'
import {
  DEFAULT_QURAN_TRANSLATION,
  isValidQuranTranslation,
} from '@/data/quranTranslations'
import { LANG_COOKIE, parseLang } from '@/lib/lang'

export type Theme = 'light' | 'dark'
export type ReadingMode = 'both' | 'ar' | 'tr'
export type ReaderWidth = 'narrow' | 'normal' | 'wide'
export type LineSpacing = 'compact' | 'normal' | 'relaxed'

const FONT_AR_KEY = 'qh-font-ar'
const FONT_TR_KEY = 'qh-font-tr'
const READING_MODE_KEY = 'qh-reading-mode'
const READER_WIDTH_KEY = 'qh-reader-width'
const LINE_SPACING_KEY = 'qh-line-spacing'
const QURAN_TR_KEY = 'qh-quran-translation'
export const FONT_SCALE_MIN = 0.6
export const FONT_SCALE_MAX = 1.4
export const FONT_SCALE_STEP = 0.05
export const FONT_SCALE_DEFAULT = 1

interface AppState {
  lang: Lang
  theme: Theme
  themeReady: boolean
  fontAr: number
  fontTr: number
  readingMode: ReadingMode
  readerWidth: ReaderWidth
  lineSpacing: LineSpacing
  quranTranslation: string
  setLang: (lang: Lang) => void
  setFontAr: (n: number) => void
  setFontTr: (n: number) => void
  setReadingMode: (m: ReadingMode) => void
  setReaderWidth: (w: ReaderWidth) => void
  setLineSpacing: (s: LineSpacing) => void
  setQuranTranslation: (id: string) => void
  resetFonts: () => void
  toggleLang: () => void
  toggleTheme: () => void
  t: (ru: string, en: string) => string
}

const AppContext = createContext<AppState | null>(null)

function readStoredTheme(): Theme {
  try {
    const stored = localStorage.getItem('qh-theme')
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    /* ignore */
  }
  return 'dark'
}

function readStoredScale(key: string): number {
  try {
    const raw = localStorage.getItem(key)
    if (raw == null) return FONT_SCALE_DEFAULT
    const n = Number(raw)
    if (!Number.isFinite(n)) return FONT_SCALE_DEFAULT
    return Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, n))
  } catch {
    return FONT_SCALE_DEFAULT
  }
}

function clampScale(n: number) {
  const stepped = Math.round(n / FONT_SCALE_STEP) * FONT_SCALE_STEP
  return Math.min(
    FONT_SCALE_MAX,
    Math.max(FONT_SCALE_MIN, Number(stepped.toFixed(2))),
  )
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect

function readLangCookie(): Lang | null {
  if (typeof document === 'undefined') return null
  try {
    for (const part of document.cookie.split(';')) {
      const eq = part.indexOf('=')
      if (eq === -1) continue
      if (part.slice(0, eq).trim() !== LANG_COOKIE) continue
      return parseLang(decodeURIComponent(part.slice(eq + 1).trim()))
    }
  } catch {
    /* ignore */
  }
  return null
}

function writeLangCookie(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`
}

function scheduleRouterRefresh(router: { refresh: () => void }) {
  const run = () => {
    try {
      router.refresh()
    } catch {
      /* ignore */
    }
  }
  if (typeof window === 'undefined') {
    run()
    return
  }
  // Paint client lang first, then sync RSC on the next frames.
  requestAnimationFrame(() => {
    requestAnimationFrame(run)
  })
}

export function AppProvider({
  children,
  initialLang,
}: {
  children: ReactNode
  initialLang: Lang
}) {
  const router = useRouter()
  const [lang, setLangState] = useState<Lang>(initialLang)
  const userToggledRef = useRef(false)
  const [theme, setTheme] = useState<Theme>('dark')
  const [themeReady, setThemeReady] = useState(false)
  const [fontAr, setFontArState] = useState(FONT_SCALE_DEFAULT)
  const [fontTr, setFontTrState] = useState(FONT_SCALE_DEFAULT)
  const [readingMode, setReadingModeState] = useState<ReadingMode>('both')
  const [readerWidth, setReaderWidthState] = useState<ReaderWidth>('normal')
  const [lineSpacing, setLineSpacingState] = useState<LineSpacing>('normal')
  const [quranTranslation, setQuranTranslationState] = useState<string>(
    DEFAULT_QURAN_TRANSLATION,
  )

  useEffect(() => {
    setTheme(readStoredTheme())
    setThemeReady(true)
    setFontArState(readStoredScale(FONT_AR_KEY))
    setFontTrState(readStoredScale(FONT_TR_KEY))
    try {
      const rm = localStorage.getItem(READING_MODE_KEY)
      if (rm === 'both' || rm === 'ar' || rm === 'tr') setReadingModeState(rm)
      const rw = localStorage.getItem(READER_WIDTH_KEY)
      if (rw === 'narrow' || rw === 'normal' || rw === 'wide') {
        setReaderWidthState(rw)
      }
      const ls = localStorage.getItem(LINE_SPACING_KEY)
      if (ls === 'compact' || ls === 'normal' || ls === 'relaxed') {
        setLineSpacingState(ls)
      }
      const qt = localStorage.getItem(QURAN_TR_KEY)
      if (qt && isValidQuranTranslation(qt)) {
        setQuranTranslationState(qt)
      }
    } catch {
      /* ignore */
    }
  }, [])

  // Static routes (e.g. /quran/[ref], /hadith/[id]) render RootLayout at build
  // time with the default 'ru' initialLang. Always prefer the client cookie so
  // navigating to or reloading a static page never resets the chosen language.
  useIsomorphicLayoutEffect(() => {
    const cookieLang = readLangCookie()
    if (cookieLang) {
      setLangState(cookieLang)
    } else if (!userToggledRef.current) {
      setLangState(initialLang)
    }
  }, [initialLang])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    if (!themeReady) return
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.style.colorScheme = theme
    try {
      localStorage.setItem('qh-theme', theme)
    } catch {
      /* ignore */
    }
    if (!document.documentElement.classList.contains('theme-changing')) return
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.classList.remove('theme-changing')
      })
    })
  }, [theme, themeReady])

  useEffect(() => {
    if (!themeReady) return
    const root = document.documentElement
    root.style.setProperty('--reader-ar-scale', String(fontAr))
    root.style.setProperty('--reader-tr-scale', String(fontTr))
    root.setAttribute('data-reading-mode', readingMode)
    root.setAttribute('data-reader-width', readerWidth)
    root.setAttribute('data-line-spacing', lineSpacing)
    try {
      localStorage.setItem(FONT_AR_KEY, String(fontAr))
      localStorage.setItem(FONT_TR_KEY, String(fontTr))
      localStorage.setItem(READING_MODE_KEY, readingMode)
      localStorage.setItem(READER_WIDTH_KEY, readerWidth)
      localStorage.setItem(LINE_SPACING_KEY, lineSpacing)
      localStorage.setItem(QURAN_TR_KEY, quranTranslation)
    } catch {
      /* ignore */
    }
  }, [fontAr, fontTr, readingMode, readerWidth, lineSpacing, quranTranslation, themeReady])

  const t = useCallback(
    (ru: string, en: string) => (lang === 'ru' ? ru : en),
    [lang],
  )

  const setLang = useCallback(
    (next: Lang) => {
      userToggledRef.current = true
      writeLangCookie(next)
      setLangState(next)
      scheduleRouterRefresh(router)
    },
    [router],
  )

  const toggleLang = useCallback(() => {
    const next: Lang = lang === 'ru' ? 'en' : 'ru'
    userToggledRef.current = true
    writeLangCookie(next)
    setLangState(next)
    scheduleRouterRefresh(router)
  }, [lang, router])

  const setFontAr = useCallback((n: number) => setFontArState(clampScale(n)), [])
  const setFontTr = useCallback((n: number) => setFontTrState(clampScale(n)), [])
  const setReadingMode = useCallback((m: ReadingMode) => setReadingModeState(m), [])
  const setReaderWidth = useCallback((w: ReaderWidth) => setReaderWidthState(w), [])
  const setLineSpacing = useCallback((s: LineSpacing) => setLineSpacingState(s), [])
  const setQuranTranslation = useCallback((id: string) => {
    if (isValidQuranTranslation(id)) setQuranTranslationState(id)
  }, [])
  const resetFonts = useCallback(() => {
    setFontArState(FONT_SCALE_DEFAULT)
    setFontTrState(FONT_SCALE_DEFAULT)
    setReadingModeState('both')
    setReaderWidthState('normal')
    setLineSpacingState('normal')
  }, [])

  const toggleTheme = useCallback(() => {
    document.documentElement.classList.add('theme-changing')
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  const value = useMemo<AppState>(
    () => ({
      lang,
      theme,
      themeReady,
      fontAr,
      fontTr,
      readingMode,
      readerWidth,
      lineSpacing,
      quranTranslation,
      setLang,
      setFontAr,
      setFontTr,
      setReadingMode,
      setReaderWidth,
      setLineSpacing,
      setQuranTranslation,
      resetFonts,
      toggleLang,
      toggleTheme,
      t,
    }),
    [
      lang,
      theme,
      themeReady,
      fontAr,
      fontTr,
      readingMode,
      readerWidth,
      lineSpacing,
      quranTranslation,
      setLang,
      setFontAr,
      setFontTr,
      setReadingMode,
      setReaderWidth,
      setLineSpacing,
      setQuranTranslation,
      resetFonts,
      toggleLang,
      toggleTheme,
      t,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
