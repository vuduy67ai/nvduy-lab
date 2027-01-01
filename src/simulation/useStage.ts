import { useLayoutEffect, useRef, useState } from 'react'
import type { Playback } from './usePlayback'

// Trình duyệt không hỗ trợ toàn màn hình cho phần tử HTML vẫn có thể
// dành toàn bộ vùng hiển thị của trang cho thí nghiệm.
export function useStage({ controls }: Playback) {
  const root = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<'normal' | 'native' | 'page'>('normal')
  const expanded = mode !== 'normal'
  const previousScroll = useRef(0)

  useLayoutEffect(() => {
    const el = root.current!
    function onChange() {
      if (document.fullscreenElement === el) setMode('native')
      else setMode('normal')
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  useLayoutEffect(() => {
    if (!expanded) return
    const el = root.current!
    const outside = Array.from(document.querySelectorAll<HTMLElement>('#root > :not(main)'))
    outside.forEach((node) => (node.inert = true))
    el.scrollTop = 0
    if (!el.contains(document.activeElement)) el.focus({ preventScroll: true })
    return () => {
      outside.forEach((node) => (node.inert = false))
      if (el.isConnected) window.scrollTo({ top: previousScroll.current, behavior: 'instant' })
    }
  }, [expanded])
  function toggleStage() {
    const el = root.current
    if (!el) return
    if (document.fullscreenElement === el) {
      void document.exitFullscreen().catch(() => {
        if (!document.fullscreenElement) setMode('normal')
      })
    } else if (expanded) setMode('normal')
    else {
      previousScroll.current = window.scrollY
      if (document.fullscreenEnabled && el.requestFullscreen) {
        el.requestFullscreen().catch(() => {
          if (el.isConnected) setMode('page')
        })
      } else setMode('page')
    }
  }
  useLayoutEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.isComposing ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.shiftKey ||
        document.querySelector('dialog[open]')
      )
        return
      const target = e.target as HTMLElement
      if (e.key === 'Escape' && expanded) {
        if (!e.repeat) toggleStage()
        return
      }
      if (target.closest('header,footer') || document.querySelector('nav.open')) return
      if (target.isContentEditable || target.closest('input,textarea,select,[role=slider]')) return
      if (e.code === 'Space' && target.closest('button,a')) return
      if (e.code === 'Space') {
        if (!e.repeat) controls.toggle()
      } else if (e.key === 'ArrowLeft') controls.previous()
      else if (e.key === 'ArrowRight') controls.next()
      else if (e.key === 'Home') controls.reset()
      else if (e.key === 'End') controls.seek(controls.last)
      else if (e.key.toLowerCase() === 'f') {
        if (!e.repeat) toggleStage()
      } else return
      e.preventDefault()
    }
    document.addEventListener('keydown', keyboard)
    return () => document.removeEventListener('keydown', keyboard)
  }, [controls, mode])
  return { root, expanded, toggleStage }
}
