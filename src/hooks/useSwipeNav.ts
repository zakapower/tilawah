'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'

const IGNORE_SELECTOR =
  'input, textarea, select, [contenteditable="true"], [role="slider"], .site-menu, .select__menu, .settings__panel, .quran-player, .quran-player-sheet'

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

function resolveTabIndex(pathname: string, routes: readonly string[]): number {
  for (let i = 0; i < routes.length; i++) {
    const href = routes[i]
    if (href === '/') {
      if (pathname === '/') return i
    } else if (pathname === href || pathname.startsWith(`${href}/`)) {
      return i
    }
  }
  return -1
}

export function useSwipeNav(routes: readonly string[]) {
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    const currentIndex = resolveTabIndex(pathname, routes)
    if (currentIndex === -1) return

    let active = false
    let startX = 0
    let startY = 0
    let startTime = 0

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        active = false
        return
      }
      if (!window.matchMedia('(max-width: 720px)').matches) return
      if (document.documentElement.classList.contains('menu-open')) return

      const touch = e.touches[0]
      if (touch.clientX < 20 || touch.clientX > window.innerWidth - 20) return
      if (hasHorizontalScrollableAncestor(e.target)) return

      active = true
      startX = touch.clientX
      startY = touch.clientY
      startTime = Date.now()
    }

    const onTouchMove = (e: TouchEvent) => {
      if (!active) return
      if (e.touches.length !== 1) {
        active = false
        return
      }
      const touch = e.touches[0]
      const dy = Math.abs(touch.clientY - startY)
      const dx = Math.abs(touch.clientX - startX)
      if (dy > 45 && dy > dx) {
        active = false
      }
    }

    const onTouchEnd = (e: TouchEvent) => {
      if (!active) return
      active = false

      const touch = e.changedTouches[0]
      if (!touch) return

      const dt = Date.now() - startTime
      if (dt > 600) return

      const dx = touch.clientX - startX
      const dy = touch.clientY - startY
      if (Math.abs(dx) < 65) return
      if (Math.abs(dy) > 60) return
      if (Math.abs(dx) < Math.abs(dy) * 1.6) return

      const nextIndex = dx < 0 ? currentIndex + 1 : currentIndex - 1
      if (nextIndex < 0 || nextIndex >= routes.length) return
      router.push(routes[nextIndex])
    }

    const onTouchCancel = () => {
      active = false
    }

    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchCancel, { passive: true })
    return () => {
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchCancel)
    }
  }, [pathname, router, routes])
}
