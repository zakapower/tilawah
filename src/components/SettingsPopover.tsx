'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Settings } from 'lucide-react'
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
  const rootRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const titleId = useId()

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
          <h2 id={titleId} className="settings__title">
            {t('Настройки чтения', 'Reading settings')}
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

          <label className="settings__group">
            <span className="settings__label">
              {t('Перевод Корана', 'Qur’an translation')}
            </span>
            <select
              className="settings__select"
              value={quranTranslation}
              onChange={(e) => setQuranTranslation(e.target.value)}
            >
              {QURAN_TRANSLATIONS.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {lang === 'ru' ? tr.labelRu : tr.labelEn}
                </option>
              ))}
            </select>
          </label>

          <label className="settings__group">
            <span className="settings__label">
              {t('Чтец (кари)', 'Reciter')}
            </span>
            <select
              className="settings__select"
              value={reciterId}
              onChange={(e) => setReciter(Number(e.target.value))}
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {lang === 'ru' ? r.nameRu : r.nameEn}
                </option>
              ))}
            </select>
          </label>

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
      )}
    </div>
  )
}
