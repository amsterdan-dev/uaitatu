import { Alert } from '@kobalte/core/alert'
import { Content as AlertDialogContent, Description as AlertDialogDescription } from '@kobalte/core/alert-dialog'
import { Badge } from '@kobalte/core/badge'
import { Button } from '@kobalte/core/button'
import {
  CloseButton as DialogCloseButton, Content as StandardDialogContent, Overlay as DialogOverlay,
  Portal as DialogPortal, Root as DialogRoot, Title as DialogTitle, useDialogContext,
} from '@kobalte/core/dialog'
import { DropdownMenu } from '@kobalte/core/dropdown-menu'
import { Image } from '@kobalte/core/image'
import { Link } from '@kobalte/core/link'
import { Popover } from '@kobalte/core/popover'
import { RadioGroup } from '@kobalte/core/radio-group'
import { Select } from '@kobalte/core/select'
import { TextField } from '@kobalte/core/text-field'
import { Toast, toaster } from '@kobalte/core/toast'
import { ToggleGroup } from '@kobalte/core/toggle-group'
import { Tooltip } from '@kobalte/core/tooltip'
import { createFileRoute, useNavigate } from '@tanstack/solid-router'
import {
  ArrowLeft, ArrowRight, ArrowRightLeft, CalendarDays, Check, ChevronDown, ChevronRight,
  Circle, CircleCheck, CircleDashed, CircleHelp, CirclePlay, Columns3, Copy, Ellipsis,
  Eye, EyeOff, FileText, Flag, GitBranch, GitCommitHorizontal, GitFork, History, Inbox, Kanban, KeyRound,
  Layers3, List, Moon, Pencil, Plus, RefreshCw, Search, SlidersHorizontal, Sun, Tag, Trash2, UserRound, X,
} from 'lucide-solid'
import { batch, createMemo, createSignal, createUniqueId, For, onCleanup, onMount, Show, type JSX } from 'solid-js'
import { createStore } from 'solid-js/store'
import { Portal } from 'solid-js/web'
import { micromark } from 'micromark'
import { gfm, gfmHtml } from 'micromark-extension-gfm'
import { drag as motionDrag, motionValue } from 'motion'
import { animate } from 'motion/mini'
import { colors, priorities, reorderColumns, type Board, type Card, type Color, type Column, type Command, type Draft, type Snapshot } from '../model'
import { getWorkspace, saveWorkspace, signIn, signOut } from '../server/functions'
import { useTheme } from '../theme'

type View = 'board' | 'list' | 'deadlines' | 'history'
type TaskRow = { card: Card; column: Column }
type CardPosition = { column: string; before?: string }
type CardDrag = {
  board: string
  card: Card
  element: HTMLElement
  origin: CardPosition
  destination?: CardPosition
  width: number
  height: number
  grabX: number
  grabY: number
}
type ColumnDrag = {
  board: string
  id: string
  element: HTMLElement
  grabOffset: number
  source: number
  centers: number[]
  destination: number
}
type PendingMove =
  | { type: 'card'; board: string; id: string; cardsByColumn: Map<string, Card[]> }
  | { type: 'column'; board: string; id: string; columns: Column[] }
type Modal =
  | { type: 'board'; board?: Board }
  | { type: 'column'; board: Board; column?: Column }
  | { type: 'card'; board: Board; column: Column; card?: Card }
  | { type: 'settings' }
  | { type: 'confirm'; message: string; command: Command }

export const Route = createFileRoute('/')({
  validateSearch: (input: Record<string, unknown>): { board?: string; view?: View } => ({
    board: typeof input.board === 'string' ? input.board : undefined,
    view: input.view === 'list' || input.view === 'deadlines' || input.view === 'history' ? input.view : undefined,
  }),
  loader: () => getWorkspace(),
  component: Workspace,
})

const priorityNames: Record<Draft['priority'], string> = {
  none: 'Sem prioridade', low: 'Baixa', medium: 'Média', high: 'Alta',
}
const priorityOptions = priorities.map((priority) => ({ value: priority, label: priorityNames[priority], priority }))
const markdownOptions = {
  allowDangerousHtml: false,
  allowDangerousProtocol: false,
  extensions: [gfm()],
  htmlExtensions: [gfmHtml()],
}
const colorNames: Record<Color, string> = {
  violet: 'Violeta', blue: 'Azul', green: 'Verde', amber: 'Âmbar', pink: 'Rosa', slate: 'Cinza',
}
const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
const shortDate = (date: string) => date ? new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric', month: 'short', timeZone: 'UTC',
}).format(new Date(date)).replace(' de ', ' ').replace('.', '') : ''
const searchText = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR')

function groupByDeadline(tasks: TaskRow[]) {
  const groups = new Map<string, TaskRow[]>()
  for (const task of tasks) {
    const date = task.card.due
    const items = groups.get(date)
    if (items) items.push(task)
    else groups.set(date, [task])
  }
  const undated = groups.get('')
  groups.delete('')
  const ordered = [...groups].sort(([a], [b]) => a.localeCompare(b))
  if (undated) ordered.push(['', undated])
  return ordered
}

