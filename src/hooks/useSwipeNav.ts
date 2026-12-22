'use client'

import { useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'

export type SwipeRoute = {
  href: string
  label: string
}

const IGNORE_SELECTOR =
  'input, textarea, select, [contenteditable="true"], [role="slider"], .site-menu, .select__menu, .settings__panel, .quran-player, .quran-player-sheet'

const SHOW_THRESHOLD = 18
const COMMIT_THRESHOLD = 65

function hasHorizontalScrollableAncestor(target: EventTarget | null): boolean {
  let node = target instanceof Element ? target : null
  while (node && node !== document.body && node !== document.documentElement) {
    if (node.matches(IGNORE_SELECTOR)) return true
    if (node.scrollWidth > node.clientWidth + 2) {
      const ox = getComputedStyle(node).overflowX
      if (ox === 'auto' || ox === 'scroll') return true
    }
    node = node.parentElement
  }
  return false
}

function resolveTabIndex(pathname: string, routes: readonly SwipeRoute[]): number {
  for (let i = 0; i < routes.length; i++) {
    const href = routes[i].href
    if (href === '/') {
      if (pathname === '/') return i
    } else if (pathname === href || pathname.startsWith(`${href}/`)) {
      return i
    }
  }
  return -1
}

export function useSwipeNav(routes: readonly SwipeRoute[]) {
  const pathname = usePathname()
  const router = useRouter()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const labelRef = useRef<HTMLSpanElement | null>(null)
  const routesRef = useRef(routes)
  routesRef.current = routes

  useEffect(() => {
    const currentIndex = resolveTabIndex(pathname, routesRef.current)
    if (currentIndex === -1) return

    let active = false
    let lockedHorizontal = false
    let showing = false
    let startX = 0
    let startY = 0
    let lastSide: 'left' | 'right' | null = null
    let lastLabel = ''

    const hideHint = () => {
      const el = rootRef.current
      if (!el) return
      if (!showing) return
      showing = false
      lastSide = null
      el.removeAttribute('data-dragging')
      el.removeAttribute('data-ready')
      el.style.opacity = ''
      el.style.transform = ''
    }

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        active = false
        lockedHorizontal = false
        hideHint()
        return
      }
      if (!window.matchMedia('(max-width: 720px)').matches) return
      if (document.documentElement.classList.contains('menu-open')) return

      const touch = e.touches[0]
      if (touch.clientX < 20 || touch.clientX > window.innerWidth - 20) return
      if (hasHorizontalScrollableAncestor(e.target)) return

      active = true
      lockedHorizontal = false
      startX = touch.clientX
      startY = touch.clientY
    }

    const onTouchMove = (e: TouchEvent) => {
      if (!active) return
      if (e.touches.length !== 1) {
        active = false
        lockedHorizontal = false
        hideHint()
        return
      }
      const touch = e.touches[0]
      const dx = touch.clientX - startX
      const dy = touch.clientY - startY
      const absDx = Math.abs(dx)
      const absDy = Math.abs(dy)

      if (!lockedHorizontal) {
        if (absDy > 24 && absDy > absDx) {
          active = false
          hideHint()
          return
        }
        if (absDx <= SHOW_THRESHOLD || absDy > 60 || absDx < absDy * 1.2) {
          hideHint()
          return
        }
        lockedHorizontal = true
      }

      if (absDx <= SHOW_THRESHOLD) {
        hideHint()
        return
      }

      const list = routesRef.current
      const nextIndex = dx < 0 ? currentIndex + 1 : currentIndex - 1
      if (nextIndex < 0 || nextIndex >= list.length) {
        hideHint()
        return
      }

      const el = rootRef.current
      if (!el) return

      const side: 'left' | 'right' = dx > 0 ? 'left' : 'right'
      const target = list[nextIndex]
      const progress = Math.min(
        1,
        Math.max(0, (absDx - SHOW_THRESHOLD) / (COMMIT_THRESHOLD - SHOW_THRESHOLD)),
      )
      const ready = absDx >= COMMIT_THRESHOLD

      if (lastSide !== side) {
        el.setAttribute('data-side', side)
        lastSide = side
      }
      if (lastLabel !== target.label && labelRef.current) {
        labelRef.current.textContent = target.label
        lastLabel = target.label
      }

      el.setAttribute('data-dragging', 'true')
      if (ready) {
        el.setAttribute('data-ready', 'true')
      } else {
        el.removeAttribute('data-ready')
      }

      const opacity = (0.28 + progress * 0.72).toFixed(3)
      const scale = (0.88 + progress * 0.12 + (ready ? 0.03 : 0)).toFixed(3)
      const nudge = (progress * 10 * (side === 'left' ? 1 : -1)).toFixed(1)
      el.style.opacity = opacity
      el.style.transform = `translate3d(${nudge}px, -50%, 0) scale(${scale})`
      showing = true
    }

    const onTouchEnd = (e: TouchEvent) => {
      if (!active) return
      const wasLocked = lockedHorizontal
      active = false
      lockedHorizontal = false
      hideHint()

      const touch = e.changedTouches[0]
      if (!touch) return

      const dx = touch.clientX - startX
      const dy = touch.clientY - startY
      const absDx = Math.abs(dx)
      const absDy = Math.abs(dy)
      if (absDx < COMMIT_THRESHOLD) return
      if (!wasLocked && (absDy > 60 || absDx < absDy * 1.2)) return

      const list = routesRef.current
      const nextIndex = dx < 0 ? currentIndex + 1 : currentIndex - 1
      if (nextIndex < 0 || nextIndex >= list.length) return
      router.push(list[nextIndex].href)
    }

    const onTouchCancel = () => {
      active = false
      lockedHorizontal = false
      hideHint()
    }

    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchCancel, { passive: true })
    return () => {
      hideHint()
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchCancel)
    }
  }, [pathname, router])

  return { rootRef, labelRef }
}
