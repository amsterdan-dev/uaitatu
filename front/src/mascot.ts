import { animate } from 'motion'

const tau = 2 * Math.PI
const minPause = 3500
const clamp = (n: number) => Math.max(0, Math.min(1, n))
const smooth = (t: number) => t * t * (3 - 2 * t)
type Side = 'left' | 'right'
type Stop = { slot: HTMLElement; side: Side }
const direction = (side: Side) => side === 'left' ? 1 : -1
const opposite = (side: Side): Side => side === 'left' ? 'right' : 'left'

// Only measure the board and the top of each card. Never read task data.
function nextStop(board: HTMLElement, from?: Stop): Stop | undefined {
  const viewport = board.getBoundingClientRect()
  const left = Math.max(0, viewport.left), right = Math.min(innerWidth, viewport.right)
  const origin = from?.slot.closest('.column')
  const start = origin?.getBoundingClientRect().left
  const choices: HTMLElement[] = []
  for (const column of board.querySelectorAll<HTMLElement>(':scope > .column')) {
    const box = column.getBoundingClientRect()
    if (box.left < left || box.right > right || column === origin) continue
    if (from && start !== undefined && (box.left - start) * direction(from.side) <= 0) continue
    for (const slot of column.querySelectorAll<HTMLElement>('.card-slot')) {
      const bounds = slot.getBoundingClientRect()
      if (bounds.top >= innerHeight - 12) break
      if (bounds.top >= Math.max(0, viewport.top) + 28 && bounds.width > 0) choices.push(slot)
    }
  }
  if (!choices.length) return
  const slot = choices[Math.floor(Math.random() * choices.length)]
  // A roll to the right starts on the left and enters the next card on the left.
  return { slot, side: from?.side ?? (Math.random() < .5 ? 'left' : 'right') }
}

function centerOf(element: HTMLElement) {
  const box = element.getBoundingClientRect()
  return box.left + box.width / 2
}

// The original SVG faces left. All joints use the drawing's coordinate system.
function rig(actor: HTMLElement) {
  const part = (name: string) => actor.querySelector<SVGGraphicsElement>(`[data-part="${name}"]`)!
  const head = part('head'), tail = part('tail'), shell = part('shell')
  const legs = [part('paw'), part('fore'), part('hind'), part('back')]
  const hips = [425, 342, 662, 560]
  const body = actor.querySelector<HTMLElement>('.tatu-body')!
  const ball = actor.querySelector<SVGSVGElement>('.tatu-ball')!

  function walk(phase = 0, stride = 0, nose = 0, tuck = 0) {
    const step = Math.sin(phase) * stride
    legs.forEach((leg, i) => {
      const side = i === 0 || i === 3 ? 1 : -1
      const lift = Math.max(0, Math.cos(phase) * side) * stride
      leg.setAttribute('transform', `translate(0 ${-16 * lift - 94 * tuck}) rotate(${24 * side * step} ${hips[i]} 600)`)
    })
    head.setAttribute('transform', `rotate(${nose + 2 * step - 68 * tuck} 338 536)`)
    tail.setAttribute('transform', `rotate(${step * 6 - nose * .65 + 82 * tuck} 735 573)`)
    shell.setAttribute('transform', `translate(0 ${-4 * Math.abs(step) + 20 * tuck})`)
  }
  function curl(t: number) {
    walk(0, 0, 0, t)
    const blend = smooth(clamp((t - .28) / .65))
    body.style.opacity = String(1 - blend)
    body.style.transform = `scale(${1 - .36 * t}, ${1 - .16 * Math.sin(Math.PI * t)})`
    ball.style.opacity = String(blend)
    ball.style.transform = `scale(${.72 + t * .28})`
  }
  return { walk, curl, ball }
}

const blocked = '.dialog, .card-drag-origin, .dragging, .floating-menu, .filter-menu, .select-menu, html[data-workspace-hidden]'