function deadlineLabel(date: string) {
  if (!date) return 'Sem prazo'
  return new Date(date).toLocaleDateString('pt-BR', {
    timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
}
function identityColor(label: string): Color {
  // FNV-1a keeps the tone stable across views, browsers and sessions.
  let hash = 2166136261
  for (const symbol of label.trim().toLocaleLowerCase('pt-BR').normalize('NFC')) {
    hash = Math.imul(hash ^ (symbol.codePointAt(0) ?? 0), 16777619)
  }
  return colors[(hash >>> 0) % colors.length] ?? colors[0]
}
const tagColor = (tag: string) => /segurança/i.test(tag) ? 'pink' : /backup/i.test(tag) ? 'blue'
  : /document/i.test(tag) ? 'amber' : /monitor/i.test(tag) ? 'green' : identityColor(tag)

function dragPointer(event: MouseEvent | TouchEvent) {
  const pointer = 'clientX' in event ? event : event.changedTouches[0]
  if (pointer) return { x: pointer.clientX, y: pointer.clientY }
}

function scrollAtEdge(position: number, start: number, end: number) {
  const edge = 44
  const speed = position < start + edge ? position - start - edge
    : position > end - edge ? position - end + edge : 0
  return Math.sign(speed) * Math.min(16, Math.ceil(Math.abs(speed) / 4))
}

function Workspace() {
  const initial = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/' })
  const [data, setData] = createSignal(initial())
  const [modal, setModal] = createSignal<Modal>()
  const [query, setQuery] = createSignal('')
  const [assignee, setAssignee] = createSignal('')
  const [priority, setPriority] = createSignal('')
  const [tag, setTag] = createSignal('')
  const [filters, setFilters] = createSignal(false)
  const [busy, setBusy] = createSignal(false)
  const [alert, setAlert] = createSignal('')
  const [cardDrag, setCardDrag] = createSignal<CardDrag>()
  const [cardPointer, setCardPointer] = createSignal({ x: 0, y: 0 })
  const [columnDrag, setColumnDrag] = createSignal<ColumnDrag>()
  const [pendingMove, setPendingMove] = createSignal<PendingMove>()
  const [moveError, setMoveError] = createSignal('')
  const [moveStatus, setMoveStatus] = createSignal('')
  let searchInput: HTMLInputElement | undefined
  let kanban: HTMLDivElement | undefined
  let columnScrollFrame = 0
  let columnPointerX = 0
  let cardScrollFrame = 0
  const orderAnimations = new WeakMap<HTMLElement, ReturnType<typeof animate>>()
  const state = () => data().state
  const board = createMemo(() => state()?.boards.find((item) => item.id === search().board) ?? state()?.boards[0])
  const displayedCards = (boardId: string, column: Column) => {
    const pending = pendingMove()
    return (pending?.type === 'card' && pending.board === boardId ? pending.cardsByColumn.get(column.id) : undefined) ?? column.cards
  }
  const displayedColumns = (current: Board) => {
    const pending = pendingMove()
    return pending?.type === 'column' && pending.board === current.id ? pending.columns : current.columns
  }
  const kanbanColumns = createMemo(() => {
    const current = board()
    return new Map(current && displayedColumns(current).map((column) => [column.id, column]))
  })
  const previewPositions = createMemo(() => {
    const moving = columnDrag()
    if (!moving || moving.board !== board()?.id || moving.destination === moving.source) return
    const ids = [...kanbanColumns().keys()]
    ids.splice(moving.source, 1)
    ids.splice(moving.destination, 0, moving.id)
    return new Map(ids.map((id, index) => [id, index]))
  })
  const isMoving = (type: PendingMove['type'], boardId: string, id: string) => {
    const pending = pendingMove()
    return pending?.type === type && pending.board === boardId && pending.id === id
  }
  const view = () => search().view ?? 'board'
  const tasks = createMemo(() => {
    const current = board()
    if (!current) return []
    return displayedColumns(current).flatMap(column => displayedCards(current.id, column).map(card => ({ column, card })))
  })
  const uniqueValues = (key: 'assignee' | 'tag') => (
    [...new Set(tasks().map(({ card }) => card[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  )
  const members = createMemo(() => uniqueValues('assignee'))
  const tags = createMemo(() => uniqueValues('tag'))
  const filterCount = () => [assignee(), priority(), tag()].filter(Boolean).length
  const keyword = createMemo(() => searchText(query().trim()))
  const matches = (card: Card) => {
    if (assignee() && card.assignee !== assignee()) return false
    if (priority() && card.priority !== priority()) return false
    if (tag() && card.tag !== tag()) return false
    return !keyword() || [card.title, card.tag, card.assignee, '#' + card.id, card.description]
      .some((field) => searchText(field).includes(keyword()))
  }
  const visibleTasks = createMemo(() => tasks().filter(({ card }) => matches(card)))
  const clearFilters = () => {
    setAssignee('')
    setPriority('')
    setTag('')
  }

  function notify(message: string) {
    toaster.show(({ toastId }) => (
      <Toast as="div" toastId={toastId} class="toast"><Check size={17} aria-hidden="true" /><Toast.Title>{message}</Toast.Title></Toast>
    ))
  }

  onMount(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && (columnDrag() || cardDrag())) {
        event.preventDefault()
        cancelColumnDrag()
        cancelCardDrag()
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !modal() && searchInput?.isConnected) {
        event.preventDefault()
        searchInput.focus()
      }
    }
    window.addEventListener('keydown', keyboard)
    onCleanup(() => {
      window.removeEventListener('keydown', keyboard)
      cancelAnimationFrame(columnScrollFrame)
      cancelAnimationFrame(cardScrollFrame)
    })
  })

  function select(id?: string, mode?: View) {
    cancelColumnDrag()
    cancelCardDrag()
    void navigate({ search: { board: id, view: mode === 'board' ? undefined : mode } })
    setFilters(false)
  }

  function chooseBoard(id: string) {
    kanban?.scrollTo({ left: 0 })
    setQuery('')
    clearFilters()
    select(id)
  }

  async function refresh() {
    if (busy()) return
    setBusy(true)
    setAlert('')
    try {
      const result = await getWorkspace()
      if (result.state || !state() || result.locked) setData(result)
      if (result.error) setAlert(result.error)
      else if (result.state) notify('Repositório atualizado')
    } catch {
      setAlert('Não foi possível atualizar o repositório.')
    } finally {
      setBusy(false)
    }
  }

  async function apply(command: Command, optimisticMove?: PendingMove) {
    const revision = state()?.revision
    if (!revision || busy()) return
    batch(() => {
      setBusy(true)
      setAlert('')
      if (optimisticMove) {
        setMoveStatus('Salvando nova posição…')
        setPendingMove(optimisticMove)
      }
    })
    try {
      const result = await saveWorkspace({ data: { revision, command } })
      batch(() => {
        if (result.state || result.locked) setData(result)
        if (optimisticMove) setPendingMove(undefined)
        if (optimisticMove && (result.error || result.locked)) {
          setMoveError(result.error ?? 'Sua sessão expirou. Entre novamente para repetir o movimento.')
        } else if (result.error) setAlert(result.error)
        if (result.locked) setModal(undefined)
      })
      if (result.error || result.locked) return
      if (command.type !== 'card.edit' && !optimisticMove) setModal(undefined)
      if (command.type === 'board.create') chooseBoard(result.board!)
      if (command.type === 'board.delete') {
        clearFilters()
        setQuery('')
        select(undefined)
      }
      if (optimisticMove) setMoveStatus('Nova posição salva.')
      if (!optimisticMove) notify('Alteração salva no Git')
      return result.state
    } catch {
      if (optimisticMove) {
        setMoveError('A posição anterior foi restaurada porque não foi possível confirmar o salvamento no Git. Tente novamente.')
      } else {
        setAlert('Não foi possível salvar a alteração. Revise os campos e tente novamente.')
      }
    } finally {
      batch(() => {
        if (optimisticMove) {
          setPendingMove(undefined)
          if (moveError()) setMoveStatus('')
        }
        setBusy(false)
      })
    }
  }

  function open(value: Modal) {
    if (pendingMove()) return
    setAlert('')
    setModal(value)
  }

  function confirm(message: string, command: Command) {
    open({ type: 'confirm', message, command })
  }

  function moveCard(target: Board, column: string, card: Card, { column: destination, before }: CardPosition) {
    const source = target.columns.find(({ id }) => id === column)
    const destinationColumn = target.columns.find(({ id }) => id === destination)
    if (!source || !destinationColumn) return

    const remaining = source.cards.filter(({ id }) => id !== card.id)
    const destinationCards = destinationColumn === source ? [...remaining] : [...destinationColumn.cards]
    const position = before ? destinationCards.findIndex(({ id }) => id === before) : destinationCards.length
    if (position < 0) return
    destinationCards.splice(position, 0, card)

    void apply(
      { type: 'card.move', board: target.id, column, card: card.id, destination, before },
      { type: 'card', board: target.id, id: card.id, cardsByColumn: new Map([[source.id, remaining], [destination, destinationCards]]) },
    )
  }

  function cardSlots(column: HTMLElement) {
    return Array.from(column.querySelectorAll<HTMLElement>('.card-slot'))
  }

  function animateCards(update: () => void, ...positions: (CardPosition | undefined)[]) {
    const affected = new Set(positions.map((position) => position?.column))
    const cards = columnElements().filter((column) => affected.has(column.dataset.columnId)).flatMap(cardSlots)
    animateOrder(cards.filter((element) => element !== cardDrag()?.element), 'Y', update)
  }

  function bindCardDrag(element: HTMLElement, column: string, card: Card) {
    onMount(() => {
      let grabX = 0
      let grabY = 0
      function rememberGrab(event: PointerEvent) {
        const bounds = element.getBoundingClientRect()
        grabX = event.clientX - bounds.left
        grabY = event.clientY - bounds.top
      }
      element.addEventListener('pointerdown', rememberGrab)
      const stop = motionDrag(element, {
        momentum: false,
        x: motionValue(0),
        onStart(event) {
          const current = board()
          const pointer = dragPointer(event)
          if (!current || !pointer || busy() || cardDrag() || columnDrag()) return
          const { width, height } = element.getBoundingClientRect()
          const origin = { column, before: (element.nextElementSibling as HTMLElement | null)?.dataset.cardId }
          orderAnimations.get(element)?.cancel()
          setCardPointer(pointer)
          animateOrder(cardSlots(element.closest<HTMLElement>('.column')!).filter((slot) => slot !== element), 'Y', () => {
            setCardDrag({ board: current.id, card, element, origin, destination: origin, width, height, grabX, grabY })
          })
        },
        onMove(event) {
          const pointer = dragPointer(event)
          if (!pointer || cardDrag()?.element !== element) return
          setCardPointer(pointer)
          previewCardDrop(pointer)
          if (!cardScrollFrame) scrollWhileDraggingCard()
        },
        onEnd(event) {
          if (cardDrag()?.element !== element) return
          const pointer = dragPointer(event)
          if (event.type.endsWith('cancel') || !pointer) return cancelCardDrag()
          finishCardDrop(pointer)
        },
      })
      onCleanup(() => {
        stop()
        element.removeEventListener('pointerdown', rememberGrab)
        if (cardDrag()?.element === element) resetCardDrag()
      })
    })
  }

  function cardPositionAt({ x, y }: { x: number; y: number }): CardPosition | undefined {
    const column = document.elementFromPoint(x, y)?.closest<HTMLElement>('.column[data-column-id]')
    const id = column?.dataset.columnId
    const list = column?.querySelector<HTMLElement>('.card-list')
    if (!column || !id || !list || !kanban?.contains(column)) return
    const top = list.getBoundingClientRect().top
    const before = cardSlots(column).find((slot) => (
      slot !== cardDrag()?.element && y < top + slot.offsetTop + slot.offsetHeight / 2
    ))?.dataset.cardId
    return { column: id, before }
  }

  function previewCardDrop(pointer: { x: number; y: number }) {
    const moving = cardDrag()
    if (!moving) return
    const position = cardPositionAt(pointer)
    if (position?.column === moving.destination?.column && position?.before === moving.destination?.before) return
    animateCards(() => setCardDrag({ ...moving, destination: position }), moving.destination, position)
  }

  function scrollWhileDraggingCard() {
    cardScrollFrame = 0
    if (!cardDrag() || !kanban) return
    const { x, y } = cardPointer()
    const { left, right, top, bottom } = kanban.getBoundingClientRect()
    const previousLeft = kanban.scrollLeft
    const previousY = window.scrollY
    if (y >= top && y <= bottom) kanban.scrollLeft += scrollAtEdge(x, left, right)
    if (x >= left && x <= right) window.scrollBy(0, scrollAtEdge(y, Math.max(top, 0), Math.min(bottom, window.innerHeight)))
    if (previousLeft === kanban.scrollLeft && previousY === window.scrollY) return
    previewCardDrop({ x, y })
    cardScrollFrame = requestAnimationFrame(scrollWhileDraggingCard)
  }

  function resetCardDrag() {
    cancelAnimationFrame(cardScrollFrame)
    cardScrollFrame = 0
    setCardDrag(undefined)
  }

  function finishCardDrop(pointer: { x: number; y: number }) {
    const position = cardPositionAt(pointer)
    const moving = cardDrag()
    const current = board()
    if (!position || !moving || moving.board !== current?.id || busy() ||
      (position.column === moving.origin.column && position.before === moving.origin.before)) {
      cancelCardDrag()
      return
    }
    animateCards(() => batch(() => {
      resetCardDrag()
      moveCard(current, moving.origin.column, moving.card, position)
    }), moving.origin, moving.destination, position)
  }

  function cancelCardDrag() {
    const moving = cardDrag()
    if (moving) animateCards(resetCardDrag, moving.origin, moving.destination)
  }

  function moveColumn(current: Board, column: string, before?: string) {
    if (busy()) return
    const columns = reorderColumns(current.columns, column, before)
    if (columns && columns !== current.columns) {
      return apply(
        { type: 'column.move', board: current.id, column, before },
        { type: 'column', board: current.id, id: column, columns },
      )
    }
  }

  function columnElements() {
    return Array.from(kanban?.querySelectorAll<HTMLElement>(':scope > .column') ?? [])
  }

  function animateColumnOrder<T>(update: () => T, skip?: HTMLElement) {
    return animateOrder(columnElements().filter((element) => element !== skip), 'X', update)
  }

  function animateOrder<T>(elements: HTMLElement[], axis: 'X' | 'Y', update: () => T) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const coordinate = axis === 'X' ? 'left' : 'top'
    const starts = reducedMotion ? [] : elements.map((element) => element.getBoundingClientRect()[coordinate])
    for (const element of elements) orderAnimations.get(element)?.cancel()
    const result = update()
    if (reducedMotion) return result

    const offsets = elements.map((element, index) => starts[index] - element.getBoundingClientRect()[coordinate])
    elements.forEach((element, index) => {
      const offset = offsets[index]
      if (Math.abs(offset) < 1 || !element.isConnected) return
      orderAnimations.set(element, animate(element, { transform: [`translate${axis}(${offset}px)`, 'none'] }, {
        duration: 0.2, ease: [0.2, 0.75, 0.25, 1],
      }))
    })
    return result
  }

  function bindColumnDrag(element: HTMLElement, current: () => Board, id: string, index: () => number) {
    onMount(() => {
      let fromControl = false
      let grabOffset = 0
      const rememberTarget = (event: PointerEvent) => {
        fromControl = Boolean((event.target as Element).closest('button, a, input, select, textarea'))
        grabOffset = event.clientX - element.getBoundingClientRect().left
      }
      element.addEventListener('pointerdown', rememberTarget)
      // Motion tracks the gesture while the column follows it across changing flex positions.
      const stop = motionDrag(element, {
        axis: 'x',
        momentum: false,
        x: motionValue(0),
        onStart: () => {
          const active = current()
          if (fromControl || cardDrag() || columnDrag() || busy() || active.columns.length < 2) return
          orderAnimations.get(element)?.cancel()
          const source = index()
          const centers = columnElements().map((node) => node.offsetLeft + node.offsetWidth / 2)
          setColumnDrag({ board: active.id, id, element, grabOffset, source, destination: source, centers })
        },
        onMove: (event) => {
          const pointer = dragPointer(event)
          if (!pointer || columnDrag()?.element !== element) return
          columnPointerX = pointer.x
          previewColumnDrop()
          if (!columnScrollFrame) scrollWhileDraggingColumn()
        },
        onEnd: (event) => {
          if (columnDrag()?.element !== element) return
          const pointer = dragPointer(event)
          const viewport = kanban?.getBoundingClientRect()
          if (event.type.endsWith('cancel') || !pointer || !viewport || pointer.x < viewport.left ||
            pointer.x > viewport.right || pointer.y < viewport.top || pointer.y > viewport.bottom) {
            cancelColumnDrag()
            return
          }
          columnPointerX = pointer.x
          previewColumnDrop()
          finishColumnDrop(current())
        },
      })
      onCleanup(() => {
        stop()
        element.removeEventListener('pointerdown', rememberTarget)
        if (columnDrag()?.element === element) resetColumnDrag()
      })
    })
  }

  function previewColumnDrop() {
    const moving = columnDrag()
    if (!moving || !kanban) return

    const x = columnPointerX - kanban.getBoundingClientRect().left + kanban.scrollLeft
    let destination = moving.source
    while (destination > 0 && x < moving.centers[destination - 1]) destination--
    while (destination < moving.centers.length - 1 && x > moving.centers[destination + 1]) destination++
    if (destination !== moving.destination) {
      animateColumnOrder(() => setColumnDrag({ ...moving, destination }), moving.element)
    }
    moving.element.style.translate = `${x - moving.grabOffset - moving.element.offsetLeft}px`
  }

  function scrollWhileDraggingColumn() {
    columnScrollFrame = 0
    if (!columnDrag() || !kanban || kanban.scrollWidth <= kanban.clientWidth) return
    const { left, right } = kanban.getBoundingClientRect()
    const previous = kanban.scrollLeft
    kanban.scrollLeft += scrollAtEdge(columnPointerX, left, right)
    if (kanban.scrollLeft === previous) return
    previewColumnDrop()
    columnScrollFrame = requestAnimationFrame(scrollWhileDraggingColumn)
  }

  function resetColumnDrag() {
    columnDrag()?.element.style.removeProperty('translate')
    cancelAnimationFrame(columnScrollFrame)
    columnScrollFrame = 0
    setColumnDrag(undefined)
  }

  function finishColumnDrop(current: Board) {
    const moving = columnDrag()
    if (!moving || moving.board !== current.id) return
    const { id, source, destination } = moving
    if (source === destination || busy()) {
      cancelColumnDrag()
      return
    }
    const before = current.columns[destination + Number(destination > source)]?.id
    animateColumnOrder(() => batch(() => {
      resetColumnDrag()
      void moveColumn(current, id, before)
    }))
  }

  function cancelColumnDrag() {
    if (columnDrag()) animateColumnOrder(resetColumnDrag)
  }

  async function moveColumnWithKey(event: KeyboardEvent & { currentTarget: HTMLElement }, current: Board, column: string, index: number) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    if (busy() || columnDrag() || cardDrag()) return
    const offset = event.key === 'ArrowLeft' ? -1 : 1
    if (!current.columns[index + offset]) return

    const kanban = event.currentTarget.closest('.kanban')
    const restoreFocus = () => {
      if (document.activeElement === document.body) kanban?.querySelector<HTMLElement>(`[data-column-header="${column}"]`)?.focus()
    }
    const before = current.columns[index + (offset < 0 ? -1 : 2)]?.id
    const saving = animateColumnOrder(() => moveColumn(current, column, before))
    restoreFocus()
    if (await saving) restoreFocus()
  }

  return (
    <>
    <Show when={!data().locked} fallback={<Access error={data().error} onUnlock={setData} />}>
      <div class="min-h-dvh">
        <Link class="skip-link" href="#conteudo">Ir para o conteúdo</Link>
        <span class="sr-only" role="status">{moveStatus()}</span>
        <header class="workspace-header">
          <Brand />
          <DropdownMenu placement="bottom-start" gutter={7} modal={false}>
            <DropdownMenu.Trigger class="button board-picker" aria-label="Quadros">
              <Layers3 size={17} /> <span>Quadros</span> <ChevronDown size={14} />
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content class="floating-menu board-menu" aria-label="Quadros">
                <For each={state()?.boards}>{(item) => (
                  <DropdownMenu.Item class={`board-choice tone-${item.color}`} aria-current={board()?.id === item.id ? 'page' : undefined} onSelect={() => chooseBoard(item.id)}>
                    <span class={`status-dot tone-${item.color}`} aria-hidden="true" />
                    <span>{item.name}</span>
                    <Show when={board()?.id === item.id}><Check size={15} /></Show>
                  </DropdownMenu.Item>
                )}</For>
                <Show when={state()?.boards.length}><DropdownMenu.Separator class="menu-separator" /></Show>
                <DropdownMenu.Item onSelect={() => open({ type: 'board' })}><Plus size={16} /> Novo quadro</DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu>
          <div class="workspace-actions">
            <Show when={board()}>
              <Button class="header-history" aria-pressed={view() === 'history'} aria-label="Histórico do repositório"
                onClick={() => select(board()?.id, view() === 'history' ? 'board' : 'history')}>
                <History size={17} /><span>Histórico</span>
              </Button>
            </Show>
            <Button class="connection-action" aria-label={`${state()?.source.type === 'github' ? 'GitHub' : 'Git local'} · Repositório e acesso`} onClick={() => open({ type: 'settings' })}>
              <GitBranch size={17} />
              <span>{state()?.source.type === 'github' ? 'GitHub' : state() ? 'Git local' : 'Repositório'}</span>
              <ChevronDown size={14} />
            </Button>
            <ActionHint label="Atualizar do Git">
              <Tooltip.Trigger as={Button} class="icon-button refresh" disabled={busy()} onClick={() => void refresh()} aria-label="Atualizar do Git"><RefreshCw size={17} classList={{ spinning: busy() && !pendingMove() }} /></Tooltip.Trigger>
            </ActionHint>
            <ThemeSwitcher />
          </div>
        </header>
        <main id="conteudo" class="workspace" tabindex="-1">
          <Show when={!modal() && (alert() || data().error)}>
            <Alert class="flash-error mx-[var(--gutter)] mt-[15px] mb-0">{alert() || data().error}</Alert>
          </Show>
          <Show when={board()} fallback={
            <section class="empty">
              <span class="bg-recess p-[11px] grid"><Kanban size={24} /></span><h1>{state() ? 'Seus quadros começam aqui' : 'Repositório indisponível'}</h1>
              <p>{state() ? 'Crie um quadro para organizar as tarefas da equipe.' : 'Confira a conexão com o repositório e atualize a página.'}</p>
              <Show when={state()} fallback={<Button class="button" onClick={() => void refresh()}>Tentar de novo</Button>}>
                <Button class="button primary" onClick={() => open({ type: 'board' })}><Plus size={17} /> Novo quadro</Button>
              </Show>
            </section>
          }>{(current) => (
            <>
              <Show when={view() !== 'history'}>
                <section class="board-top">
                  <div class="title-row">
                    <div class="board-title">
                      <div class="board-title-line">
                        <h1>{current().name}</h1>
                        <DropdownMenu placement="bottom-start" gutter={7} modal={false}>
                          <DropdownMenu.Trigger class="icon-button" disabled={busy()} aria-label="Ações do quadro" title="Ações do quadro"><Ellipsis size={20} /></DropdownMenu.Trigger>
                          <DropdownMenu.Portal>
                            <DropdownMenu.Content class="floating-menu">
                              <DropdownMenu.Item onSelect={() => open({ type: 'board', board: current() })}><Pencil size={15} /> Editar quadro</DropdownMenu.Item>
                              <DropdownMenu.Separator class="menu-separator" />
                              <DropdownMenu.Item class="danger-text" onSelect={() => confirm('Excluir o quadro e todas as suas tarefas? O histórico continua no Git.', { type: 'board.delete', board: current().id })}><Trash2 size={15} /> Excluir quadro</DropdownMenu.Item>
                            </DropdownMenu.Content>
                          </DropdownMenu.Portal>
                        </DropdownMenu>
                      </div>
                      <Show when={current().description}><p>{current().description}</p></Show>
                    </div>
                    <div class="board-actions">
                      <Show when={members().length > 0}>
                        <ToggleGroup class="team-filters" aria-label="Filtrar por responsável" value={assignee() || null}
                          onChange={(name) => setAssignee(typeof name === 'string' ? name : '')}>
                          <For each={members().slice(0,5)}>{(name) => (
                            <ActionHint label={name}>
                              <Tooltip.Trigger as={ToggleGroup.Item} value={name} aria-label={`Filtrar por ${name}`}><Avatar name={name} /></Tooltip.Trigger>
                            </ActionHint>
                          )}</For>
                        </ToggleGroup>
                      </Show>
                      <Show when={view() === 'board'}>
                        <DropdownMenu placement="bottom-start" gutter={7} modal={false}>
                          <DropdownMenu.Trigger class="button jump-column" aria-label="Colunas · Ir para coluna">
                            <Columns3 size={16} /> Colunas <ChevronDown size={14} />
                          </DropdownMenu.Trigger>
                          <DropdownMenu.Portal>
                            <DropdownMenu.Content class="floating-menu positions-menu">
                              <For each={displayedColumns(current())}>{(column) => (
                                <DropdownMenu.Item class={`tone-${column.color}`} onSelect={() => {
                                  const target = kanban?.querySelector<HTMLElement>(`[data-column-header="${column.id}"]`)
                                  requestAnimationFrame(() => {
                                    target?.scrollIntoView({ block: 'nearest', inline: 'start' })
                                    target?.focus({ preventScroll: true })
                                  })
                                }}>
                                  <span class="status-dot" aria-hidden="true" />{column.name}
                                </DropdownMenu.Item>
                              )}</For>
                            </DropdownMenu.Content>
                          </DropdownMenu.Portal>
                        </DropdownMenu>
                        <Button class="button primary new-column" disabled={busy()} onClick={() => open({ type: 'column', board: current() })}><Plus size={17} /> Nova coluna</Button>
                      </Show>
                    </div>
                  </div>
                  <div class="board-toolbar">
                    <ToggleGroup class="tabs" aria-label="Visualização do quadro" value={view()} onChange={(mode) => {
                      if (mode === 'board' || mode === 'list' || mode === 'deadlines') select(current().id, mode)
                    }}>
                      <ToggleGroup.Item value="board"><Kanban size={17} /> Kanban</ToggleGroup.Item>
                      <ToggleGroup.Item value="list"><List size={18} /> Lista</ToggleGroup.Item>
                      <ToggleGroup.Item value="deadlines"><CalendarDays size={16} /> Prazos</ToggleGroup.Item>
                    </ToggleGroup>
                    <div class="task-tools">
                      <span class="task-total" role="status">
                        {visibleTasks().length === tasks().length ? tasks().length : `${visibleTasks().length} de ${tasks().length}`} {tasks().length === 1 ? 'tarefa' : 'tarefas'}
                      </span>
                      <TextField class="search-box" value={query()} onChange={setQuery}>
                        <Search size={17} aria-hidden="true" />
                        <TextField.Input ref={searchInput} placeholder="Buscar tarefas" aria-label="Buscar tarefas" aria-keyshortcuts="Control+K Meta+K" />
                        <Show when={query()} fallback={<kbd>Ctrl K</kbd>}>
                          <Button class="icon-button" aria-label="Limpar busca" onClick={() => { setQuery(''); searchInput?.focus() }}><X size={15} /></Button>
                        </Show>
                      </TextField>
                      <Popover placement="bottom-end" gutter={7} open={filters()} onOpenChange={setFilters}>
                        <Popover.Trigger class="button" classList={{ 'filter-active': Boolean(filterCount()) }}><SlidersHorizontal size={16} /> Filtros<Show when={filterCount()}> ({filterCount()})</Show></Popover.Trigger>
                        <Popover.Portal>
                          <Popover.Content class="filter-menu" aria-label="Filtros de tarefas">
                            <SelectField label="Responsável" options={[{ value: '', label: 'Todos' }, ...members().map((name) => ({ value: name, label: name }))]} value={assignee()} onChange={setAssignee} />
                            <SelectField label="Prioridade" options={[{ value: '', label: 'Todas' }, ...priorityOptions]} value={priority()} onChange={setPriority} />
                            <SelectField label="Etiqueta" options={[{ value: '', label: 'Todas' }, ...tags().map((name) => ({ value: name, label: name }))]} value={tag()} onChange={setTag} />
                            <div class="form-actions">
                              <Button class="text-button mr-auto" onClick={clearFilters}>Limpar filtros</Button>
                              <Popover.CloseButton class="button primary" aria-label="Concluir">Concluir</Popover.CloseButton>
                            </div>
                          </Popover.Content>
                        </Popover.Portal>
                      </Popover>
                    </div>
                  </div>
                  <Show when={filterCount()}>
                    <div class="active-filters">
                      <Show when={assignee()}><Button class="filter-chip" onClick={() => setAssignee('')} aria-label={`Remover filtro de responsável ${assignee()}`}><UserRound size={14} />{assignee()}<X size={14} /></Button></Show>
                      <Show when={priority()}><Button class="filter-chip" onClick={() => setPriority('')} aria-label={`Remover filtro de prioridade ${priorityNames[priority() as Draft['priority']]}`}><PriorityBadge priority={priority() as Draft['priority']} /><X size={14} /></Button></Show>
                      <Show when={tag()}><Button class="filter-chip" onClick={() => setTag('')} aria-label={`Remover filtro de etiqueta ${tag()}`}><Tag size={14} />{tag()}<X size={14} /></Button></Show>
                    </div>
                  </Show>
                </section>
                <Show when={!visibleTasks().length && (keyword() || filterCount())}>
                  <div class="filtered-empty" role="status">Nenhuma tarefa encontrada.
                    <Button class="text-button" onClick={() => { clearFilters(); setQuery('') }}>Limpar busca e filtros</Button>
                  </div>
                </Show>
              </Show>

              <Show when={view() === 'board'}>
                <div ref={kanban} class="kanban" role="region" aria-label="Quadro Kanban" tabIndex={0}>
                  <For each={[...kanbanColumns().keys()]}>{(id, index) => {
                    const column = () => kanbanColumns().get(id)!
                    const position = () => previewPositions()?.get(id) ?? index()
                    const cards = createMemo(() => displayedCards(current().id, column()).filter(matches))
                    const gap = () => {
                      const moving = cardDrag()
                      if (moving?.destination?.column === id) return moving
                    }
                    const gapIndex = () => {
                      const before = gap()?.destination?.before
                      return before ? cards().findIndex((card) => card.id === before) : cards().length
                    }
                    return (
                      <section ref={(element) => bindColumnDrag(element, current, id, index)}
                        class={`column tone-${column().color}`} classList={{ dragging: columnDrag()?.id === id }}
                        aria-label={column().name}
                        data-column-id={id}
                        style={{ order: previewPositions() ? position() : undefined }}
                        data-reorderable={!busy() && current().columns.length > 1 ? '' : undefined}>
                        <div class="column-heading">
                          <div class="column-head" role="group" data-column-header={id}
                            aria-label={`Reordenar coluna ${column().name}`} aria-keyshortcuts="ArrowLeft ArrowRight"
                            aria-busy={isMoving('column', current().id, id)}
                            tabIndex={current().columns.length > 1 ? 0 : -1}
                            onKeyDown={(event) => void moveColumnWithKey(event, current(), id, index())}>
                            <ColumnIcon name={column().name} /><h2>{column().name}</h2><Badge class="column-count">{cards().length}</Badge>
                          </div>
                          <div class="column-menu">
                            <DropdownMenu placement="bottom-end" gutter={7} modal={false}>
                              <ActionHint label={`Opções da coluna ${column().name}`}>
                                <Tooltip.Trigger as={DropdownMenu.Trigger} class="icon-button h-8 w-7.5" aria-label={`Opções da coluna ${column().name}`}><Ellipsis size={17} /></Tooltip.Trigger>
                              </ActionHint>
                              <DropdownMenu.Portal>
                                <DropdownMenu.Content class="floating-menu">
                                  <DropdownMenu.Item onSelect={() => open({ type: 'column', board: current(), column: column() })}>Editar coluna</DropdownMenu.Item>
                                  <Show when={current().columns.length > 1}>
                                    <DropdownMenu.Sub>
                                      <DropdownMenu.SubTrigger><ArrowRightLeft size={15} /> Mover para <ChevronRight class="ml-auto" size={14} /></DropdownMenu.SubTrigger>
                                      <DropdownMenu.Portal>
                                        <DropdownMenu.SubContent class="floating-menu positions-menu">
                                          <For each={current().columns}>{(_, target) => (
                                            <DropdownMenu.Item disabled={target() === index() || busy()} onSelect={() => {
                                              const before = current().columns[target() + Number(target() > index())]?.id
                                              animateColumnOrder(() => moveColumn(current(), id, before))
                                            }}>Posição {target() + 1}{target() === index() && <Check size={14} />}</DropdownMenu.Item>
                                          )}</For>
                                        </DropdownMenu.SubContent>
                                      </DropdownMenu.Portal>
                                    </DropdownMenu.Sub>
                                  </Show>
                                  <DropdownMenu.Item class="danger-text" disabled={Boolean(column().cards.length) || current().columns.length === 1} onSelect={() => confirm('Excluir esta coluna vazia?', { type: 'column.delete', board: current().id, column: id })}>Excluir coluna</DropdownMenu.Item>
                                </DropdownMenu.Content>
                              </DropdownMenu.Portal>
                            </DropdownMenu>
                          </div>
                        </div>
                        <div class="card-list">
                          <For each={cards()}>{(card, cardIndex) => (
                            <div class="card-slot" data-card-id={card.id} style={{ order: cardIndex() * 2 + 1 }}
                              classList={{ 'card-drag-origin': cardDrag()?.origin.column === id && cardDrag()?.card.id === card.id }}
                              ref={(element) => bindCardDrag(element, id, card)}>
                              <Button class="task-card" aria-busy={isMoving('card', current().id, card.id)} data-reorderable={!busy() ? '' : undefined}
                                onClick={() => { if (!cardDrag()) open({ type: 'card', board: current(), column: column(), card }) }}>
                                <CardContents card={card} />
                              </Button>
                            </div>
                          )}</For>
                          <Show when={gap()}>{(moving) => (
                            <div class="card-drop-gap" aria-hidden="true" style={{ height: `${moving().height}px`, order: gapIndex() * 2 }} />
                          )}</Show>
                        </div>
                        <Button class="add-card" aria-label={`Adicionar tarefa em ${column().name}`} onClick={() => open({ type: 'card', board: current(), column: column() })}><Plus size={15} /> Adicionar tarefa</Button>
                      </section>
                    )
                  }}</For>
                </div>
                <Show when={cardDrag()}>{(moving) => (
                  <Portal>
                    <div class="task-card card-drag-preview" aria-hidden="true" style={{
                      width: `${moving().width}px`,
                      transform: `translate(${cardPointer().x - moving().grabX}px, ${cardPointer().y - moving().grabY}px)`,
                    }}>
                      <CardContents card={moving().card} />
                    </div>
                  </Portal>
                )}</Show>
              </Show>
              <Show when={view() === 'list' || view() === 'deadlines'}>
                <Show when={visibleTasks().length} fallback={
                  <Show when={!keyword() && !filterCount()}>
                    <div class="empty">
                      <Columns3 size={24} />
                      <p>Este quadro ainda não tem tarefas.</p>
                      <Button class="button" onClick={() => select(current().id, 'board')}>Ir para o Kanban</Button>
                    </div>
                  </Show>
                }>
                  <TaskList rows={visibleTasks()} byDeadline={view() === 'deadlines'}
                    open={({ card, column }) => open({ type: 'card', board: current(), column, card })} />
                </Show>
              </Show>
              <Show when={view() === 'history'}>
                <section class="history-view">
                  <Button class="text-button" onClick={() => select(current().id, 'board')}><ArrowLeft size={16} /> Voltar ao quadro</Button>
                  <div class="history-heading">
                    <h1>Histórico do repositório</h1>
                    <span><GitBranch size={15} />{state()?.source.name} / {state()?.source.branch}</span>
                  </div>
                  <For each={state()?.commits} fallback={<p class="empty text-muted">Ainda não há alterações registradas.</p>}>{(commit) => (
                    <div class="commit">
                      <GitCommitHorizontal size={20} />
                      <div><strong>{commit.subject}</strong>
                        <time datetime={commit.date}>{new Date(commit.date).toLocaleString('pt-BR', { dateStyle: 'medium', timeStyle: 'short' })}</time>
                      </div>
                      <code>{commit.hash.slice(0, 7)}</code>
                    </div>
                  )}</For>
                </section>
              </Show>
            </>
          )}</Show>
        </main>
      </div>

      <Show when={modal()} keyed>{(editor) => (
        editor.type === 'card' ? (
          <CardEditor editor={editor} columns={state()?.boards.find(({ id }) => id === editor.board.id)?.columns ?? editor.board.columns}
            busy={busy()} close={() => setModal(undefined)} save={apply} remove={confirm} error={alert()} />
        ) : (
          <Dialog destructive={editor.type === 'confirm'} title={modalTitle(editor)} close={() => setModal(undefined)} busy={busy()}>
            <Show when={alert()}><Alert as="p" class="flash-error">{alert()}</Alert></Show>
            {editor.type === 'board' && <BoardForm editor={editor} busy={busy()} close={() => setModal(undefined)} save={apply} />}
            {editor.type === 'column' && <ColumnForm editor={editor} busy={busy()} close={() => setModal(undefined)} save={apply} />}
            {editor.type === 'confirm' && <><AlertDialogDescription class="dialog-description">{editor.message}</AlertDialogDescription><div class="form-actions"><DialogCloseButton class="button" aria-label="Cancelar" disabled={busy()} autofocus>Cancelar</DialogCloseButton><Button class="button destructive" disabled={busy()} onClick={() => void apply(editor.command)}>Excluir</Button></div></>}
            {editor.type === 'settings' && (
              <div class="settings-body">
                <div class="connection"><div class="connection-icon" classList={{ 'connection-live': state()?.source.type === 'github' }}><GitFork size={22} /></div><div><strong>{state()?.source.name ?? 'Repositório'}</strong><span><GitBranch size={14} /> {state()?.source.branch ?? '—'}</span></div></div>
                <p>Cada tarefa é um arquivo Markdown. Ao mover a tarefa, o Notegit atualiza a pasta e registra a mudança no Git.</p>
                <Show when={state()?.source.url} fallback={<div class="settings-note"><CircleHelp size={18} /><span>O modo local usa um repositório Git nesta máquina. Para conectar o GitHub, configure o repositório e a branch no servidor.</span></div>}>{(url) => <Link class="button" href={url()} target="_blank" rel="noreferrer"><GitFork size={16} /> Abrir repositório</Link>}</Show>
                <div class="form-actions"><Button class="button" onClick={() => setModal(undefined)}>Fechar</Button><Button class="button" disabled={busy()} onClick={async () => { const result = await signOut(); if (result.locked) { setModal(undefined); setData(result) } else notify('Acesso local sem chave') }}>Sair</Button><Button class="button primary" disabled={busy()} onClick={() => void refresh()}><RefreshCw size={15} /> Atualizar</Button></div>
              </div>
            )}
          </Dialog>
        )
      )}</Show>
      <Toast.Region aria-label="Notificações" duration={3600} limit={1}><Toast.List as="div" class="toast-list" /></Toast.Region>
    </Show>
    <Show when={moveError()}>{(message) => (
      <Dialog destructive title="Movimento não salvo" close={() => setMoveError('')} busy={false}>
        <AlertDialogDescription class="dialog-description">{message()}</AlertDialogDescription>
        <div class="form-actions">
          <DialogCloseButton class="button primary" aria-label="Entendi" autofocus>Entendi</DialogCloseButton>
        </div>
      </Dialog>
    )}</Show>
    </>
  )
}

const columnIcons = new Map([
  ['backlog', Inbox], ['a fazer', CircleDashed], ['em andamento', CirclePlay], ['em revisao', Eye], ['concluido', CircleCheck],
])

function ColumnIcon(props: { name: string }) {
  return (
    <Show when={columnIcons.get(searchText(props.name)) ?? Circle} keyed>
      {(Icon) => <Icon size={17} aria-hidden="true" />}
    </Show>
  )
}

function TaskList(props: { rows: TaskRow[]; byDeadline: boolean; open: (row: TaskRow) => void }) {
  const groups = createMemo(() => props.byDeadline ? groupByDeadline(props.rows) : [['', props.rows] as const])
  return (
    <div class="secondary-view">
      <table class="task-table" aria-label={props.byDeadline ? 'Tarefas por prazo' : 'Lista de tarefas'}>
        <thead><tr>
          <th scope="col">Tarefa</th><th scope="col">Coluna</th><th scope="col">Responsável</th>
          <th scope="col">Prioridade</th><Show when={!props.byDeadline}><th scope="col">Prazo</th></Show>
        </tr></thead>
        <For each={groups()}>{([date, rows]) => (
          <tbody>
            <Show when={props.byDeadline}>
              <tr class="deadline-row"><th scope="rowgroup" colspan={4}>
                <div><CalendarDays size={16} />{deadlineLabel(date)}<span>{rows.length}</span></div>
              </th></tr>
            </Show>
            <For each={rows}>{(row) => (
              <tr data-card-id={row.card.id}>
                <td>
                  <Button class="table-title" onClick={() => props.open(row)}>{row.card.title}</Button>
                  <Show when={row.card.tag}><Badge class={`tag tone-${tagColor(row.card.tag)}`}>{row.card.tag}</Badge></Show>
                </td>
                <td><Badge class={`column-label tone-${row.column.color}`}><ColumnIcon name={row.column.name} />{row.column.name}</Badge></td>
                <td><span class="table-assignee">
                  <Show when={row.card.assignee}><Avatar name={row.card.assignee} /></Show>
                  {row.card.assignee || 'Sem responsável'}
                </span></td>
                <td><PriorityBadge priority={row.card.priority} /></td>
                <Show when={!props.byDeadline}>
                  <td><Show when={row.card.due} fallback="Sem prazo"><time datetime={row.card.due}>{shortDate(row.card.due)}</time></Show></td>
                </Show>
              </tr>
            )}</For>
          </tbody>
        )}</For>
      </table>
    </div>
  )
}

function CardContents(props: { card: Card }) {
  return (
    <>
      <Show when={props.card.tag || props.card.priority !== 'none'}>
        <span class="task-labels">
          <Show when={props.card.tag}><Badge class={`tag tone-${tagColor(props.card.tag)}`}>{props.card.tag}</Badge></Show>
          <Show when={props.card.priority !== 'none'}><PriorityBadge priority={props.card.priority} /></Show>
        </span>
      </Show>
      <span class="task-title">{props.card.title}</span>
      <Show when={props.card.due || props.card.assignee}>
        <span class="task-meta">
          <Show when={props.card.assignee}>
            <Avatar name={props.card.assignee} />
            <span class="assignee-name" title={props.card.assignee}>{props.card.assignee}</span>
          </Show>
          <Show when={props.card.due}>
            <time class="due" datetime={props.card.due} title={deadlineLabel(props.card.due)}>
              <CalendarDays size={14} aria-hidden="true" />{shortDate(props.card.due)}
            </time>
          </Show>
        </span>
      </Show>
    </>
  )
}

function Brand() {
  return (
    <div class="brand">
      <img src="/cloudco-logo.png" width="1334" height="254" alt="CloudCo" />
      <span>Notegit</span>
    </div>
  )
}

function ActionHint(props: { label: string; insideDialog?: boolean; children: JSX.Element }) {
  const dialog = props.insideDialog ? useDialogContext() : undefined
  return (
    <Tooltip gutter={6}>
      {props.children}
      <Tooltip.Portal mount={dialog?.contentRef()}>
        <Tooltip.Content class="action-hint">{props.label}</Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip>
  )
}

function ThemeSwitcher() {
  const { theme, choose } = useTheme()
  // Keep the icon and label identical to the server markup until Solid hydrates.
  const [mounted, setMounted] = createSignal(false)
  onMount(() => setMounted(true))
  const dark = () => mounted() && theme() === 'dark'
  const label = () => dark() ? 'Usar tema claro' : 'Usar tema escuro'
  return (
    <ActionHint label={label()}>
      <Tooltip.Trigger as={Button} class="icon-button theme-switch" aria-label={label()} onClick={() => choose(dark() ? 'light' : 'dark')}>
        <Show when={dark()} fallback={<Moon size={18} />}><Sun size={19} /></Show>
      </Tooltip.Trigger>
    </ActionHint>
  )
}

function PriorityBadge(props: { priority: Draft['priority'] }) {
  return <Badge class={`priority priority-${props.priority}`}><Flag size={13} aria-hidden="true" />{priorityNames[props.priority]}</Badge>
}

function Avatar(props: { name: string }) {
  return (
    <Image as="span" class={`avatar tone-${identityColor(props.name)}`} aria-hidden="true">
      <Image.Fallback>{initials(props.name)}</Image.Fallback>
    </Image>
  )
}

function modalTitle(modal: Exclude<Modal, { type: 'card' }>) {
  switch (modal.type) {
    case 'board': return modal.board ? 'Editar quadro' : 'Novo quadro'
    case 'column': return modal.column ? 'Editar coluna' : 'Nova coluna'
    case 'confirm': return 'Confirmar exclusão'
    case 'settings': return 'Repositório e acesso'
  }
}

function Dialog(props: {
  title: string
  close: () => void
  busy: boolean
  titleField?: JSX.Element
  editingTitle?: boolean
  destructive?: boolean
  headerActions?: JSX.Element
  children: JSX.Element
}) {
  let content: HTMLDivElement | undefined
  const opener = typeof document === 'undefined' ? undefined : document.activeElement
  const taskId = opener?.closest<HTMLElement>('[data-card-id]')?.dataset.cardId
  const titleField = props.titleField
  const DialogContent = props.destructive ? AlertDialogContent : StandardDialogContent
  return (
    <DialogRoot open onOpenChange={(open) => { if (!open && !props.busy) props.close() }}>
      <DialogPortal>
        <DialogOverlay class="dialog-overlay" />
        <DialogContent
          ref={content}
          class="dialog"
          classList={{ 'task-editor': Boolean(titleField) }}
          onEscapeKeyDown={(event) => { if (props.busy) event.preventDefault() }}
          onPointerDownOutside={(event) => { if (props.busy || props.destructive) event.preventDefault() }}
          onOpenAutoFocus={(event) => {
            const target = content?.querySelector<HTMLElement>('[autofocus]')
            if (target) { event.preventDefault(); target.focus() }
          }}
          onCloseAutoFocus={(event) => {
            const task = taskId && document.querySelector<HTMLElement>(`[data-card-id="${taskId}"] button`)
            const target = opener?.isConnected ? opener : task
            if (target instanceof HTMLElement) {
              event.preventDefault()
              target.focus()
            }
          }}
        >
          <section>
            <div class="dialog-header">
              <DialogTitle hidden={props.editingTitle}>{props.title}</DialogTitle>
              {titleField}
              {props.headerActions}
              <ActionHint label="Fechar janela" insideDialog>
                <Tooltip.Trigger as={DialogCloseButton} class="icon-button" aria-label="Fechar janela" disabled={props.busy}><X size={20} /></Tooltip.Trigger>
              </ActionHint>
            </div>
            {props.children}
          </section>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>
  )
}

function Access(props: { error?: string; onUnlock: (data: Awaited<ReturnType<typeof signIn>>) => void }) {
  const [error, setError] = createSignal(props.error)
  const [busy, setBusy] = createSignal(false)
  const [revealed, setRevealed] = createSignal(false)
  const submit: JSX.EventHandler<HTMLFormElement, SubmitEvent> = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      const result = await signIn({ data: String(new FormData(event.currentTarget).get('key')) })
      if (result.locked) setError(result.error)
      else props.onUnlock(result)
    } catch {
      setError('Não foi possível entrar. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }
  return <main class="access">
    <div class="access-art" aria-hidden="true">
      <img src="/hero-cloud-white.svg" width="424" height="258" alt="" />
    </div>
    <div class="access-panel">
      <ThemeSwitcher />
      <div class="access-card">
        <img class="access-logo" src="/cloudco-logo.png" width="1334" height="254" alt="CloudCo" />
        <h1>Entrar no Notegit</h1>
        <p>Use a chave de acesso da sua equipe.</p>
        <form onSubmit={submit}>
          <TextField class="form-field" name="key" required>
            <TextField.Label>Chave de acesso</TextField.Label>
            <div class="access-key">
              <KeyRound size={18} aria-hidden="true" />
              <TextField.Input type={revealed() ? 'text' : 'password'} autocomplete="current-password" maxlength="512" />
              <Button class="icon-button" type="button" aria-label={revealed() ? 'Ocultar chave' : 'Mostrar chave'} onClick={() => setRevealed(!revealed())}>
                <Show when={revealed()} fallback={<Eye size={18} />}><EyeOff size={18} /></Show>
              </Button>
            </div>
          </TextField>
          <Show when={error()}><Alert as="p" class="flash-error">{error()}</Alert></Show>
          <Button class="button primary" type="submit" disabled={busy()}>
            {busy() ? 'Entrando…' : 'Entrar'} <ArrowRight size={17} />
          </Button>
        </form>
      </div>
    </div>
  </main>
}

type FormProps = { busy: boolean; close: () => void; save: (command: Command) => Promise<Snapshot | undefined> }
const value = (form: FormData, name: string) => String(form.get(name) ?? '')

type SelectOption = { value: string; label: string; color?: Color; priority?: Draft['priority'] }

function SelectOptionLabel(props: { option: SelectOption }) {
  return (
    <Show when={props.option.priority && props.option.priority !== 'none' && props.option.priority}
      fallback={
        <Show when={props.option.color} fallback={props.option.label}>{(color) => (
          <span class={`select-column-value tone-${color()}`}>
            <span class="status-dot" aria-hidden="true" />{props.option.label}
          </span>
        )}</Show>
      }
    >
      {(priority) => <PriorityBadge priority={priority()} />}
    </Show>
  )
}

function SelectField(props: {
  label: string
  name?: string
  options: SelectOption[]
  value: string
  onChange: (value: string) => void
  insideDialog?: boolean
  labelledBy?: string
}) {
  const dialog = props.insideDialog ? useDialogContext() : undefined
  return (
    <Select<SelectOption>
      class="form-field"
      name={props.name}
      options={props.options}
      optionValue={(option) => props.name ? option.value : `filter:${option.value}`}
      optionTextValue="label"
      value={props.options.find((option) => option.value === props.value) ?? null}
      onChange={(option) => { if (option) props.onChange(option.value) }}
      disallowEmptySelection
      gutter={4}
      sameWidth
      itemComponent={(item) => (
        <Select.Item class="select-option" item={item.item}>
          <Select.ItemLabel><SelectOptionLabel option={item.item.rawValue} /></Select.ItemLabel>
          <Select.ItemIndicator><Check size={14} /></Select.ItemIndicator>
        </Select.Item>
      )}
    >
      <Show when={!props.labelledBy}><Select.Label>{props.label}</Select.Label></Show>
      <Show when={props.name}><Select.HiddenSelect /></Show>
      <Select.Trigger class="select-trigger" aria-labelledby={props.labelledBy}>
        <Select.Value<SelectOption>>{(state) => (
          <Show when={state.selectedOption()}>{(option) => <SelectOptionLabel option={option()} />}</Show>
        )}</Select.Value>
        <Select.Icon><ChevronDown size={15} /></Select.Icon>
      </Select.Trigger>
      <Select.Portal mount={dialog?.contentRef()}>
        <Select.Content class="select-menu">
          <Select.Listbox />
        </Select.Content>
      </Select.Portal>
    </Select>
  )
}

function ColorField(props: { value: Color }) {
  return (
    <RadioGroup class="color-field" name="color" defaultValue={props.value} orientation="horizontal">
      <RadioGroup.Label>Cor</RadioGroup.Label>
      <div class="color-options"><For each={colors}>{(color) => (
        <RadioGroup.Item value={color} class={`color-choice tone-${color}`} title={colorNames[color]}>
          <RadioGroup.ItemInput aria-label={colorNames[color]} />
          <RadioGroup.ItemControl class="color-control"><RadioGroup.ItemIndicator><Check size={15} /></RadioGroup.ItemIndicator></RadioGroup.ItemControl>
        </RadioGroup.Item>
      )}</For></div>
    </RadioGroup>
  )
}

function Submit(props: { close: () => void; busy: boolean; label?: string; children?: JSX.Element }) {
  return <div class="form-actions">{props.children}<Button class="button" type="button" disabled={props.busy} onClick={props.close}>Cancelar</Button><Button class="button primary" disabled={props.busy} type="submit">{props.busy ? 'Salvando…' : props.label || 'Salvar'}</Button></div>
}

function BoardForm(props: FormProps & { editor: Extract<Modal, { type: 'board' }> }) {
  const board = props.editor.board
  return <form onSubmit={(event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const fields = { name: value(form, 'name'), description: value(form, 'description'), color: value(form, 'color') as Color }
    void props.save(board ? { type: 'board.edit', board: board.id, ...fields } : { type: 'board.create', ...fields })
  }}>
    <TextField class="form-field" name="name" defaultValue={board?.name ?? ''} required>
      <TextField.Label>Nome</TextField.Label><TextField.Input placeholder="Ex.: Operações" maxlength="100" autofocus />
    </TextField>
    <TextField class="form-field" name="description" defaultValue={board?.description ?? ''}>
      <TextField.Label>Descrição</TextField.Label><TextField.TextArea placeholder="O que a equipe acompanha neste quadro?" maxlength="1000" rows="3" />
    </TextField>
    <ColorField value={board?.color ?? 'violet'} />
    <Submit {...props} label={board ? 'Salvar quadro' : 'Criar quadro'} />
  </form>
}

function ColumnForm(props: FormProps & { editor: Extract<Modal, { type: 'column' }> }) {
  const { board, column } = props.editor
  const defaultColor = colors.find((color) => !board.columns.some((item) => item.color === color))
  return <form onSubmit={(event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const fields = { board: board.id, name: value(form, 'name'), color: value(form, 'color') as Color }
    void props.save(column ? { type: 'column.edit', column: column.id, ...fields } : { type: 'column.create', ...fields })
  }}>
    <TextField class="form-field" name="name" defaultValue={column?.name ?? ''} required>
      <TextField.Label>Nome</TextField.Label><TextField.Input placeholder="Ex.: Em validação" maxlength="100" autofocus />
    </TextField>
    <ColorField value={column?.color ?? defaultColor ?? 'violet'} />
    <Submit {...props} label={column ? 'Salvar coluna' : 'Criar coluna'} />
  </form>
}

function TaskDetail(props: {
  label: string
  icon: JSX.Element
  preview: boolean
  empty?: boolean
  value: JSX.Element
  edit: (labelId: string) => JSX.Element
}) {
  const labelId = createUniqueId()
  return (
    <div>
      <dt id={labelId}>{props.icon}{props.label}</dt>
      <dd data-empty={props.preview && props.empty}>
        <Show when={props.preview} fallback={props.edit(labelId)}>
          <div class="task-detail-value">{props.value}</div>
        </Show>
      </dd>
    </div>
  )
}

function TaskReference(props: { id: string }) {
  const [feedback, setFeedback] = createSignal('')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText('#' + props.id)
      setFeedback('Identificador copiado')
    } catch {
      setFeedback('Selecione o identificador e copie manualmente.')
    }
  }
  return (
    <div class="task-reference">
      <span>Identificador da tarefa</span>
      <div>
        <code>#{props.id}</code>
        <Button type="button" class="icon-button" onClick={copy} aria-label="Copiar identificador" title="Copiar identificador">
          <Copy size={16} />
        </Button>
      </div>
      <span role="status">{feedback()}</span>
    </div>
  )
}

