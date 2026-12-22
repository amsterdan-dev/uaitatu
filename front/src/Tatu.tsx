import { animate } from 'motion'
import { createEffect, createMemo, onCleanup, onMount } from 'solid-js'
import { startMascot } from './mascot'
import drawing from './tatu.svg?raw'

const preference = 'uaitatu:motion'
const media = '(prefers-reduced-motion: reduce)'
export function quiet() {
  return window.matchMedia(media).matches || document.documentElement.hasAttribute('data-quiet')
}

export function setQuiet(value: boolean) {
  document.documentElement.toggleAttribute('data-quiet', value)
  try { localStorage.setItem(preference, value ? 'off' : 'auto') } catch { /* Use this page only. */ }
  window.dispatchEvent(new Event('uaitatu:motion'))
}

export function useMotionPreference() {
  onMount(() => {
    const sync = (event?: StorageEvent) => {
      if (event?.key && event.key !== preference) return
      try { document.documentElement.toggleAttribute('data-quiet', localStorage.getItem(preference) === 'off') }
      catch { /* Respect the system setting without persistent storage. */ }
      window.dispatchEvent(new Event('uaitatu:motion'))
    }
    sync()
    window.addEventListener('storage', sync)
    onCleanup(() => window.removeEventListener('storage', sync))
  })
}

export function Serra(props: { board?: string }) {
  let actor!: HTMLSpanElement
  // Re-reading or saving the same board must not restart the entrance.
  const boardId = createMemo(() => props.board)
  createEffect(() => {
    const inBoard = boardId() !== undefined
    const system = matchMedia(media)
    const forced = matchMedia('(forced-colors: active)')
    let frame = 0
    let stop: (() => void) | undefined
    function sync() {
      cancelAnimationFrame(frame)
      stop?.()
      stop = undefined
      if (quiet() || forced.matches || document.hidden) return
      // Wait for the sibling board to mount and for its first layout.
      frame = requestAnimationFrame(() => {
        const board = inBoard ? actor.closest('.workspace')?.querySelector<HTMLElement>('.kanban') : null
        stop = startMascot(actor, board ?? null)
      })
    }
    system.addEventListener('change', sync)
    forced.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('uaitatu:motion', sync)
    sync()
    onCleanup(() => {
      cancelAnimationFrame(frame)
      stop?.()
      system.removeEventListener('change', sync)
      forced.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('uaitatu:motion', sync)
    })
  })
  return <div class="serra" aria-hidden="true">
    <svg viewBox="0 0 540 120" fill="none" class="horizonte">
      <circle cx="337" cy="51" r="31" fill="var(--sun)" />
      <path fill="var(--far)" d="M4 109Q36 99 48 92L88 82 137 59 146 60 157 55 184 62 197 69 226 72 265 60 278 59 325 41 346 51 359 50 379 59 392 60 427 75 467 88 535 109Z"/>
      <path fill="var(--ridge)" d="M8 109L79 92 107 77 118 80 151 73 182 81 214 80 259 65 280 69 323 81 372 69 404 56 431 67 466 76 478 86 524 109Z"/>
      <path fill="var(--near)" d="M8 110L69 96 109 87 155 92 186 90 257 103 294 99 330 88 371 89 415 77 460 85 483 96 532 109Z"/>
      <path fill="var(--ground)" d="M0 110Q90 105 145 102T276 105Q320 107 363 102T452 101L540 110Q260 119 0 110Z"/>
      <g stroke="var(--ground)" stroke-linecap="round" stroke-width="1.6">
        <path d="M111 105q-1-10-7-15m8 15q1-8 6-11m-8 11-9-4m266 2q-2-6-7-9m9 8 3-11m1 11q1-5 6-7M74 106l-4-7m6 6 3-4"/>
        <path d="M205 39q6-1 10 4 2-6 10-7m-45 10q5-1 8 3 3-4 7-4m30-22q5 0 8 4 1-5 7-6"/>
      </g>
      <path fill="var(--ground)" d="m419 102 4-16-10-12-5 1-6-3-4 1q-9-6 2-9-1-6 8-5 8-8 16 1l2 4q4 7-6 8l-3 1 8 8 4-19-8-8q-10 5-14-2-6-2-3-8 1-4 7-4 7-7 12-3 2-6 10-5 8-2 12 4 6-3 9 3 12 0 8 8-2 7-11 5-5 7-14 3l-4 12 9-4q0-6 8-5 9-8 17-1 13-1 13 7-1 7-11 6-4 6-13 1l-8-2-15 6-5 15 1 12Zm10-45 1-7-6 2Z" fill-rule="evenodd"/>
    </svg>
    <span ref={actor} class="tatu" aria-hidden="true" data-pose="rest">
      <span class="tatu-body" innerHTML={drawing} />
      <svg class="tatu-ball" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
        {/* Curved armour plates leave seams in the same negative space as the walking pose. */}
        <path d="M2 50A48 48 0 0 1 38 3Q15 24 21 62Q10 64 4 58Z"/>
        <path d="M44 2Q16 28 27 64L39 60Q29 23 56 2Z"/>
        <path d="M62 4Q36 21 44 58L56 54Q52 25 73 8Z"/>
        <path d="M78 11Q59 26 61 52L74 49Q75 29 89 22Z"/>
        <path d="M92 27Q75 39 80 59Q85 74 73 84Q57 98 33 88Q48 100 70 93A48 48 0 0 0 92 27Z"/>
        <path fill-rule="evenodd" d="M6 64Q14 68 26 70Q53 61 57 60L68 54L67 63Q80 71 65 82Q47 92 28 79Q12 78 6 64ZM55 70a4 4 0 1 0 8 0a4 4 0 1 0-8 0Z"/>
      </svg>
    </span>
  </div>
}

export function enterSurface(element: HTMLElement) {
  if (quiet()) return
  // Keep text and its background opaque throughout the transition.
  const animation = animate(element, { transform: ['translateY(7px)', 'translateY(0px)'] },
    { duration: .22, ease: [.2, .8, .18, 1] })
  onCleanup(() => animation.cancel())
}