// The same decorative element belongs to the landscape or to one card slot.
// A slot moves with its card, including when the layout or zoom changes.
export function startMascot(actor: HTMLElement, board: HTMLElement | null) {
  const home = actor.parentElement!
  const { walk, curl, ball } = rig(actor)
  let timer = 0
  let animation: ReturnType<typeof animate> | undefined
  let current: Stop | undefined
  const departed = new Set<HTMLElement>()

  function wait(ms: number, next: () => void) {
    timer = window.setTimeout(next, ms)
  }
  function play(duration: number, frame: (progress: number) => void, next: () => void) {
    frame(0)
    animation = animate(0, 1, { duration, ease: 'linear', onUpdate: frame,
      onComplete() {
        animation = undefined
        next()
      },
    })
  }
  function place(stop?: Stop) {
    current = stop
    if (!stop) departed.clear()
    const parent = stop?.slot ?? home
    if (actor.parentElement !== parent) parent.append(actor)
    actor.dataset.side = stop?.side ?? 'right'
    actor.style.transform = ''
    actor.style.opacity = ''
    ball.style.rotate = ''
    curl(0)
  }
  function rest() {
    actor.dataset.pose = 'rest'
    if (board) wait(minPause + Math.random() * 2200, depart)
  }
  function stroll() {
    actor.dataset.pose = 'walk'
    const card = current
    if (card) {
      // Mirror the starting centre across the card, retaining the CSS inset on both sides.
      const distance = 2 * (centerOf(card.slot) - centerOf(actor))
      const seconds = Math.max(.7, Math.abs(distance) / 80)
      const cycles = Math.max(1, Math.round(Math.abs(distance) / 22))
      const turnTime = .32
      play(seconds + turnTime, t => {
        const elapsed = t * (seconds + turnTime)
        const run = clamp(elapsed / seconds)
        const progress = smooth(run)
        const turn = smooth(clamp((elapsed - seconds) / turnTime))
        const phase = progress * cycles * tau
        const weight = Math.min(1, 8 * run, 8 * (1 - run))
        walk(phase, weight, 6 * Math.sin(turn * Math.PI))
        const lift = weight * Math.abs(Math.sin(phase))
        actor.style.transform = `translate(${distance * progress}px, ${-lift}px) rotateY(${180 * turn}deg)`
      }, () => {
        place({ slot: card.slot, side: opposite(card.side) })
        rest()
      })
      return
    }
    const distance = .85 * actor.offsetWidth
    play(1.65, t => {
      const run = Math.min(1, t / .7)
      const weight = Math.sin(Math.PI * run)
      const sniff = Math.max(0, (t - .6) / .4)
      const phase = run * tau * 3
      walk(phase, weight, Math.sin(sniff * Math.PI) * (7 + 4 * Math.sin(sniff * tau * 2)))
      const x = distance * (1 - smooth(run))
      actor.style.transform = `translate(${x}px, ${-weight * Math.abs(Math.sin(phase)) * 4}%)`
    }, rest)
  }
  function arrive(stop?: Stop) {
    if (document.querySelector(blocked) || (stop && !board?.contains(stop.slot))) return pause()
    place(stop)
    if (!actor.offsetWidth) return rest()
    actor.dataset.pose = 'unroll'
    const sign = stop ? direction(stop.side) : -1
    const start = stop ? 0 : actor.offsetWidth * .85
    const radius = ball.clientHeight / 2 || 1
    play(.64, t => {
      const pop = Math.min(1, t / .56)
      const unfold = smooth(clamp((t - .35) / .65))
      const arc = Math.sin(pop * Math.PI)
      curl(1 - unfold)
      const x = (1 - pop) ** 2 * radius
      ball.style.rotate = `${-sign * x / radius}rad`
      actor.style.opacity = String(clamp(pop * 4))
      actor.style.transform = `translate(${start - sign * x}px, ${-arc * 5}%) scale(${1 - (1 - pop) ** 3})`
    }, stroll)
  }
  function depart() {
    if (!board || !board.isConnected || document.querySelector(blocked) ||
        (current && !board.contains(current.slot))) return pause()
    // Let a return trip finish, then visit the hills instead of looping between two cards.
    const next = current && departed.has(current.slot) ? undefined : nextStop(board, current)
    if (!current && !next) return rest()
    if (current) departed.add(current.slot)
    if (!actor.offsetWidth) return arrive(next)

    const center = centerOf(actor)
    const towardCard = next && centerOf(next.slot) < center ? -1 : 1
    const sign = current ? direction(current.side) : towardCard
    const edge = (current?.slot ?? home).getBoundingClientRect()
    const distance = Math.max(0, (sign > 0 ? edge.right - center : center - edge.left) - actor.offsetWidth / 2)
    actor.dataset.pose = 'curl'
    play(.36, t => {
      curl(smooth(t))
      actor.style.transform = `translateX(${-sign * 2 * Math.sin(t * Math.PI)}px)`
    }, () => {
      actor.dataset.pose = 'roll'
      const radius = ball.clientHeight / 2 || 1
      play(.46 + distance / 580, t => {
        // Rolling without slipping: angle in radians = distance / radius.
        const run = clamp(t / .84)
        const x = sign * distance * run * run
        const sink = smooth(clamp((t - .84) / .16))
        ball.style.rotate = `${x / radius}rad`
        actor.style.transform = `translateX(${x}px) scale(${1 - sink})`
        actor.style.opacity = String(1 - sink)
      }, () => {
        actor.dataset.pose = 'away'
        wait(180, () => arrive(next))
      })
    })
  }

  function reset() {
    window.clearTimeout(timer)
    animation?.stop()
    animation = undefined
    if (current || actor.dataset.pose !== 'rest') {
      place()
      actor.dataset.pose = 'rest'
    }
  }
  function pause() {
    reset()
    if (board) wait(minPause, depart)
  }
  const events = ['scroll', 'resize', 'pointerdown', 'keydown']
  if (board) for (const event of events) window.addEventListener(event, pause, true)
  if (actor.offsetWidth) stroll()
  else rest()
  return () => {
    for (const event of events) window.removeEventListener(event, pause, true)
    reset()
  }
}