function TaskMover(props: {
  card: Card
  source: Column
  columns: Column[]
  busy: boolean
  move: (position: CardPosition) => void
}) {
  const [expanded, setExpanded] = createSignal(false)
  const [destination, setDestination] = createSignal(props.source.id)
  const original = () => props.source.cards.findIndex(({ id }) => id === props.card.id)
  const [index, setIndex] = createSignal(original())
  const remaining = createMemo(() => (
    props.columns.find(({ id }) => id === destination())?.cards.filter(({ id }) => id !== props.card.id) ?? []
  ))
  const positions = createMemo(() => [
    ...remaining().map((card, i) => ({ value: String(i), label: `${i+1} · Antes de ${card.title}` })),
    { value: String(remaining().length), label: remaining().length ? 'Final da coluna' : 'Primeira posição' },
  ])
  return (
    <div class="task-mover">
      <Button type="button" class="button" aria-expanded={expanded()} onClick={() => setExpanded(!expanded())}>
        <ArrowRightLeft size={16} /> Mover tarefa <ChevronDown size={15} class="ml-auto" />
      </Button>
      <Show when={expanded()}>
        <SelectField label="Coluna de destino" insideDialog value={destination()}
          options={props.columns.map(({ id, name, color }) => ({ value: id, label: name, color }))}
          onChange={(id) => {
            setDestination(id)
            setIndex(id === props.source.id ? original() : remaining().length)
          }} />
        <SelectField label="Posição" insideDialog value={String(index())} options={positions()} onChange={(value) => setIndex(Number(value))} />
        <Button type="button" class="button primary" disabled={props.busy || (destination() === props.source.id && index() === original())}
          onClick={() => props.move({ column: destination(), before: remaining()[index()]?.id })}>
          {props.busy ? 'Movendo…' : 'Confirmar movimento'}
        </Button>
      </Show>
    </div>
  )
}

