'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, Settings } from 'lucide-react'
import {
  FONT_SCALE_DEFAULT,
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  FONT_SCALE_STEP,
  type LineSpacing,
  type ReaderWidth,
  type ReadingMode,
  useApp,
} from '../context/AppContext'
import { useQuranAudio } from '../context/QuranAudioContext'
import { QURAN_TRANSLATIONS } from '../data/quranTranslations'
import { RECITERS } from '../data/reciters'
import './SettingsPopover.css'

function SettingsDropdown({
  value,
  options,
  onChange,
}: {
  value: string
  options: Array<{ value: string; label: string }>
  onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const current = options.find((o) => o.value === value) ?? options[0]

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="settings__dropdown" ref={ref}>
      <button
        type="button"
        className={`settings__dropdown-trigger${open ? ' is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className="settings__dropdown-value">{current?.label}</span>
        <ChevronDown
          className="settings__dropdown-chev"
          size={15}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>
      {open && (
        <ul className="settings__dropdown-menu" role="listbox">
          {options.map((o) => {
            const active = o.value === value
            return (
              <li key={o.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  className={`settings__dropdown-opt${active ? ' is-active' : ''}`}
                  onClick={() => {
                    onChange(o.value)
                    setOpen(false)
                  }}
                >
                  <span>{o.label}</span>
                  {active && <Check size={14} strokeWidth={2.25} aria-hidden="true" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export function SettingsPopover({
  variant = 'icon',
}: {
  variant?: 'icon' | 'menu'
}) {
  const {
    lang,
    t,
    fontAr,
    fontTr,
    readingMode,
    readerWidth,
    lineSpacing,
    quranTranslation,
    setFontAr,
    setFontTr,
    setReadingMode,
    setReaderWidth,
    setLineSpacing,
    setQuranTranslation,
    resetFonts,
  } = useApp()
  const { reciterId, setReciter } = useQuranAudio()
  const [open, setOpen] = useState(false)
  const [scrolling, setScrolling] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const panelId = useId()
  const titleId = useId()

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current)
    }
  }, [])

  const onPanelScroll = () => {
    const el = scrollRef.current
    const thumb = thumbRef.current
    if (el && thumb) {
      const view = el.clientHeight
      const total = el.scrollHeight
      if (total > view + 1) {
        const edge = 6
        const track = Math.max(0, view - edge * 2)
        const thumbH = Math.max(28, Math.round((view / total) * track))
        const maxTop = Math.max(0, track - thumbH)
        const top = edge + Math.round((el.scrollTop / (total - view)) * maxTop)
        thumb.style.height = `${thumbH}px`
        thumb.style.transform = `translate3d(0, ${top}px, 0)`
      }
    }
    setScrolling(true)
    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current)
    scrollTimerRef.current = setTimeout(() => setScrolling(false), 900)
  }

  useEffect(() => {
    if (!open) return

    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const dirty =
    fontAr !== FONT_SCALE_DEFAULT ||
    fontTr !== FONT_SCALE_DEFAULT ||
    readingMode !== 'both' ||
    readerWidth !== 'normal' ||
    lineSpacing !== 'normal'

  const readingModes: Array<{ id: ReadingMode; ru: string; en: string }> = [
    { id: 'both', ru: 'Всё', en: 'Both' },
    { id: 'ar', ru: 'Араб.', en: 'Arabic' },
    { id: 'tr', ru: 'Перевод', en: 'Trans.' },
  ]

  const widths: Array<{ id: ReaderWidth; ru: string; en: string }> = [
    { id: 'narrow', ru: 'Узкая', en: 'Narrow' },
    { id: 'normal', ru: 'Обычная', en: 'Normal' },
    { id: 'wide', ru: 'Широкая', en: 'Wide' },
  ]

  const spacings: Array<{ id: LineSpacing; ru: string; en: string }> = [
    { id: 'compact', ru: 'Узкий', en: 'Compact' },
    { id: 'normal', ru: 'Обычный', en: 'Normal' },
    { id: 'relaxed', ru: 'Свободный', en: 'Relaxed' },
  ]

  return (
    <div
      className={`settings${variant === 'menu' ? ' settings--menu' : ''}`}
      ref={rootRef}
    >
      {variant === 'menu' ? (
        <button
          type="button"
          className={`site-menu__action${open ? ' is-active' : ''}`}
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-controls={open ? panelId : undefined}
        >
          <Settings
            className="site-menu__action-icon"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{t('Настройки', 'Settings')}</span>
        </button>
      ) : (
        <button
          type="button"
          className={`ctrl${open ? ' ctrl--open' : ''}`}
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-controls={open ? panelId : undefined}
          aria-label={t('Настройки', 'Settings')}
          title={t('Настройки', 'Settings')}
        >
          <span className="ctrl__stack" aria-hidden="true">
            <Settings className="ctrl__gear" strokeWidth={2} />
          </span>
        </button>
      )}

      {open && (
        <div
          id={panelId}
          className="settings__panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
        >
          <div
            ref={scrollRef}
            className="settings__scroll"
            onScroll={onPanelScroll}
          >
          <h2 id={titleId} className="settings__title">
            {t('Настройки', 'Settings')}
          </h2>

          <div className="settings__group">
            <span className="settings__label">
              {t('Отображение', 'Display')}
            </span>
            <div className="settings__seg" role="group">
              {readingModes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`settings__seg-btn${readingMode === m.id ? ' is-active' : ''}`}
                  onClick={() => setReadingMode(m.id)}
                  aria-pressed={readingMode === m.id}
                >
                  {t(m.ru, m.en)}
                </button>
              ))}
            </div>
          </div>

          <div className="settings__group">
            <span className="settings__label">
              {t('Перевод Корана', 'Qur’an translation')}
            </span>
            <SettingsDropdown
              value={quranTranslation}
              options={QURAN_TRANSLATIONS.map((tr) => ({
                value: tr.id,
                label: lang === 'ru' ? tr.labelRu : tr.labelEn,
              }))}
              onChange={setQuranTranslation}
            />
          </div>

          <div className="settings__group">
            <span className="settings__label">
              {t('Чтец (кари)', 'Reciter')}
            </span>
            <SettingsDropdown
              value={String(reciterId)}
              options={RECITERS.map((r) => ({
                value: String(r.id),
                label: lang === 'ru' ? r.nameRu : r.nameEn,
              }))}
              onChange={(v) => setReciter(Number(v))}
            />
          </div>

          <label className="settings__row">
            <span className="settings__label">
              {t('Арабский', 'Arabic')}
              <span className="settings__value">{Math.round(fontAr * 100)}%</span>
            </span>
            <input
              type="range"
              min={FONT_SCALE_MIN}
              max={FONT_SCALE_MAX}
              step={FONT_SCALE_STEP}
              value={fontAr}
              onChange={(e) => setFontAr(Number(e.target.value))}
            />
          </label>

          <label className="settings__row">
            <span className="settings__label">
              {t('Перевод', 'Translation')}
              <span className="settings__value">{Math.round(fontTr * 100)}%</span>
            </span>
            <input
              type="range"
              min={FONT_SCALE_MIN}
              max={FONT_SCALE_MAX}
              step={FONT_SCALE_STEP}
              value={fontTr}
              onChange={(e) => setFontTr(Number(e.target.value))}
            />
          </label>

          <div className="settings__group">
            <span className="settings__label">
              {t('Ширина колонки', 'Column width')}
            </span>
            <div className="settings__seg" role="group">
              {widths.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className={`settings__seg-btn${readerWidth === w.id ? ' is-active' : ''}`}
                  onClick={() => setReaderWidth(w.id)}
                  aria-pressed={readerWidth === w.id}
                >
                  {t(w.ru, w.en)}
                </button>
              ))}
            </div>
          </div>

          <div className="settings__group">
            <span className="settings__label">
              {t('Межстрочный интервал', 'Line spacing')}
            </span>
            <div className="settings__seg" role="group">
              {spacings.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`settings__seg-btn${lineSpacing === s.id ? ' is-active' : ''}`}
                  onClick={() => setLineSpacing(s.id)}
                  aria-pressed={lineSpacing === s.id}
                >
                  {t(s.ru, s.en)}
                </button>
              ))}
            </div>
          </div>

          {dirty && (
            <button
              type="button"
              className="settings__reset"
              onClick={resetFonts}
            >
              {t('Сбросить', 'Reset')}
            </button>
          )}
          </div>
          <div
            className={`settings__scrollbar${scrolling ? ' is-active' : ''}`}
            aria-hidden="true"
          >
            <div ref={thumbRef} className="settings__scrollbar-thumb" />
          </div>
        </div>
      )}
    </div>
  )
}
