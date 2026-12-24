'use client'

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { prefetchSurah } from '@/api/quran'
import { ArrowUp, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { usePullNextSurah } from '@/hooks/usePullNextSurah'
import { fetchSurah, peekSurah, prefetchNearbySurahs, seedSurah, warmSurahBothLangs } from '@/api/quran'
import type { SurahContent } from '@/data/types'
import { getSurahMeta } from '@/data/surahList'
import { surahMeaningRu, surahTitleRu } from '@/data/surahNamesRu'
import { pageTitle } from '@/lib/site'
import { parseSurahPathRef } from '@/utils/ayahRef'
import { CopyAyahButton } from '@/components/CopyAyahButton'
import { FavoriteButton } from '@/components/FavoriteButton'
import { ReaderSkeleton } from '@/components/ReaderSkeleton'
import { useApp } from '@/context/AppContext'
import { useQuranAudio, useQuranAudioWord } from '@/context/QuranAudioContext'
import './Reader.css'

/** Survives SurahView remount when /quran/N:a-b → /quran/N. */
let pendingShowAllAnchor: {
  surah: number
  ayah: number
  top: number
} | null = null

/** Map Quran.com karaoke word index onto locally displayed word tokens. */
function mapKaraokeWordIndex(
  qcIndex: number | null,
  qcLen: number,
  displayLen: number,
): number | null {
  if (qcIndex == null || qcLen <= 0 || displayLen <= 0) return null
  if (qcLen === displayLen) return qcIndex
  return Math.min(
    displayLen,
    Math.max(1, Math.round((qcIndex * displayLen) / qcLen)),
  )
}

function ActiveAyahArabic({
  ayahNumber,
  text,
  qcWordCount,
}: {
  ayahNumber: number
  text: string
  qcWordCount: number | undefined
}) {
  const activeWordIndex = useQuranAudioWord()
  const displayWords = useMemo(
    () => text.trim().split(/\s+/).filter(Boolean),
    [text],
  )
  const activeWord = mapKaraokeWordIndex(
    activeWordIndex,
    qcWordCount ?? displayWords.length,
    displayWords.length,
  )

  return (
    <p className="ayah__ar" dir="rtl" lang="ar">
      {displayWords.map((w, wi) => {
        const idx = wi + 1
        const active = activeWord === idx
        return (
          <span key={`${ayahNumber}-${idx}`}>
            {wi > 0 ? ' ' : null}
            <span
              className={
                active ? 'ayah__word ayah__word--active' : 'ayah__word'
              }
            >
              {w}
            </span>
          </span>
        )
      })}
    </p>
  )
}

const AyahItem = memo(function AyahItem({
  surahNumber,
  ayahNumber,
  arabicText,
  translationText,
  isPlaying,
  isLive,
  qcWordCount,
  onPlayAyah,
  t,
}: {
  surahNumber: number
  ayahNumber: number
  arabicText: string
  translationText: string | undefined
  isPlaying: boolean
  isLive: boolean
  qcWordCount: number | undefined
  onPlayAyah: (surahNumber: number, ayahNumber: number, isLive: boolean) => void
  t: (ru: string, en: string) => string
}) {
  const cls = [
    'ayah',
    isPlaying ? 'ayah--playing' : '',
    isLive ? 'ayah--live' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <article className={cls} id={`a${ayahNumber}`}>
      <div className="ayah__top">
        <p className="ayah__n">{ayahNumber}</p>
        <div className="ayah__actions">
          <button
            type="button"
            className={`ayah__play${isPlaying ? ' ayah__play--on' : ''}${
              isLive ? ' ayah__play--live' : ''
            }`}
            onClick={() => onPlayAyah(surahNumber, ayahNumber, isLive)}
            aria-label={
              isLive
                ? t('Пауза', 'Pause')
                : t(`Слушать аят ${ayahNumber}`, `Play ayah ${ayahNumber}`)
            }
            title={isLive ? t('Пауза', 'Pause') : t('Слушать', 'Play')}
          >
            {isLive ? (
              <Pause strokeWidth={2} aria-hidden="true" />
            ) : (
              <Play strokeWidth={2} aria-hidden="true" />
            )}
          </button>
          <FavoriteButton
            kind="ayah"
            surah={surahNumber}
            ayah={ayahNumber}
            snippet={translationText ?? arabicText}
          />
          <CopyAyahButton
            surah={surahNumber}
            ayah={ayahNumber}
            translation={translationText ?? ''}
          />
        </div>
      </div>
      {isPlaying ? (
        <ActiveAyahArabic
          ayahNumber={ayahNumber}
          text={arabicText}
          qcWordCount={qcWordCount}
        />
      ) : (
        <p className="ayah__ar" dir="rtl" lang="ar">
          {arabicText}
        </p>
      )}
      <p className="ayah__tr">{translationText}</p>
    </article>
  )
})

function SurahNav({
  n,
  top = false,
  lang,
}: {
  n: number
  top?: boolean
  lang: 'ru' | 'en'
}) {
  const { t } = useApp()
  const audio = useQuranAudio()
  const activeHere = audio.visible && audio.surah === n
  const showPause = activeHere && audio.playing

  const prev =
    n > 1 ? (
      <Link
        className="reader__nav-btn"
        href={`/quran/${n - 1}`}
        onPointerEnter={() => prefetchSurah(n - 1, lang)}
        aria-label={t('Предыдущая сура', 'Previous surah')}
        title={t('Предыдущая сура', 'Previous surah')}
      >
        <ChevronLeft strokeWidth={2.25} aria-hidden="true" />
      </Link>
    ) : (
      <span className="reader__nav-btn reader__nav-btn--ghost" aria-hidden="true" />
    )

  const next =
    n < 114 ? (
      <Link
        className="reader__nav-btn"
        href={`/quran/${n + 1}`}
        onPointerEnter={() => prefetchSurah(n + 1, lang)}
        aria-label={t('Следующая сура', 'Next surah')}
        title={t('Следующая сура', 'Next surah')}
      >
        <ChevronRight strokeWidth={2.25} aria-hidden="true" />
      </Link>
    ) : (
      <span className="reader__nav-btn reader__nav-btn--ghost" aria-hidden="true" />
    )

  if (!top) {
    return (
      <nav className="reader__nav" aria-label={t('Суры', 'Surahs')}>
        {prev}
        <span className="reader__nav-spacer" aria-hidden="true" />
        {next}
      </nav>
    )
  }

  return (
    <nav
      className="reader__nav reader__nav--with-play reader__nav--top"
      aria-label={t('Суры', 'Surahs')}
    >
      <p className="reader__nav-meta">
        {t(`Сура ${n} из 114`, `Surah ${n} of 114`)}
      </p>
      <div className="reader__nav-row">
        {prev}
        <button
          type="button"
          className="reader__nav-btn reader__nav-btn--play"
          onClick={() => {
            if (audio.visible && audio.surah === n && audio.playing) {
              audio.pause()
              return
            }
            // Main surah play always restarts from ayah 1.
            audio.openAndPlay({ surah: n, ayah: 1 })
          }}
          aria-label={
            showPause
              ? t('Пауза', 'Pause')
              : t('Слушать суру', 'Play surah')
          }
          title={
            showPause
              ? t('Пауза', 'Pause')
              : t('Слушать суру', 'Play surah')
          }
        >
          {showPause ? (
            <Pause strokeWidth={2.25} aria-hidden="true" />
          ) : (
            <Play strokeWidth={2.25} aria-hidden="true" />
          )}
        </button>
        {next}
      </div>
    </nav>
  )
}

export function SurahView({
  initialByLang,
}: {
  initialByLang?: Partial<Record<'ru' | 'en', SurahContent>>
} = {}) {
  const params = useParams<{ ref: string }>()
  const router = useRouter()
  const { lang, t } = useApp()
  const audio = useQuranAudio()
  const pathRef = useMemo(
    () => parseSurahPathRef(String(params.ref ?? '')),
    [params.ref],
  )
  const n = pathRef?.surah ?? NaN

  const [surah, setSurah] = useState<SurahContent | null>(() => {
    if (!Number.isFinite(n) || n < 1 || n > 114) return null
    return initialByLang?.[lang] ?? peekSurah(n, lang)
  })
  const [contentLang, setContentLang] = useState(lang)
  const [error, setError] = useState<string | null>(() =>
    Number.isFinite(n) && n >= 1 && n <= 114 ? null : 'missing',
  )
  const didScrollRef = useRef<string | null>(null)

  // Sync swap on lang change before paint — avoid waiting for useEffect.
  if (lang !== contentLang) {
    setContentLang(lang)
    if (Number.isFinite(n) && n >= 1 && n <= 114) {
      const next = initialByLang?.[lang] ?? peekSurah(n, lang)
      if (next) setSurah(next)
    }
  }

  useEffect(() => {
    if (initialByLang?.ru) seedSurah(initialByLang.ru, 'ru')
    if (initialByLang?.en) seedSurah(initialByLang.en, 'en')
    if (Number.isFinite(n) && n >= 1 && n <= 114) warmSurahBothLangs(n)
  }, [initialByLang, n])

  useEffect(() => {
    const valid = Number.isFinite(n) && n >= 1 && n <= 114
    const meta = valid ? getSurahMeta(n) : null
    const tab = valid
      ? lang === 'ru'
        ? `${n}. ${surahTitleRu(n, meta?.englishName ?? '')}`
        : `${n}. ${meta?.englishName ?? n}`
      : lang === 'ru'
        ? 'Сура'
        : 'Surah'
    document.title = pageTitle(tab)
  }, [n, lang])
  const title = surah
    ? lang === 'ru'
      ? surahTitleRu(surah.number, surah.englishName)
      : surah.englishName
    : null
  const meaning = surah
    ? lang === 'ru'
      ? surahMeaningRu(surah.number, surah.englishNameTranslation)
      : surah.englishNameTranslation
    : null

  const urlRange = useMemo(() => {
    if (!pathRef || pathRef.from == null || pathRef.to == null || !surah) {
      return null
    }
    const max = surah.ayahsArabic.length
    const from = Math.min(pathRef.from, max)
    const to = Math.min(pathRef.to, max)
    if (from < 1) return null
    return { from, to }
  }, [pathRef, surah])

  const ayahItems = useMemo(() => {
    if (!surah) return []
    const rows = surah.ayahsArabic.map((a, i) => ({ a, i }))
    if (!urlRange) return rows
    return rows.filter(
      ({ a }) =>
        a.numberInSurah >= urlRange.from && a.numberInSurah <= urlRange.to,
    )
  }, [surah, urlRange])

  useEffect(() => {
    if (!Number.isFinite(n) || n < 1 || n > 114) {
      setError('missing')
      return
    }
    let cancelled = false
    setError(null)

    const fromInitial = initialByLang?.[lang]
    const cached = fromInitial ?? peekSurah(n, lang)
    if (cached) {
      setSurah(cached)
      if (fromInitial) seedSurah(fromInitial, lang)
      prefetchNearbySurahs(n, lang)
      return
    }

    // Keep current ayahs visible while the other language loads.
    setSurah((prev) => (prev && prev.number === n ? prev : null))
    fetchSurah(n, lang)
      .then((data) => {
        if (!cancelled) {
          setSurah(data)
          prefetchNearbySurahs(n, lang)
        }
      })
      .catch(() => {
        if (!cancelled) setError('load-failed')
      })
    return () => {
      cancelled = true
    }
  }, [n, lang, initialByLang])

  useEffect(() => {
    if (!surah || !urlRange) return
    const key = String(params.ref ?? '')
    if (didScrollRef.current === key) return
    didScrollRef.current = key
    window.scrollTo(0, 0)
  }, [surah, params.ref, urlRange])

  useLayoutEffect(() => {
    const pending = pendingShowAllAnchor
    if (!pending || pending.surah !== n || urlRange) return
    const el = document.getElementById(`a${pending.ayah}`)
    if (!el) return
    pendingShowAllAnchor = null
    window.scrollBy(0, el.getBoundingClientRect().top - pending.top)
  }, [urlRange, ayahItems.length, n])

  // Remember and restore reading scroll position per surah.
  useEffect(() => {
    if (!surah || urlRange || !Number.isFinite(n)) return
    const storageKey = `tilawah:surah-pos:${n}`
    const expectedPath = `/quran/${n}`
    let readyToSave = false
    let userInteracted = false
    let lastValidY: number | null = null
    let rafId = 0
    let restoreTimer: ReturnType<typeof setTimeout> | null = null
    let saveTimer: ReturnType<typeof setTimeout> | null = null

    const writePos = (y: number) => {
      try {
        if (y < 40) {
          localStorage.removeItem(storageKey)
        } else {
          localStorage.setItem(storageKey, String(y))
        }
      } catch {
        /* ignore storage errors */
      }
    }

    const flushSaved = () => {
      if (!readyToSave || lastValidY == null) return
      writePos(lastValidY)
    }

    const markUserInteracted = () => {
      userInteracted = true
      readyToSave = true
    }

    const onScroll = () => {
      if (!readyToSave) return
      if (window.location.pathname !== expectedPath) return
      lastValidY = Math.round(window.scrollY)
      if (saveTimer) clearTimeout(saveTimer)
      saveTimer = setTimeout(flushSaved, 100)
    }

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushSaved()
    }

    if (!window.location.hash && !pendingShowAllAnchor) {
      let savedY = 0
      try {
        savedY = Number(localStorage.getItem(storageKey) || '0')
      } catch {
        savedY = 0
      }
      if (savedY > 40) {
        const apply = () => {
          if (!userInteracted) {
            window.scrollTo({ top: savedY, behavior: 'instant' as ScrollBehavior })
          }
        }
        apply()
        rafId = requestAnimationFrame(apply)
        restoreTimer = setTimeout(() => {
          apply()
          readyToSave = true
        }, 120)
      } else {
        readyToSave = true
      }
    } else {
      readyToSave = true
    }

    window.addEventListener('wheel', markUserInteracted, { passive: true })
    window.addEventListener('touchmove', markUserInteracted, { passive: true })
    window.addEventListener('keydown', markUserInteracted, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pagehide', flushSaved)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      if (restoreTimer) clearTimeout(restoreTimer)
      if (saveTimer) clearTimeout(saveTimer)
      flushSaved()
      window.removeEventListener('wheel', markUserInteracted)
      window.removeEventListener('touchmove', markUserInteracted)
      window.removeEventListener('keydown', markUserInteracted)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pagehide', flushSaved)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [surah?.number, urlRange, n])

  const showAllAyahs = useCallback(() => {
    if (!urlRange || !Number.isFinite(n)) return
    const el = document.getElementById(`a${urlRange.from}`)
    pendingShowAllAnchor = {
      surah: n,
      ayah: urlRange.from,
      top: el?.getBoundingClientRect().top ?? 0,
    }
    router.replace(`/quran/${n}`, { scroll: false })
  }, [n, router, urlRange])

  const handlePlayAyah = useCallback(
    (surahNumber: number, ayahNumber: number, isLive: boolean) => {
      // Pause only while this ayah is actively playing.
      // If paused on this ayah (or idle), start/seek via openAndPlay
      // so karaoke syncs from the ayah start.
      if (isLive) {
        audio.togglePause()
        return
      }
      audio.openAndPlay({ surah: surahNumber, ayah: ayahNumber })
    },
    [audio.openAndPlay, audio.togglePause],
  )

  const nextSurah = Number.isFinite(n) && n >= 1 && n < 114 ? n + 1 : null
  const nextSurahLabel = useMemo(() => {
    if (nextSurah == null) return ''
    const meta = getSurahMeta(nextSurah)
    const name = meta
      ? lang === 'ru'
        ? surahTitleRu(nextSurah, meta.englishName)
        : meta.englishName
      : String(nextSurah)
    return `${nextSurah}. ${name}`
  }, [nextSurah, lang])

  const pullNext = usePullNextSurah({
    nextSurah,
    nextLabel: nextSurahLabel,
    lang,
    enabled: Boolean(surah && !urlRange && nextSurah != null),
  })

  const playerOpen = audio.visible && audio.surah === n
  const chapterWords =
    audio.wordsChapter === n ? audio.wordsByAyah : null

  const readerCls = [
    'reader',
    playerOpen ? 'reader--player-open' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={readerCls}>
      <nav className="reader__crumb">
        <Link href="/quran">{t('Коран', 'Qur’an')}</Link>
        <span aria-hidden="true">/</span>
        <span>{title ?? '…'}</span>
      </nav>

      {error && (
        <p className="reader__status">
          {error === 'missing'
            ? t('Сура не найдена', 'Surah not found')
            : t('Не удалось загрузить суру', 'Could not load surah')}
        </p>
      )}
      {!surah && !error && (
        <ReaderSkeleton variant="surah" number={n} />
      )}

      {surah && title && (
        <>
          <header className="reader__head">
            <p className="reader__ar-title" dir="rtl" lang="ar">
              {surah.name}
            </p>
            <h1>{title}</h1>
            {meaning && <p className="reader__sub">{meaning}</p>}
            {urlRange && (
              <p className="reader__sub reader__sub--ayah">
                {urlRange.from === urlRange.to
                  ? t(`Аят ${urlRange.from}`, `Ayah ${urlRange.from}`)
                  : t(
                      `Аяты ${urlRange.from}–${urlRange.to}`,
                      `Ayahs ${urlRange.from}–${urlRange.to}`,
                    )}
              </p>
            )}
          </header>

          <SurahNav n={n} top lang={lang} />

          <div className="ayah-list">
            {ayahItems.map(({ a, i }) => {
              const isPlaying =
                playerOpen && audio.ayah === a.numberInSurah
              const isLive = isPlaying && audio.playing
              const qcWordCount = isPlaying
                ? chapterWords?.get(a.numberInSurah)?.length
                : undefined

              return (
                <AyahItem
                  key={a.number}
                  surahNumber={surah.number}
                  ayahNumber={a.numberInSurah}
                  arabicText={a.text}
                  translationText={surah.ayahsTranslation[i]?.text}
                  isPlaying={isPlaying}
                  isLive={isLive}
                  qcWordCount={qcWordCount}
                  onPlayAyah={handlePlayAyah}
                  t={t}
                />
              )
            })}
          </div>

          {urlRange && (
            <div className="reader__show-all">
              <button
                type="button"
                className="reader__show-all-btn"
                onClick={showAllAyahs}
              >
                {t('Показать все аяты', 'Show all ayahs')}
              </button>
            </div>
          )}

          <SurahNav n={n} lang={lang} />

          {!urlRange && nextSurah != null && (
            <div
              ref={pullNext.rootRef}
              className={
                playerOpen
                  ? 'pull-next pull-next--player-open'
                  : 'pull-next'
              }
              aria-hidden="true"
            >
              <ArrowUp className="pull-next__icon" size={16} />
              <span ref={pullNext.textRef} className="pull-next__text" />
            </div>
          )}
        </>
      )}
    </div>
  )
}