function CardEditor(props: FormProps & {
  editor: Extract<Modal, { type: 'card' }>
  columns: Column[]
  remove: (message: string, command: Command) => void
  error: string
}) {
  const { board, card } = props.editor
  const [sourceColumn, setSourceColumn] = createSignal(props.editor.column)
  const [savedTitle, setSavedTitle] = createSignal(card?.title ?? '')
  let visualizeButton: HTMLButtonElement | undefined
  const formId = createUniqueId()
  const writingId = createUniqueId()
  const detailsId = createUniqueId()
  const [panel, setPanel] = createSignal<'description' | 'details'>('description')
  const [preview, setPreview] = createSignal(Boolean(card))
  const [title, setTitle] = createSignal(card?.title ?? '')
  const [description, setDescription] = createSignal(card?.description ?? '')
  const [details, setDetails] = createStore<Pick<Draft, 'priority' | 'assignee' | 'due' | 'tag'> & { column: string }>({
    column: sourceColumn().id,
    priority: card?.priority ?? 'none',
    assignee: card?.assignee ?? '',
    due: card?.due ?? '',
    tag: card?.tag ?? '',
  })
  const columnOptions = createMemo(() => props.columns.map(({ id, name, color }) => ({ value: id, label: name, color })))
  const selectedColumn = createMemo(() => props.columns.find((item) => item.id === details.column))
  const savedCard = createMemo(() => sourceColumn().cards.find(({ id }) => id === card?.id))
  const unchanged = () => {
    const saved = savedCard()
    return saved && sourceColumn().id === details.column && saved.title === title() && saved.description === description()
      && saved.due === details.due && saved.priority === details.priority && saved.tag === details.tag && saved.assignee === details.assignee
  }
  const submit: JSX.EventHandler<HTMLFormElement, SubmitEvent> = async (event) => {
    event.preventDefault()
    if (preview()) return
    const form = new FormData(event.currentTarget)
    const fields: Draft = {
      title: value(form, 'title'), description: value(form, 'description'), tag: value(form, 'tag'),
      assignee: value(form, 'assignee'), due: value(form, 'due'), priority: value(form, 'priority') as Draft['priority'],
    }
    const destination = value(form, 'column')
    if (!card) {
      await props.save({ type: 'card.create', board: board.id, column: destination, ...fields })
      return
    }
    const snapshot = await props.save({ type: 'card.edit', board: board.id, column: sourceColumn().id, card: card.id, destination, ...fields })
    const column = snapshot?.boards.find(({ id }) => id === board.id)?.columns.find(({ id }) => id === destination)
    const saved = column?.cards.find(({ id }) => id === card.id)
    if (!column || !saved) return

    setSourceColumn(column)
    setSavedTitle(saved.title)
    setTitle(saved.title)
    setDescription(saved.description)
    setDetails({ column: column.id, priority: saved.priority, assignee: saved.assignee, due: saved.due, tag: saved.tag })
    setPreview(true)
    visualizeButton?.focus()
  }
  return (
    <Dialog
      title={title().trim() || savedTitle() || 'Nova tarefa'}
      editingTitle={!preview()}
      close={props.close}
      busy={props.busy}
      titleField={
        <TextField class="task-editor-title" hidden={preview()} name="title" value={title()} onChange={setTitle} required>
          <TextField.Input aria-label="Título" form={formId} placeholder="Título da tarefa" maxlength="100" autofocus={!card} />
        </TextField>
      }
      headerActions={
        <ToggleGroup class="markdown-mode" aria-label="Modo da tarefa" value={preview() ? 'preview' : 'edit'} disabled={props.busy}
          onChange={(mode) => { if (mode) setPreview(mode === 'preview') }}>
          <ToggleGroup.Item value="preview" ref={visualizeButton}><Eye size={15} /> Visualizar</ToggleGroup.Item>
          <ToggleGroup.Item value="edit"><Pencil size={14} /> Editar</ToggleGroup.Item>
        </ToggleGroup>
      }
    >
      <form id={formId} class="task-editor-form" onSubmit={submit}>
        <Show when={props.error}><Alert as="p" class="flash-error">{props.error}</Alert></Show>
        <Show when={preview() && !unchanged()}>
          <div class="draft-notice" role="status">
            Prévia com alterações pendentes.
            <Button type="button" class="text-button" onClick={() => setPreview(false)}>Voltar à edição</Button>
          </div>
        </Show>
        <ToggleGroup class="task-editor-tabs" aria-label="Seções da tarefa" value={panel()} onChange={(value) => {
          if (value === 'description' || value === 'details') setPanel(value)
        }}>
          <ToggleGroup.Item value="description" aria-controls={writingId}>Descrição</ToggleGroup.Item>
          <ToggleGroup.Item value="details" aria-controls={detailsId}>Detalhes</ToggleGroup.Item>
        </ToggleGroup>
        <div class="task-editor-body" data-panel={panel()}>
          <TextField id={writingId} class="task-editor-writing" name="description" value={description()} onChange={setDescription}>
            <TextField.TextArea aria-label="Descrição" maxlength="30000" placeholder="Descreva a tarefa e seus próximos passos…" hidden={preview()} />
            <Show when={preview()}>
              <div class="markdown-preview" role="region" aria-label="Visualização da descrição" tabindex="0">
                <Show when={description().trim()} fallback={
                  <div class="empty-description">
                    <FileText size={30} aria-hidden="true" />
                    <p>Esta tarefa ainda não tem descrição.</p>
                    <Button class="text-button" type="button" disabled={props.busy} onClick={() => {
                      setPreview(false)
                      document.getElementById(formId)?.querySelector('textarea')?.focus()
                    }}><Pencil size={15} /> Adicionar descrição</Button>
                  </div>
                }>
                  <div innerHTML={micromark(description(), markdownOptions)} />
                </Show>
              </div>
            </Show>
          </TextField>
          <div id={detailsId} class="task-editor-details">
            <h3>Detalhes</h3>
            <dl class="task-editor-metadata">
              <TaskDetail label="Coluna" icon={<Kanban size={16} aria-hidden="true" />} preview={preview()}
                value={<Show when={selectedColumn()}>{(item) => (
                  <span class={`column-label tone-${item().color}`}><ColumnIcon name={item().name} />{item().name}</span>
                )}</Show>}
                edit={(labelId) => (
                  <SelectField insideDialog label="Coluna" labelledBy={labelId} name="column" options={columnOptions()}
                    value={details.column} onChange={(value) => setDetails('column', value)} />
                )}
              />
              <TaskDetail label="Prioridade" icon={<Flag size={16} aria-hidden="true" />} preview={preview()}
                empty={details.priority === 'none'} value={<PriorityBadge priority={details.priority} />}
                edit={(labelId) => (
                  <SelectField insideDialog label="Prioridade" labelledBy={labelId} name="priority" options={priorityOptions}
                    value={details.priority} onChange={(value) => setDetails('priority', value as Draft['priority'])} />
                )}
              />
              <TaskDetail label="Responsável" icon={<UserRound size={16} aria-hidden="true" />} preview={preview()}
                empty={!details.assignee.trim()} value={
                  <Show when={details.assignee.trim()} fallback="Sem responsável">{(name) => (
                    <span class="table-assignee"><Avatar name={name()} />{name()}</span>
                  )}</Show>
                } edit={(labelId) => (
                <TextField class="form-field" name="assignee" value={details.assignee} onChange={(value) => setDetails('assignee', value)}>
                  <TextField.Input aria-labelledby={labelId} maxlength="80" placeholder="Sem responsável" />
                </TextField>
              )} />
              <TaskDetail label="Prazo" icon={<CalendarDays size={16} aria-hidden="true" />} preview={preview()}
                empty={!details.due}
                value={details.due ? <time datetime={details.due}>{new Date(details.due).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</time> : 'Sem prazo'}
                edit={(labelId) => (
                <TextField class="form-field" name="due" defaultValue={details.due} onChange={(value) => setDetails('due', value)}>
                  <TextField.Input aria-labelledby={labelId} type="date" />
                </TextField>
              )} />
              <TaskDetail label="Etiqueta" icon={<Tag size={16} aria-hidden="true" />} preview={preview()}
                empty={!details.tag.trim()} value={
                  <Show when={details.tag.trim()} fallback="Sem etiqueta">{(name) => (
                    <Badge class={`tag tone-${tagColor(name())}`}>{name()}</Badge>
                  )}</Show>
                } edit={(labelId) => (
                <TextField class="form-field" name="tag" value={details.tag} onChange={(value) => setDetails('tag', value)}>
                  <TextField.Input aria-labelledby={labelId} maxlength="32" placeholder="Sem etiqueta" />
                </TextField>
              )} />
            </dl>
            <Show when={card}>{(item) => (
              <>
                <Show when={preview() && unchanged()}>
                  <TaskMover card={item()} columns={props.columns} source={sourceColumn()} busy={props.busy}
                    move={({ column, before }) => void props.save({
                      type: 'card.move', board: board.id, column: sourceColumn().id, card: item().id, destination: column, before,
                    })} />
                </Show>
                <TaskReference id={item().id} />
              </>
            )}</Show>
          </div>
          <Show when={!preview()}>
            <footer class="task-editor-footer">
              <Submit {...props} label={card ? 'Salvar tarefa' : 'Criar tarefa'}>
                <Show when={card}>{(item) => <div class="editor-actions">
                  <ActionHint label="Excluir tarefa" insideDialog>
                    <Tooltip.Trigger as={Button} class="icon-button danger-text" aria-label="Excluir tarefa" disabled={props.busy} onClick={() => props.remove('Excluir esta tarefa?', { type: 'card.delete', board: board.id, column: sourceColumn().id, card: item().id })}><Trash2 size={17} /></Tooltip.Trigger>
                  </ActionHint>
                </div>}</Show>
              </Submit>
            </footer>
          </Show>
        </div>
      </form>
    </Dialog>
  )
}
