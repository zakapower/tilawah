'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { prefetchSurah } from '@/api/quran'
import type { Lang } from '@/data/types'

const SHOW_THRESHOLD = 16
const COMMIT_THRESHOLD = 95
const BOTTOM_TOLERANCE = 24

function isAtBottom(): boolean {
  const doc = document.documentElement
  const scrollBottom = window.scrollY + window.innerHeight
  return doc.scrollHeight - scrollBottom <= BOTTOM_TOLERANCE
}

export function usePullNextSurah({
  nextSurah,
  nextLabel,
  lang,
  translation,
  enabled,
}: {
  nextSurah: number | null
  nextLabel: string
  lang: Lang
  translation: string
  enabled: boolean
}) {
  const router = useRouter()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const textRef = useRef<HTMLSpanElement | null>(null)

  useEffect(() => {
    if (!enabled || nextSurah == null) return

    let active = false
    let showing = false
    let wasReady = false
    let startX = 0
    let startY = 0
    let prefetched = false

    const hide = () => {
      const el = rootRef.current
      if (!el || !showing) return
      showing = false
      wasReady = false
      el.removeAttribute('data-pulling')
      el.removeAttribute('data-ready')
      el.style.opacity = ''
      el.style.transform = ''
    }

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        active = false
        hide()
        return
      }
      if (!window.matchMedia('(max-width: 720px)').matches) return
      if (document.documentElement.classList.contains('menu-open')) return
      const target = e.target instanceof Element ? e.target : null
      if (target?.closest('.quran-player, .quran-player-sheet, .site-menu')) return
      if (!isAtBottom()) return

      const touch = e.touches[0]
      active = true
      wasReady = false
      startX = touch.clientX
      startY = touch.clientY
    }

    const onTouchMove = (e: TouchEvent) => {
      if (!active) return
      if (e.touches.length !== 1) {
        active = false
        hide()
        return
      }
      const touch = e.touches[0]
      const dy = startY - touch.clientY // positive when pulling finger upward
      const absDx = Math.abs(touch.clientX - startX)

      if (dy <= SHOW_THRESHOLD || absDx > dy * 1.1) {
        hide()
        return
      }

      if (!prefetched) {
        prefetched = true
        prefetchSurah(nextSurah, translation)
      }

      const el = rootRef.current
      if (!el) return

      const progress = Math.min(
        1,
        Math.max(0, (dy - SHOW_THRESHOLD) / (COMMIT_THRESHOLD - SHOW_THRESHOLD)),
      )
      const ready = dy >= COMMIT_THRESHOLD

      if (ready && !wasReady) {
        wasReady = true
        try {
          navigator.vibrate?.(10)
        } catch {
          /* ignore */
        }
      } else if (!ready) {
        wasReady = false
      }

      if (textRef.current) {
        textRef.current.textContent = ready
          ? lang === 'ru'
            ? `Отпустите · ${nextLabel}`
            : `Release · ${nextLabel}`
          : lang === 'ru'
            ? `Потяните · ${nextLabel}`
            : `Pull up · ${nextLabel}`
      }

      el.setAttribute('data-pulling', 'true')
      if (ready) {
        el.setAttribute('data-ready', 'true')
      } else {
        el.removeAttribute('data-ready')
      }

      const opacity = (0.25 + progress * 0.75).toFixed(3)
      const lift = (progress * 18).toFixed(1)
      const scale = (0.94 + progress * 0.06 + (ready ? 0.02 : 0)).toFixed(3)
      el.style.opacity = opacity
      el.style.transform = `translate3d(-50%, -${lift}px, 0) scale(${scale})`
      showing = true
    }

    const onTouchEnd = (e: TouchEvent) => {
      if (!active) return
      const shouldGo = wasReady
      active = false
      hide()

      if (!shouldGo) return
      const touch = e.changedTouches[0]
      if (!touch) return
      const dy = startY - touch.clientY
      if (dy < COMMIT_THRESHOLD) return

      router.push(`/quran/${nextSurah}`)
      window.scrollTo(0, 0)
    }

    const onTouchCancel = () => {
      active = false
      hide()
    }

    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchCancel, { passive: true })
    return () => {
      hide()
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchCancel)
    }
  }, [enabled, nextSurah, nextLabel, lang, translation, router])

  return { rootRef, textRef }
}
