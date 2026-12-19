import { animate } from 'motion'
import { onCleanup, onMount } from 'solid-js'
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

// The static SVG is a local asset. All joints use its original coordinate system.
function rig(root: HTMLElement) {
  const part = (name: string) => root.querySelector<SVGGraphicsElement>(`[data-part="${name}"]`)!
  const head = part('head'), tail = part('tail'), shell = part('shell')
  const legs = [part('paw'), part('fore'), part('hind'), part('back')]
  const hips = [425, 342, 662, 560]
  return (phase: number, stride: number, nose: number) => {
    const step = Math.sin(phase) * stride
    legs.forEach((leg, i) => {
      const side = i === 0 || i === 3 ? 1 : -1
      const lift = Math.max(0, Math.cos(phase) * side) * stride
      leg.setAttribute('transform', `translate(0 ${-16 * lift}) rotate(${24 * side * step} ${hips[i]} 600)`)
    })
    head.setAttribute('transform', `rotate(${nose + 2 * step} 338 536)`)
    tail.setAttribute('transform', `rotate(${step * 6 - nose * .65} 735 573)`)
    shell.setAttribute('transform', `translate(0 ${-4 * Math.abs(step)})`)
  }
}

const tau = 2 * Math.PI
function perform(root: HTMLElement, walk: boolean) {
  const pose = rig(root)
  const duration = walk ? 1.65 : .85
  return animate(0, 1, { duration, ease: 'linear', onUpdate(t) {
    const run = walk ? Math.min(1, t / .7) : 1
    const weight = Math.sin(Math.PI * run)
    const sniff = walk ? Math.max(0, (t - .6) / .4) : t
    pose(run * tau * 3, weight, Math.sin(sniff * Math.PI) * (7 + 4 * Math.sin(sniff * tau * 2)))
    root.style.transform = `translate(${(1 - run) * 85}%, ${-weight * Math.abs(Math.sin(run * tau * 3)) * 4}%)`
  } })
}

export function Serra() {
  let actor!: HTMLSpanElement
  let stop: (() => void) | undefined
  function play(walk: boolean) {
    if (quiet() || stop || !actor.getClientRects().length) return
    const animation = perform(actor, walk)
    stop = () => { animation.stop(); actor.style.transform = ''; rig(actor)(0, 0, 0); stop = undefined }
    animation.then(() => { stop = undefined })
  }
  onMount(() => {
    const cancel = () => stop?.()
    const system = matchMedia(media)
    system.addEventListener('change', cancel)
    window.addEventListener('uaitatu:motion', cancel)
    const frame = requestAnimationFrame(() => play(true))
    onCleanup(() => {
      cancelAnimationFrame(frame)
      cancel()
      system.removeEventListener('change', cancel)
      window.removeEventListener('uaitatu:motion', cancel)
    })
  })
  return <div class="serra" aria-hidden="true" onPointerEnter={() => play(false)}>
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
    <span ref={actor} class="tatu" innerHTML={drawing} />
  </div>
}

export function enterSurface(element: HTMLElement) {
  if (quiet()) return
  const animation = animate(element, { opacity: [.65, 1], transform: ['translateY(7px)', 'translateY(0px)'] },
    { duration: .22, ease: [.2, .8, .18, 1] })
  onCleanup(() => animation.cancel())
}

// The visitor has no data, focus or hit target. Its only coordinates are a visible card edge.
export function cardVisitor(board: HTMLElement) {
  const stage = document.createElement('span')
  stage.className = 'burrow'
  stage.setAttribute('aria-hidden', 'true')
  stage.innerHTML = drawing
  const pose = rig(stage)
  const actor = stage.querySelector('svg')!
  let timer = 0
  let animation: ReturnType<typeof animate> | undefined
  function clear() {
    window.clearTimeout(timer)
    animation?.stop()
    animation = undefined
    stage.remove()
  }
  function visit(card: HTMLElement, travel = false) {
    if (quiet() || !board.isConnected || !board.contains(card) || document.hidden ||
        document.querySelector('.dialog, .card-drag-origin, .dragging, .floating-menu, .filter-menu')) return
    const box = card.getBoundingClientRect()
    if (box.top < 36 || box.top > innerHeight || box.right > innerWidth || box.left < 0) return
    clear()
    stage.style.left = box.right - 92 + 'px'
    stage.style.top = box.top - 36 + 'px'
    document.body.append(stage)
    animation = animate(0, 1, { duration: 1.24, ease: 'linear', onUpdate(t) {
      const emerge = Math.min(1, t / .28)
      const dive = Math.max(0, (t - .66) / .34)
      const depth = (1 - emerge) ** 3 + dive ** 2
      const angle = 30 * (1 - emerge) - 52 * dive
      stage.dataset.pose = t < .28 ? 'emerge' : t < .66 ? 'sniff' : 'dive'
      stage.style.setProperty('--opening', String(Math.sin(t * Math.PI) ** .4))
      actor.style.transform = `translate(${12 - t * 23}%, ${depth * 135}%) rotate(${angle}deg)`
      pose(t * tau * 4, .68, 8 * Math.sin(t * tau * 2) - dive * 12)
    }, onComplete: () => {
      animation = undefined
      stage.remove()
      if (!travel || !card.matches(':hover, :focus-visible')) return
      // One short trip to a neighbour, with no auto-scroll or change to selection.
      const first = card.closest('.column')
      const next = Array.from(board.querySelectorAll<HTMLElement>('.column')).flatMap(column => {
        if (column === first) return []
        const other = column.querySelector<HTMLElement>('.task-card')
        if (!other) return []
        const bounds = other.getBoundingClientRect()
        return bounds.left >= 0 && bounds.right <= innerWidth && bounds.top >= 36 && bounds.top < innerHeight
          ? [{ other, distance: Math.abs(bounds.left - box.left) }] : []
      }).sort((a, b) => a.distance - b.distance)[0]?.other
      if (next) timer = window.setTimeout(() => visit(next), 120)
    } })
  }
  function intent(event: Event) {
    if (quiet() || !(event.target instanceof Element) ||
      (event instanceof PointerEvent && (event.pointerType !== 'mouse' || event.buttons))) return
    const card = event.target.closest<HTMLElement>('.task-card')
    if (!card || (event instanceof MouseEvent && event.relatedTarget instanceof Node && card.contains(event.relatedTarget))) return
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      if (card.matches(':hover, :focus-visible')) visit(card, true)
    }, 420)
  }
  const system = matchMedia(media)
  board.addEventListener('pointerover', intent)
  board.addEventListener('focusin', intent)
  const events = ['scroll', 'resize', 'pointerdown', 'keydown', 'visibilitychange', 'uaitatu:motion']
  for (const event of events) window.addEventListener(event, clear, true)
  system.addEventListener('change', clear)
  onCleanup(() => {
    clear()
    board.removeEventListener('pointerover', intent)
    board.removeEventListener('focusin', intent)
    for (const event of events) window.removeEventListener(event, clear, true)
    system.removeEventListener('change', clear)
  })
  return (id: string) => {
    clear()
    timer = window.setTimeout(() => {
      const target = board.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(id)}"] .task-card`)
      if (target) visit(target)
    }, 120)
  }
}
