import { BoardFlow, Closed, TaskFlow } from '../Workflow'
import { NumberingPreview } from '../NumberingPreview'
import { Drafts } from '../Drafts'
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
  Circle, CircleCheck, CircleDashed, CircleHelp, CirclePlay, Columns3, Copy, Download, Ellipsis,
  Eye, EyeOff, FileText, Flag, GitBranch, GitCommitHorizontal, GitFork, History, Inbox, Kanban, KeyRound,
  Layers3, List, Moon, Pencil, Plus, RefreshCw, Search, SlidersHorizontal, Sun, Tag, Trash2, UserRound, X,
} from 'lucide-solid'
import { batch, createEffect, createMemo, createSignal, createUniqueId, For, on, onCleanup, onMount, Show, type JSX } from 'solid-js'
import { createStore } from 'solid-js/store'
import { Portal } from 'solid-js/web'
import { micromark } from 'micromark'
import { gfm, gfmHtml } from 'micromark-extension-gfm'
import { drag as motionDrag, motionValue } from 'motion'
import { animate } from 'motion/mini'
import { BoardSettings, CopyBoard, TableEditor, TablePreview, columnTotal } from '../BoardSettings'
import { featuresOf, type BoardFeatures, colors, maxColumns, priorities, reorderColumns, type Board, type Card, type Color, type Column, type Command, type Draft, type Snapshot, type WorkspaceSelection } from '../model'
import { exportWorkspace, getSession, getWorkspace, readIndividual, saveIndividual, saveWorkspace, signIn, signOut } from '../server/functions'
import { GitHubPermissions } from '../GitHubPermissions'
import { Serra, enterSurface, quiet, setQuiet, useMotionPreference } from '../Tatu'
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
  | { type: 'flow' | 'closed'; board: Board }
  | { type: 'board'; board?: Board }
  | { type: 'features' | 'copy'; board: Board }
  | { type: 'table'; board: Board; column: Column; card?: Card }
  | { type: 'column'; board: Board; column?: Column }
  | { type: 'card'; board: Board; column: Column; card?: Card }
  | { type: 'settings' }
  | { type: 'confirm'; message: string; command: Command }

export const Route = createFileRoute('/')({
  validateSearch: (input: Record<string, unknown>): { board?: string; view?: View; login?: string } => ({
    login: input.login === 'erro' ? 'erro' : undefined,
    board: typeof input.board === 'string' ? input.board : undefined,
    view: input.view === 'list' || input.view === 'deadlines' || input.view === 'history' ? input.view : undefined,
  }),
  loader: async () => {
    const [session, workspace] = await Promise.all([getSession(), getWorkspace()])
    return { session, workspace }
  },
  // A native form POST with no-referrer can send Origin: null. Preserve the
  // browser's origin check on login without disclosing the page to GitHub.
  head: ({ loaderData }) => ({
    meta: loaderData?.session.individual && !loaderData.session.login
      ? [{ name: 'referrer', content: 'same-origin' }] : [],
  }),
  component: Home,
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

function Home() {
  useMotionPreference()
  const loaded = Route.useLoaderData()
  const search = Route.useSearch()
  const [selected, setSelected] = createSignal<WorkspaceSelection>()
  const [linkedCard, setLinkedCard] = createSignal<string>()
  const [demo, setDemo] = createSignal(false)
  const [failed, setFailed] = createSignal(false)
  const [ready, setReady] = createSignal(false)
  const [leaving, setLeaving] = createSignal(false)
  let sessionEvents: BroadcastChannel | undefined
  onMount(() => {
    // The login form works in plain HTML. Other account controls need Solid's handlers.
    setReady(true)
    if (!loaded().session.individual) return
    const match = /^#tarefa\/([1-9]\d{0,18})\/([1-9]\d{0,18})\/([A-Z][A-Z0-9]{1,11}-[1-9]\d{0,9})$/.exec(window.location.hash)
    const login = loaded().session.login
    if (match) {
      setLinkedCard(match[3])
      if (login) {
        history.replaceState(history.state, '', '/')
        setSelected({ installation: match[1], repository: match[2], login })
      }
    }
    if (!('BroadcastChannel' in window)) return
    sessionEvents = new BroadcastChannel('uaitatu.session')
    sessionEvents.onmessage = event => {
      if (event.data !== 'logout') return
      setSelected(undefined)
      document.documentElement.setAttribute('data-workspace-hidden', '')
      window.location.replace('/')
    }
    onCleanup(() => sessionEvents?.close())
  })
  async function leave() {
    setLeaving(true)
    try {
      const result = await signOut()
      if (!result.error) {
        sessionEvents?.postMessage('logout')
        return window.location.replace('/')
      }
    } catch { /* show a safe retry message */ }
    setFailed(true)
    setLeaving(false)
  }
  return <Show when={loaded().session.individual && !demo()} fallback={<Workspace />}>
    <Show when={selected()} keyed fallback={
      <main class="access">
        <Serra />
        <div class="access-panel">
          <ThemeSwitcher />
          <div class="access-card" ref={reveal}>
            <Brand />
            <Show when={loaded().session.login} fallback={<>
              <h1 class="mt-6">Entrar no UaiTatu</h1>
              <p>Entre para consultar as instalações da App e suas permissões. O UaiTatu usa seu ID e nome de usuário do GitHub. Entrar não abre nem altera arquivos.</p>
              <Show when={search().login === 'erro'}>
                <Alert as="p" class="flash-error">Não foi possível concluir o login. Tente novamente.</Alert>
              </Show>
              <Show when={linkedCard()}><p>Depois de entrar, abra novamente o link do PR para consultar a tarefa.</p></Show>
              <form action="/auth/github/start" method="post">
                <Button class="button primary" type="submit"><GitFork size={18} /> Entrar com GitHub</Button>
              </form>
            </>}>{login => <>
              <h1 class="mt-6 break-words">Olá, @{login()}</h1>
              <GitHubPermissions ready={ready() && !leaving()} login={login()} open={target => setSelected({ ...target, login: login() })} />
              <Show when={failed()}><Alert as="p" class="flash-error">Falha ao sair. Tente novamente.</Alert></Show>
              <Button class="button mt-6 w-full" disabled={!ready() || leaving()} onClick={leave}>Sair do UaiTatu</Button>
            </>}</Show>
            <Button class="button mt-3 w-full" disabled={!ready() || leaving()} onClick={() => setDemo(true)}>Experimentar o UaiTatu <ArrowRight size={16} /></Button>
            <p>A demonstração é temporária e compartilhada nesta instância. Use apenas dados fictícios.</p>
            <a class="button mt-3 w-full" href="/formato.md">Guia dos dados e recuperação</a>
          </div>
        </div>
      </main>
    }>{target => <Workspace target={target} reference={linkedCard()} />}</Show>
  </Show>
}

function Workspace(props: { target?: WorkspaceSelection; reference?: string }) {
  let requested = props.reference
  const loaded = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/' })
  const target = props.target
  const [localView, setLocalView] = createSignal<{ board?: string; view?: View }>({})
  const selection = () => target ? localView() : search()
  const [data, setData] = createSignal<Awaited<ReturnType<typeof getWorkspace>>>(target ? {} : loaded().workspace)
  const writable = () => !target || data().workspaceAccess?.canWrite === true
  const [staleEditor, setStaleEditor] = createSignal(false)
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
  const [boardOverflows, setBoardOverflows] = createSignal(false)
  function mountBoard(element: HTMLDivElement) {
    kanban = element
    // Adding a column can change scrollWidth without resizing the board.
    createEffect(on(() => kanbanColumns().size, () => {
      const observer = new ResizeObserver(() => setBoardOverflows(element.scrollWidth > element.clientWidth))
      observer.observe(element)
      onCleanup(() => observer.disconnect())
    }))
    onMount(() => {
      if (!quiet()) enterSurface(element)
    })
  }
  let columnScrollFrame = 0
  let columnPointerX = 0
  let cardScrollFrame = 0
  const orderAnimations = new WeakMap<HTMLElement, ReturnType<typeof animate>>()
  const state = () => data().state
  const board = createMemo(() => state()?.boards.find((item) => item.id === selection().board) ?? state()?.boards[0])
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
  const view = () => selection().view === 'deadlines' && !features().due ? 'board' : selection().view ?? 'board'
  const columnLimit = () => (board()?.columns.length ?? 0) >= maxColumns
  const columnAction = () => columnLimit() ? `Limite de ${maxColumns} colunas` : 'Nova coluna'
  const tasks = createMemo(() => {
    const current = board()
    if (!current) return []
    return displayedColumns(current).flatMap(column => displayedCards(current.id, column).map(card => ({ column, card })))
  })
  const features = createMemo(() => {
    const current = featuresOf(board())
    if (current.tasks || tasks().some(({ card }) => !card.table)) return current
    return { ...current, assignee: false, tag: false, due: false, priority: false, advanced: false }
  })
  const hasTables = () => features().tables || tasks().some(({ card }) => card.table)
  const searchLabel = () => hasTables() && view() !== 'deadlines' ? 'Buscar cartões' : 'Buscar tarefas'
  const uniqueValues = (key: 'assignee' | 'tag') => (
    [...new Set(tasks().map(({ card }) => card[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  )
  const members = createMemo(() => uniqueValues('assignee'))
  const tags = createMemo(() => uniqueValues('tag'))
  const totalCount = () => view() === 'deadlines' ? tasks().filter(({ card }) => !card.table).length : tasks().length
  const filterCount = () => [features().assignee && assignee(), features().priority && priority(), features().tag && tag()].filter(Boolean).length
  const keyword = createMemo(() => searchText(query().trim()))
  const matches = (card: Card) => {
    const fields = features()
    if (fields.assignee && assignee() && card.assignee !== assignee()) return false
    if (fields.priority && priority() && card.priority !== priority()) return false
    if (fields.tag && tag() && card.tag !== tag()) return false
    return !keyword() || [card.title, fields.advanced ? card.reference ?? '' : '', fields.tag ? card.tag : '',
      fields.assignee ? card.assignee : '', fields.advanced ? '#' + card.id : '', fields.description ? card.description : '',
      ...(card.table?.fields.map(field => field.name) ?? []), ...(card.table?.rows.flat() ?? [])]
      .some((field) => searchText(field).includes(keyword()))
  }
  const visibleTasks = createMemo(() => tasks().filter(({ card }) => (view() !== 'deadlines' || !card.table) && matches(card)))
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

  // Kobalte restores the trigger on close. Only override it for an explicit jump or a confirmed creation.
  let columnToFocus: { board: string; id: string } | undefined
  function focusColumnOnClose(event: Event) {
    const destination = columnToFocus
    columnToFocus = undefined
    if (!destination || view() !== 'board' || board()?.id !== destination.board || modal() || !kanban?.isConnected) return
    const target = kanban.querySelector<HTMLElement>(`[data-column-header="${destination.id}"]`)
    if (!target) return
    event.preventDefault()
    // The dropdown still focuses its trigger synchronously after this callback.
    queueMicrotask(() => {
      if (!target.isConnected || modal()) return
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      target.focus({ preventScroll: true })
    })
  }

  function select(id?: string, mode?: View) {
    cancelColumnDrag()
    cancelCardDrag()
    if (id === board()?.id && mode && mode !== view() && mode !== 'history' && !quiet()) {
      const from = document.querySelector<HTMLElement>('.tabs [aria-pressed=true]')
      const destination = document.querySelector<HTMLElement>(`[data-view="${mode}"]`)
      const line = destination?.querySelector<HTMLElement>('.tab-line')
      if (from && destination && line) {
        const offset = from.offsetLeft - destination.offsetLeft
        const ratio = from.offsetWidth / destination.offsetWidth
        animate(line, {
          transform: [`translateX(${offset}px) scaleX(${ratio})`, 'none'],
        }, { duration: .32, ease: [.18, .8, .15, 1] })
      }
    }
    if (target) setLocalView({ board: id, view: mode })
    else void navigate({ search: { board: id, view: mode === 'board' ? undefined : mode } })
    setFilters(false)
  }

  function chooseBoard(id: string) {
    kanban?.scrollTo({ left: 0 })
    setQuery('')
    clearFilters()
    select(id)
  }

  let disposed = false
  let recheck = false
  let backupRequest: AbortController | undefined
  function clearPrivate(message?: string) {
    cancelColumnDrag()
    cancelCardDrag()
    setPendingMove(undefined)
    setModal(undefined)
    setQuery('')
    clearFilters()
    setMoveError('')
    setMoveStatus('')
    setLocalView({})
    setData({})
    setAlert(message || 'Acesso indisponível. Volte à sua conta para entrar novamente.')
  }

  function valid(result: Awaited<ReturnType<typeof getWorkspace>>) {
    if (!target) return true
    if (result.locked || (result.login && result.login !== target.login)) {
      clearPrivate()
      window.location.replace('/')
      return false
    }
    if (!result.state || !result.binding || !result.workspaceAccess || result.login !== target.login) {
      clearPrivate(result.error)
      return false
    }
    return true
  }

  function finish() {
    setBusy(false)
    if (!target || disposed || document.hidden) return
    if (recheck) void refresh(true)
    else document.documentElement.removeAttribute('data-workspace-hidden')
  }

  onMount(() => {
    if (!target) return
    function hide() {
      recheck = true
      backupRequest?.abort()
      document.documentElement.setAttribute('data-workspace-hidden', '')
      cancelCardDrag()
      cancelColumnDrag()
    }
    function resume() {
      if (document.hidden) hide()
      else if (recheck && !busy()) void refresh(true)
    }
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', resume)
    onCleanup(() => {
      disposed = true
      backupRequest?.abort()
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', resume)
      document.documentElement.removeAttribute('data-workspace-hidden')
    })
    void refresh(true)
  })

  const [exporting, setExporting] = createSignal(false)
  async function downloadBackup() {
    const { binding, workspaceAccess, state } = data()
    if (!target || !binding || !workspaceAccess?.canBackup || !state || busy() || recheck) return
    setBusy(true)
    setExporting(true)
    backupRequest = new AbortController()
    setAlert('')
    try {
      const result = await exportWorkspace({ signal: backupRequest.signal, data: { ...target, binding, revision: state.revision } })
      if (disposed || recheck) return
      if (!(result instanceof Response)) {
        if (result.status === 401) return valid({ locked: true })
        if (result.status === 403 || result.status === 404)
          return clearPrivate('Acesso ao backup não confirmado. Confira a administração do repositório de dados.')
        if (result.status === 409) return setAlert('A revisão mudou. Atualize o quadro antes de baixar o backup.')
        if (result.status === 422) return setAlert('O backup excede 32 MiB. Faça a cópia diretamente pelo Git.')
        if (result.status === 429) return setAlert(result.limit ?? 'Limite de operações atingido. Aguarde antes de tentar novamente.')
        throw Error()
      }
      const file = await result.blob()
      if (disposed || recheck || document.hidden || binding !== data().binding) return
      if (!file.size || file.size !== Number(result.headers.get('content-length'))) throw Error()
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = `uaitatu-${state.revision}.bundle`
      try {
        document.body.append(link)
        link.click()
      } finally {
        link.remove()
        setTimeout(() => URL.revokeObjectURL(link.href), 10000)
      }
      setModal(undefined)
      notify('Download do backup iniciado')
    } catch {
      if (!disposed && !recheck) setAlert('Não foi possível baixar o backup. Confira o acesso ou faça a cópia pelo Git.')
    } finally {
      backupRequest = undefined
      setExporting(false)
      finish()
    }
  }

  async function refresh(quiet = false) {
    if (busy()) return
    recheck = false
    setBusy(true)
    setAlert('')
    try {
      const result = target ? await readIndividual({ data: target }) : await getWorkspace()
      if (disposed || !valid(result)) return
      if (target && modal() && modal()?.type !== 'settings' &&
          (state()?.revision !== result.state?.revision || !result.workspaceAccess?.canWrite)) {
        setStaleEditor(true)
        setAlert('O acesso ou o quadro mudou. Confira seu rascunho e reabra a tarefa antes de editar.')
      }
      if (result.state || !state() || result.locked) setData(result)
      if (requested && target && result.state) {
        const reference = requested
        requested = undefined
        const match = result.state.boards.flatMap(board => board.columns.flatMap(column =>
          column.cards.filter(card => card.reference === reference).map(card => ({ board, column, card }))))
        if (match.length === 1) {
          setLocalView({ board: match[0].board.id })
          open({ type: 'card', ...match[0] })
        } else setAlert('Tarefa indisponível no quadro ativo. Confira a referência e as tarefas encerradas.')
      }
      if (result.error) setAlert(result.error)
      else if (result.state && !quiet) notify('Repositório atualizado')
    } catch {
      if (target) clearPrivate('Não foi possível confirmar o acesso ao workspace.')
      else setAlert('Não foi possível atualizar o repositório.')
    } finally {
      finish()
    }
  }

  // A failed response cannot tell us whether Git accepted the move. Never replay it.
  async function reconcileMove() {
    if (!target || disposed) return
    const previous = state()?.source
    const view = localView()
    clearPrivate('Conferindo a posição no Git…')
    try {
      const current = await readIndividual({ data: target })
      if (disposed || !valid(current)) return
      if (previous?.branch !== current.state?.source.branch || previous?.name !== current.state?.source.name) {
        clearPrivate('O destino mudou. Volte à sua conta e confira o repositório e a branch.')
        return
      }
      batch(() => {
        setLocalView(view)
        setData(current)
        setAlert(current.workspaceAccess?.branchProtected
          ? 'A branch está protegida. A posição exibida foi relida do Git. A edição está bloqueada.'
          : 'O movimento ficou sem confirmação. Confira a posição e o histórico antes de tentar novamente.')
      })
    } catch {
      if (!disposed) clearPrivate('Não foi possível confirmar a posição. Confira o Git antes de repetir.')
    }
  }

  async function apply(command: Command, optimisticMove?: PendingMove) {
    const revision = state()?.revision
    if (!revision || busy() || !writable() || (modal() && staleEditor())) return
    const individualMove = target && (command.type === 'card.move' || command.type === 'column.move')
    batch(() => {
      setBusy(true)
      setAlert('')
      if (optimisticMove) {
        setMoveStatus('Salvando nova posição…')
        setPendingMove(optimisticMove)
      }
    })
    try {
      const result = target ? await saveIndividual({ data: {
        ...target, change: { revision, command, binding: data().binding! },
      } }) : await saveWorkspace({ data: { revision, command } })
      if (individualMove && !result.limited && !result.state && !result.locked && !result.login) {
        await reconcileMove()
        return
      }
      if (disposed || !valid(result)) return
      if (target && result.error && modal()) setStaleEditor(true)
      batch(() => {
        if (result.state || result.locked) setData(result)
        if (optimisticMove) setPendingMove(undefined)
        if (optimisticMove && (result.error || result.locked)) {
          setMoveError(result.error ?? 'Sua sessão expirou. Entre novamente para repetir o movimento.')
        } else if (result.error) setAlert(result.error)
        if (result.locked) setModal(undefined)
      })
      if (result.error || result.locked) return
      if (command.type === 'column.create' && view() === 'board') {
        const created = result.state?.boards.find(item => item.id === command.board)?.columns.at(-1)
        if (created) columnToFocus = { board: command.board, id: created.id }
      }
      if ((command.type !== 'card.edit' || command.table) && !optimisticMove) setModal(undefined)
      if (command.type === 'board.create' || command.type === 'board.copy') chooseBoard(result.board!)
      if (command.type === 'board.configure') {
        clearFilters()
        setQuery('')
        if (!command.features.due && selection().view === 'deadlines') select(command.board, 'board')
      }
      if (command.type === 'board.delete') {
        clearFilters()
        setQuery('')
        select(undefined)
      }
      if (optimisticMove) setMoveStatus('Nova posição salva.')
      if (!optimisticMove) notify('Alteração salva no Git')
      return result.state
    } catch {
      if (individualMove) {
        await reconcileMove()
      } else if (target) {
        clearPrivate('Não foi possível confirmar a alteração. Confira o Git antes de repetir.')
      } else if (optimisticMove) {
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
        finish()
      })
    }
  }

  function open(value: Modal) {
    if (pendingMove() || (modal() && staleEditor()) || (!writable() && value.type !== 'settings' && value.type !== 'closed' && !(value.type === 'card' && value.card))) return
    setStaleEditor(false)
    setAlert('')
    setModal(value.type === 'card' && value.card?.table ? { ...value, type: 'table' } : value)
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
          if (!writable() || !current || !pointer || busy() || cardDrag() || columnDrag()) return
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
    const reducedMotion = quiet()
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
          if (!writable() || fromControl || cardDrag() || columnDrag() || busy() || active.columns.length < 2) return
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
    if (!writable() || busy() || columnDrag() || cardDrag()) return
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
                <Show when={writable()}><DropdownMenu.Item onSelect={() => open({ type: 'board' })}><Plus size={16} /> Novo quadro</DropdownMenu.Item></Show>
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
          <Show when={loaded().session.individual}>
            <div class="workspace-session" classList={{ restricted: !!target && !writable() }}>
              <Show when={target} fallback={<span>Demonstração compartilhada · Use dados fictícios</span>}>
                <span class="break-all" role="status">
                  {state() ? `${state()!.source.name} · ${state()!.source.branch} · ${writable() ? 'Leitura e escrita' :
                    data().workspaceAccess?.branchProtected ? 'Somente leitura · Branch protegida' : 'Somente leitura'}` :
                    busy() ? 'Conferindo acesso ao workspace…' : 'Workspace individual'}
                </span>
              </Show>
              <a class="button" href="/" target="_self"><UserRound size={16} /> {loaded().session.login ? 'Minha conta' : 'Entrar com GitHub'}</a>
            </div>
          </Show>
          <For each={state()?.conflicts}>{message => <Alert class="flash-error mx-[var(--gutter)] mt-3">{message}</Alert>}</For>
          <Show when={!modal() && (alert() || data().error)}>
            <Alert class="flash-error mx-[var(--gutter)] mt-[15px] mb-0">{alert() || data().error}</Alert>
          </Show>
          <Show when={board()} fallback={
            <section class="empty">
              <Serra /><h1>{state() ? 'Seus quadros começam aqui' : busy() ? 'Abrindo workspace…' : 'Repositório indisponível'}</h1>
              <p>{state() ? writable() ? 'Crie um quadro para organizar as tarefas da equipe.' : 'Ainda não há quadros disponíveis.' : busy() ? 'Consultando o GitHub.' : 'Confira a conexão com o repositório e atualize a página.'}</p>
              <Show when={state()} fallback={<Show when={!busy()}><Button class="button" onClick={() => void refresh()}>Tentar de novo</Button></Show>}>
                <Show when={writable()}><Button class="button primary" onClick={() => open({ type: 'board' })}><Plus size={17} /> Novo quadro</Button></Show>
              </Show>
            </section>
          }>{(current) => (
            <>
              <Show when={view() !== 'history'}>
                <section class="board-top">
                  <div class="title-row">
                    <div class="board-title">
                      <div class={`board-title-line tone-${current().color}`}>
                        <h1>{current().name}</h1>
                        <DropdownMenu placement="bottom-start" gutter={7} modal={false}>
                          <DropdownMenu.Trigger class="icon-button" disabled={!writable() || busy()} aria-label="Ações do quadro" title="Ações do quadro"><Ellipsis size={20} /></DropdownMenu.Trigger>
                          <DropdownMenu.Portal>
                            <DropdownMenu.Content class="floating-menu">
                              <DropdownMenu.Item disabled={columnLimit()} onSelect={() => open({ type: 'column', board: current() })}><Columns3 size={15} /> {columnAction()}</DropdownMenu.Item>
                              <DropdownMenu.Item onSelect={() => open({ type: 'features', board: current() })}><SlidersHorizontal size={15} /> Configurar quadro</DropdownMenu.Item>
                              <DropdownMenu.Item onSelect={() => open({ type: 'copy', board: current() })}><Copy size={15} /> Copiar quadro</DropdownMenu.Item>
                              <Show when={features().advanced}>
                                <DropdownMenu.Item onSelect={() => open({ type: 'flow', board: current() })}>Automações e proteções</DropdownMenu.Item>
                              </Show>
                              <DropdownMenu.Item onSelect={() => open({ type: 'board', board: current() })}><Pencil size={15} /> Editar quadro</DropdownMenu.Item>
                              <DropdownMenu.Separator class="menu-separator" />
                              <DropdownMenu.Item class="danger-text" onSelect={() => confirm('Excluir o quadro e todos os seus cartões? O histórico continua no Git.', { type: 'board.delete', board: current().id })}><Trash2 size={15} /> Excluir quadro</DropdownMenu.Item>
                            </DropdownMenu.Content>
                          </DropdownMenu.Portal>
                        </DropdownMenu>
                      </div>
                      <Show when={current().description}><p>{current().description}</p></Show>
                    </div>
                    <Serra board={view() === 'board' ? current().id : undefined} />
                    <div class="board-actions">
                      <Show when={current().flow?.closed.length}><Button class="button closed-tasks" disabled={busy()} onClick={() => open({ type: 'closed', board: current() })}>Encerradas ({current().flow?.closed.length})</Button></Show>
                      <Show when={features().assignee && members().length > 0}>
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
                          <DropdownMenu.Trigger class="button jump-column" data-overflow={boardOverflows() ? '' : undefined} aria-label="Colunas · Ir para coluna">
                            <Columns3 size={16} /><span>Colunas</span><ChevronDown size={14} />
                          </DropdownMenu.Trigger>
                          <DropdownMenu.Portal>
                            <DropdownMenu.Content class="floating-menu positions-menu" onCloseAutoFocus={focusColumnOnClose}>
                              <For each={displayedColumns(current())}>{(column) => (
                                <DropdownMenu.Item class={`tone-${column.color}`} onSelect={() => {
                                  columnToFocus = { board: current().id, id: column.id }
                                }}>
                                  <span class="status-dot" aria-hidden="true" />{column.name}
                                </DropdownMenu.Item>
                              )}</For>
                            </DropdownMenu.Content>
                          </DropdownMenu.Portal>
                        </DropdownMenu>
                        <Show when={writable()}>
                          <Button class="button primary new-column" disabled={busy() || columnLimit()} onClick={() => open({ type: 'column', board: current() })}>
                            <Show when={!columnLimit()}><Plus size={18} /></Show>{columnAction()}
                          </Button>
                        </Show>
                      </Show>
                    </div>
                  </div>
                  <div class="board-toolbar">
                    <ToggleGroup class="tabs" aria-label="Visualização do quadro" value={view()} onChange={(mode) => {
                      if (mode === 'board' || mode === 'list' || mode === 'deadlines') select(current().id, mode)
                    }}>
                      <ToggleGroup.Item value="board" data-view="board"><Kanban size={17} /> Kanban<span class="tab-line" aria-hidden="true" /></ToggleGroup.Item>
                      <ToggleGroup.Item value="list" data-view="list"><List size={18} /> Lista<span class="tab-line" aria-hidden="true" /></ToggleGroup.Item>
                      <Show when={features().due}><ToggleGroup.Item value="deadlines" data-view="deadlines"><CalendarDays size={16} /> Prazos<span class="tab-line" aria-hidden="true" /></ToggleGroup.Item></Show>
                    </ToggleGroup>
                    <div class="task-tools">
                      <span class="task-total" role="status">
                        {visibleTasks().length === totalCount() ? totalCount() : `${visibleTasks().length} de ${totalCount()}`} {hasTables() && view() !== 'deadlines' ? (totalCount() === 1 ? 'cartão' : 'cartões') : (totalCount() === 1 ? 'tarefa' : 'tarefas')}
                      </span>
                      <TextField class="search-box" value={query()} onChange={setQuery}>
                        <Search size={17} aria-hidden="true" />
                        <TextField.Input ref={searchInput} placeholder={searchLabel()} aria-label={searchLabel()} aria-keyshortcuts="Control+K Meta+K" />
                        <Show when={query()} fallback={<kbd>Ctrl K</kbd>}>
                          <Button class="icon-button" aria-label="Limpar busca" onClick={() => { setQuery(''); searchInput?.focus() }}><X size={15} /></Button>
                        </Show>
                      </TextField>
                      <Show when={features().assignee || features().tag || features().priority}>
                      <Popover placement="bottom-end" gutter={7} open={filters()} onOpenChange={setFilters}>
                        <Popover.Trigger class="button" classList={{ 'filter-active': Boolean(filterCount()) }}><SlidersHorizontal size={16} /> Filtros<Show when={filterCount()}> ({filterCount()})</Show></Popover.Trigger>
                        <Popover.Portal>
                          <Popover.Content class="filter-menu" aria-label="Filtros de tarefas">
                            <Show when={features().assignee}><SelectField label="Responsável" options={[{ value: '', label: 'Todos' }, ...members().map((name) => ({ value: name, label: name }))]} value={assignee()} onChange={setAssignee} /></Show>
                            <Show when={features().priority}><SelectField label="Prioridade" options={[{ value: '', label: 'Todas' }, ...priorityOptions]} value={priority()} onChange={setPriority} /></Show>
                            <Show when={features().tag}><SelectField label="Etiqueta" options={[{ value: '', label: 'Todas' }, ...tags().map((name) => ({ value: name, label: name }))]} value={tag()} onChange={setTag} /></Show>
                            <div class="form-actions">
                              <Button class="text-button mr-auto" onClick={clearFilters}>Limpar filtros</Button>
                              <Popover.CloseButton class="button primary" aria-label="Concluir">Concluir</Popover.CloseButton>
                            </div>
                          </Popover.Content>
                        </Popover.Portal>
                      </Popover>
                      </Show>
                    </div>
                  </div>
                  <Show when={filterCount()}>
                    <div class="active-filters">
                      <Show when={features().assignee && assignee()}><Button class="filter-chip" onClick={() => setAssignee('')} aria-label={`Remover filtro de responsável ${assignee()}`}><UserRound size={14} />{assignee()}<X size={14} /></Button></Show>
                      <Show when={features().priority && priority()}><Button class="filter-chip" onClick={() => setPriority('')} aria-label={`Remover filtro de prioridade ${priorityNames[priority() as Draft['priority']]}`}><PriorityBadge priority={priority() as Draft['priority']} /><X size={14} /></Button></Show>
                      <Show when={features().tag && tag()}><Button class="filter-chip" onClick={() => setTag('')} aria-label={`Remover filtro de etiqueta ${tag()}`}><Tag size={14} />{tag()}<X size={14} /></Button></Show>
                    </div>
                  </Show>
                </section>
                <Show when={!visibleTasks().length && (keyword() || filterCount())}>
                  <div class="filtered-empty" role="status">{hasTables() ? 'Nenhum cartão encontrado.' : 'Nenhuma tarefa encontrada.'}
                    <Button class="text-button" onClick={() => { clearFilters(); setQuery('') }}>Limpar busca e filtros</Button>
                  </div>
                </Show>
              </Show>

              <Show when={view() === 'board'}>
                <div ref={mountBoard} class="kanban" role="region" aria-label="Quadro Kanban" tabIndex={0}>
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
                        data-reorderable={writable() && !busy() && current().columns.length > 1 ? '' : undefined}>
                        <div class="column-heading">
                          <div class="column-head" role="group" data-column-header={id}
                            aria-label={writable() ? `Reordenar coluna ${column().name}` : column().name} aria-keyshortcuts={writable() ? "ArrowLeft ArrowRight" : undefined}
                            aria-busy={isMoving('column', current().id, id)}
                            tabIndex={writable() && current().columns.length > 1 ? 0 : -1}
                            onKeyDown={(event) => void moveColumnWithKey(event, current(), id, index())}>
                            <ColumnIcon name={column().name} /><h2>{column().name}</h2><Badge class="column-count">{cards().length}</Badge>
                          </div>
                          <Show when={writable()}><div class="column-menu">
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
                          </div></Show>
                        </div>
                        <Show when={features().totals && columnTotal(cards())}>{sum =>
                          <div class="column-total"><span>{keyword() || filterCount() ? 'Total visível' : 'Total da coluna'}</span><strong>{sum()}</strong></div>
                        }</Show>
                        <div class="card-list">
                          <For each={cards()}>{(card, cardIndex) => (
                            <div class="card-slot" data-card-id={card.id} style={{ order: cardIndex() * 2 + 1 }}
                              classList={{ 'card-drag-origin': cardDrag()?.origin.column === id && cardDrag()?.card.id === card.id }}
                              ref={(element) => bindCardDrag(element, id, card)}>
                              <Button class="task-card" aria-busy={isMoving('card', current().id, card.id)} data-reorderable={writable() && !busy() ? '' : undefined}
                                onClick={() => { if (!cardDrag()) open({ type: 'card', board: current(), column: column(), card }) }}>
                                <CardContents features={features()} card={card} />
                              </Button>
                            </div>
                          )}</For>
                          <Show when={gap()}>{(moving) => (
                            <div class="card-drop-gap" aria-hidden="true" style={{ height: `${moving().height}px`, order: gapIndex() * 2 }} />
                          )}</Show>
                        </div>
                        <Show when={writable()}><div class="add-actions">
                          <Show when={features().tasks}><Button class="add-card" disabled={busy()} aria-label={`Adicionar tarefa em ${column().name}`} onClick={() => open({ type: 'card', board: current(), column: column() })}><Plus size={15} /> Adicionar tarefa</Button></Show>
                          <Show when={features().tables}><Button class="add-card" disabled={busy()} aria-label={`Adicionar tabela em ${column().name}`} onClick={() => open({ type: 'table', board: current(), column: column() })}><Plus size={15} /> Adicionar tabela</Button></Show>
                        </div></Show>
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
                      <CardContents features={features()} card={moving().card} />
                    </div>
                  </Portal>
                )}</Show>
              </Show>
              <Show when={view() === 'list' || view() === 'deadlines'}>
                <Show when={visibleTasks().length} fallback={
                  <Show when={!keyword() && !filterCount()}>
                    <div class="empty">
                      <Columns3 size={24} />
                      <p>Este quadro ainda não tem {hasTables() ? 'cartões' : 'tarefas'}.</p>
                      <Button class="button" onClick={() => select(current().id, 'board')}>Ir para o Kanban</Button>
                    </div>
                  </Show>
                }>
                  <TaskList features={features()} hasTables={hasTables() && view() !== 'deadlines'} rows={visibleTasks()} byDeadline={view() === 'deadlines'}
                    open={({ card, column }) => open({ type: 'card', board: current(), column, card })} />
                </Show>
              </Show>
              <Show when={view() === 'history'}>
                <section ref={reveal} class="history-view">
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
          <CardEditor target={target} owner={data().draftOwner} revision={state()?.revision ?? ''} boards={state()?.boards ?? []} readOnly={!writable() || staleEditor()} editor={editor} columns={state()?.boards.find(({ id }) => id === editor.board.id)?.columns ?? editor.board.columns}
            busy={busy()} close={() => setModal(undefined)} save={apply} remove={confirm} error={alert()} />
        ) : (
          <Dialog wide={editor.type === 'table'} destructive={editor.type === 'confirm'} title={modalTitle(editor)} close={() => setModal(undefined)} busy={busy()}
            onCloseAutoFocus={editor.type === 'column' ? focusColumnOnClose : undefined}>
            <Show when={alert()}><Alert as="p" class="flash-error">{alert()}</Alert></Show>
            {editor.type === 'features' && <BoardSettings board={editor.board} busy={busy() || staleEditor()} close={() => setModal(undefined)} save={apply} />}
            {editor.type === 'copy' && <CopyBoard board={editor.board} busy={busy() || staleEditor()} close={() => setModal(undefined)} save={apply} />}
            {editor.type === 'table' && <TableEditor board={editor.board} column={editor.column} card={editor.card}
              readOnly={!writable() || staleEditor()} busy={busy()} close={() => setModal(undefined)} save={apply} remove={confirm} />}
            {editor.type === 'flow' && <BoardFlow board={editor.board} busy={busy()} save={apply} />}
            {editor.type === 'closed' && <Closed board={editor.board} readOnly={!writable() || staleEditor()} busy={busy()} save={apply} />}
            {editor.type === 'board' && <BoardForm editor={editor} busy={busy()} close={() => setModal(undefined)} save={apply} />}
            {editor.type === 'column' && <ColumnForm editor={editor} busy={busy()} close={() => setModal(undefined)} save={apply} />}
            {editor.type === 'confirm' && <><AlertDialogDescription class="dialog-description">{editor.message}</AlertDialogDescription><div class="form-actions"><DialogCloseButton class="button" aria-label="Cancelar" disabled={busy()} autofocus>Cancelar</DialogCloseButton><Button class="button destructive" disabled={busy()} onClick={() => void apply(editor.command)}>Excluir</Button></div></>}
            {editor.type === 'settings' && (
              <div class="settings-body">
                <div class="connection"><div class="connection-icon" classList={{ 'connection-live': state()?.source.type === 'github' }}><GitFork size={22} /></div><div><strong>{state()?.source.name ?? 'Repositório'}</strong><span><GitBranch size={14} /> {state()?.source.branch ?? '—'}</span></div></div>
                <p>{state()?.prefix ? 'Numeração do workspace · ' + state()!.prefix : 'Formato original · sem numeração automática'}</p>
                <p>Cada cartão é um arquivo Markdown. Ao mover o cartão, o UaiTatu atualiza a pasta e registra a mudança no Git.</p>
                <Show when={state()?.source.url} fallback={<div class="settings-note"><CircleHelp size={18} /><span>{loaded().session.individual ? 'Esta demonstração é compartilhada e reinicia com a API. Nenhum repositório do GitHub está conectado.' : 'O modo local usa um repositório Git nesta máquina. Para conectar o GitHub, configure o repositório e a branch no servidor.'}</span></div>}>{(url) => <Link class="button" href={url()} target="_blank" rel="noreferrer"><GitFork size={16} /> Abrir repositório</Link>}</Show>
                <Show when={target && data().workspaceAccess?.canBackup}>
                  <section class="mt-4 border-t border-rule pt-4">
                    <h3 class="mb-2 text-sm font-semibold">Backup do workspace · {state()?.revision.slice(0, 12)}</h3>
                    <p id="backup-warning">O arquivo .bundle inclui todo o histórico do repositório de dados, inclusive quadros privados e arquivos removidos. Guarde a cópia em local seguro, fora da conta do GitHub.</p>
                    <Button class="button" aria-describedby="backup-warning" disabled={busy()} onClick={() => void downloadBackup()}>
                      <Download size={16} /> {exporting() ? 'Gerando backup…' : 'Baixar backup'}
                    </Button>
                  </section>
                </Show>
                <Show when={target && data().workspaceAccess?.canBackup && writable() && !state()?.prefix && data().binding}>
                  <NumberingPreview target={target!} binding={data().binding!} revision={state()!.revision}
                    done={() => { setModal(undefined); void refresh() }} />
                </Show>
                <MotionSetting />
                <div class="form-actions"><Button class="button" disabled={busy()} onClick={() => setModal(undefined)}>Fechar</Button><Show when={!loaded().session.individual}><Button class="button" disabled={busy()} onClick={async () => { const result = await signOut(); if (result.locked) { setModal(undefined); setData(result) } else notify('Acesso local sem chave') }}>Sair</Button></Show><Button class="button primary" disabled={busy()} onClick={() => void refresh()}><RefreshCw size={15} /> Atualizar</Button></div>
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

function TaskList(props: { features: BoardFeatures; hasTables: boolean; rows: TaskRow[]; byDeadline: boolean; open: (row: TaskRow) => void }) {
  const groups = createMemo(() => props.byDeadline ? groupByDeadline(props.rows) : [['', props.rows] as const])
  return (
    <div ref={reveal} class="secondary-view">
      <table class="task-table" aria-label={props.byDeadline ? 'Tarefas por prazo' : props.hasTables ? 'Lista de cartões' : 'Lista de tarefas'}>
        <thead><tr>
          <th scope="col">{props.hasTables ? 'Cartão' : 'Tarefa'}</th><th scope="col">Coluna</th>
          <Show when={props.features.assignee}><th scope="col">Responsável</th></Show>
          <Show when={props.features.priority}><th scope="col">Prioridade</th></Show>
          <Show when={props.features.due && !props.byDeadline}><th scope="col">Prazo</th></Show>
        </tr></thead>
        <For each={groups()}>{([date, rows]) => (
          <tbody>
            <Show when={props.byDeadline}>
              <tr class="deadline-row"><th scope="rowgroup" colspan={2 + Number(props.features.assignee) + Number(props.features.priority)}>
                <div><CalendarDays size={16} />{deadlineLabel(date)}<span>{rows.length}</span></div>
              </th></tr>
            </Show>
            <For each={rows}>{(row) => (
              <tr data-card-id={row.card.id}>
                <td>
                  <Button class="table-title" onClick={() => props.open(row)}><Show when={row.card.table}>Tabela · </Show><Show when={props.features.advanced && row.card.reference}><span class="task-reference mr-2">{row.card.reference}</span></Show>{row.card.title}</Button>
                  <Show when={props.features.tag && row.card.tag}><Badge class={`tag tone-${tagColor(row.card.tag)}`}>{row.card.tag}</Badge></Show>
                </td>
                <td><Badge class={`column-label tone-${row.column.color}`}><ColumnIcon name={row.column.name} />{row.column.name}</Badge></td>
                <Show when={props.features.assignee}><td><span class="table-assignee">
                  <Show when={row.card.assignee}><Avatar name={row.card.assignee} /></Show>
                  {row.card.table ? '—' : row.card.assignee || 'Sem responsável'}
                </span></td></Show>
                <Show when={props.features.priority}><td><Show when={!row.card.table} fallback="—"><PriorityBadge priority={row.card.priority} /></Show></td></Show>
                <Show when={props.features.due && !props.byDeadline}>
                  <td><Show when={row.card.due} fallback={row.card.table ? '—' : 'Sem prazo'}><time datetime={row.card.due}>{shortDate(row.card.due)}</time></Show></td>
                </Show>
              </tr>
            )}</For>
          </tbody>
        )}</For>
      </table>
    </div>
  )
}

function CardContents(props: { features: BoardFeatures; card: Card }) {
  return (
    <>
      <Show when={props.features.advanced && props.card.reference || props.features.priority && props.card.priority !== 'none'}>
        <span class="task-labels">
          <Show when={props.features.advanced && props.card.reference}><span class="task-reference">{props.card.reference}</span></Show>
          <Show when={props.features.priority && props.card.priority !== 'none'}><PriorityBadge priority={props.card.priority} /></Show>
        </span>
      </Show>
      <span class="task-title">{props.card.title}</span>
      <Show when={props.card.table}>{table => <TablePreview table={table()} totals={props.features.totals} />}</Show>
      <Show when={props.features.tag && props.card.tag}><Badge class={`tag tone-${tagColor(props.card.tag)}`}>{props.card.tag}</Badge></Show>
      <Show when={props.features.due && props.card.due || props.features.assignee && props.card.assignee}>
        <span class="task-meta">
          <Show when={props.features.assignee && props.card.assignee}>
            <Avatar name={props.card.assignee} />
            <span class="assignee-name" title={props.card.assignee}>{props.card.assignee}</span>
          </Show>
          <Show when={props.features.due && props.card.due}>
            <time class="due" datetime={props.card.due} title={deadlineLabel(props.card.due)}>
              <CalendarDays size={14} aria-hidden="true" />{shortDate(props.card.due)}
            </time>
          </Show>
        </span>
      </Show>
    </>
  )
}

function reveal(element: HTMLElement) {
  onMount(() => enterSurface(element))
}

function Brand() {
  return <div class="brand" role="img" aria-label="UaiTatu" />
}

function MotionSetting() {
  const [off, setOff] = createSignal(false)
  onMount(() => {
    const sync = () => setOff(document.documentElement.hasAttribute('data-quiet'))
    sync()
    window.addEventListener('uaitatu:motion', sync)
    onCleanup(() => window.removeEventListener('uaitatu:motion', sync))
  })
  return <label class="motion-setting">
    <input type="checkbox" checked={off()} onChange={event => setQuiet(event.currentTarget.checked)} />
    Reduzir movimento neste navegador
  </label>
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
    case 'features': return 'Configurar quadro'
    case 'copy': return 'Copiar quadro'
    case 'table': return modal.card ? modal.card.title : 'Nova tabela'
    case 'board': return modal.board ? 'Editar quadro' : 'Novo quadro'
    case 'column': return modal.column ? 'Editar coluna' : 'Nova coluna'
    case 'closed': return 'Tarefas encerradas'
    case 'flow': return 'Automações e proteções'
    case 'confirm': return 'Confirmar exclusão'
    case 'settings': return 'Repositório e acesso'
  }
}

function Dialog(props: {
  title: string
  close: () => void
  busy: boolean
  titleField?: JSX.Element
  onCloseAutoFocus?: (event: Event) => void
  editingTitle?: boolean
  wide?: boolean
  destructive?: boolean
  headerActions?: JSX.Element
  children: JSX.Element
}) {
  let content: HTMLDivElement | undefined
  const opener = typeof document === 'undefined' ? undefined : document.activeElement
  const taskId = opener?.closest<HTMLElement>('[data-card-id]')?.dataset.cardId
  const titleField = props.titleField
  const DialogContent = props.destructive ? AlertDialogContent : StandardDialogContent
  onMount(() => { if (content) enterSurface(content) })
  return (
    <DialogRoot open onOpenChange={(open) => { if (!open && !props.busy) props.close() }}>
      <DialogPortal>
        <DialogOverlay class="dialog-overlay" />
        <DialogContent
          ref={content}
          class="dialog"
          classList={{ 'task-editor': Boolean(titleField), 'table-dialog': props.wide }}
          onEscapeKeyDown={(event) => {
            if (props.busy) return event.preventDefault()
            // Kobalte consumes Escape to clear a toggle group. These groups always have a selection.
            if (event.defaultPrevented && event.target instanceof Element &&
                event.target.closest('.markdown-mode, .task-editor-tabs')) props.close()
          }}
          onPointerDownOutside={(event) => { if (props.busy || props.destructive) event.preventDefault() }}
          onOpenAutoFocus={(event) => {
            const target = content?.querySelector<HTMLElement>('[autofocus]')
            if (target) { event.preventDefault(); target.focus() }
          }}
          onCloseAutoFocus={(event) => {
            props.onCloseAutoFocus?.(event)
            if (event.defaultPrevented) return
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
    <Serra />
    <div class="access-panel">
      <ThemeSwitcher />
      <div class="access-card" ref={reveal}>
        <Brand />
        <h1>Entrar no UaiTatu</h1>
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
    <div class="file-reference">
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
  target?: WorkspaceSelection
  owner?: string
  revision: string
  boards: Board[]
  readOnly: boolean
  editor: Extract<Modal, { type: 'card' }>
  columns: Column[]
  remove: (message: string, command: Command) => void
  error: string
}) {
  let savedDraft: (() => void) | undefined
  const { board, card } = props.editor
  const features = featuresOf(board)
  const requestId = crypto.randomUUID()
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
    if (preview() || props.readOnly) return
    const form = new FormData(event.currentTarget)
    const fields: Draft = {
      title: value(form, 'title'), description: value(form, 'description'), tag: value(form, 'tag'),
      assignee: value(form, 'assignee'), due: value(form, 'due'), priority: (value(form, 'priority') || 'none') as Draft['priority'],
    }
    const destination = value(form, 'column')
    if (!card) {
      await props.save({ type: 'card.create', requestId, board: board.id, column: destination, ...fields })
      return
    }
    const snapshot = await props.save({ type: 'card.edit', board: board.id, column: sourceColumn().id, card: card.id, destination, ...fields })
    const column = snapshot?.boards.find(({ id }) => id === board.id)?.columns.find(({ id }) => id === destination)
    const saved = column?.cards.find(({ id }) => id === card.id)
    if (!column || !saved) return

    savedDraft?.()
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
        <ToggleGroup class="markdown-mode" aria-label="Modo da tarefa" value={preview() ? 'preview' : 'edit'} disabled={props.busy || props.readOnly}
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
        <Show when={features.description}><ToggleGroup class="task-editor-tabs" aria-label="Seções da tarefa" value={panel()} onChange={(value) => {
          if (value === 'description' || value === 'details') setPanel(value)
        }}>
          <ToggleGroup.Item value="description" aria-controls={writingId}>Descrição</ToggleGroup.Item>
          <ToggleGroup.Item value="details" aria-controls={detailsId}>Detalhes</ToggleGroup.Item>
        </ToggleGroup></Show>
        <div class="task-editor-body" classList={{ 'no-description': !features.description }} data-panel={features.description ? panel() : 'details'}>
          <Show when={features.description}><TextField id={writingId} class="task-editor-writing" name="description" value={description()} onChange={setDescription}>
            <TextField.TextArea aria-label="Descrição" maxlength="30000" placeholder="Descreva a tarefa e seus próximos passos…" hidden={preview()} />
            <Show when={preview()}>
              <div class="markdown-preview" role="region" aria-label="Visualização da descrição" tabindex="0">
                <Show when={description().trim()} fallback={
                  <div class="empty-description">
                    <FileText size={30} aria-hidden="true" />
                    <p>Esta tarefa ainda não tem descrição.</p>
                    <Button class="text-button" type="button" disabled={props.busy || props.readOnly} onClick={() => {
                      setPreview(false)
                      document.getElementById(formId)?.querySelector('textarea')?.focus()
                    }}><Pencil size={15} /> Adicionar descrição</Button>
                  </div>
                }>
                  <div innerHTML={micromark(description(), markdownOptions)} />
                </Show>
              </div>
            </Show>
          </TextField></Show>
          <div id={detailsId} class="task-editor-details">
            <h3>Detalhes</h3>
            <Show when={features.advanced && card?.reference}><span class="task-reference">{card?.reference}</span></Show>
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
              <Show when={features.priority}>
              <TaskDetail label="Prioridade" icon={<Flag size={16} aria-hidden="true" />} preview={preview()}
                empty={details.priority === 'none'} value={<PriorityBadge priority={details.priority} />}
                edit={(labelId) => (
                  <SelectField insideDialog label="Prioridade" labelledBy={labelId} name="priority" options={priorityOptions}
                    value={details.priority} onChange={(value) => setDetails('priority', value as Draft['priority'])} />
                )}
              />
              </Show>
              <Show when={features.assignee}>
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
              </Show>
              <Show when={features.due}>
              <TaskDetail label="Prazo" icon={<CalendarDays size={16} aria-hidden="true" />} preview={preview()}
                empty={!details.due}
                value={details.due ? <time datetime={details.due}>{new Date(details.due).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</time> : 'Sem prazo'}
                edit={(labelId) => (
                <TextField class="form-field" name="due" defaultValue={details.due} onChange={(value) => setDetails('due', value)}>
                  <TextField.Input aria-labelledby={labelId} type="date" />
                </TextField>
              )} />
              </Show>
              <Show when={features.tag}>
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
              </Show>
            </dl>
            <Show when={card}>{(item) => (
              <>
                <Show when={!props.readOnly && preview() && unchanged()}>
                  <TaskMover card={item()} columns={props.columns} source={sourceColumn()} busy={props.busy}
                    move={({ column, before }) => void props.save({
                      type: 'card.move', board: board.id, column: sourceColumn().id, card: item().id, destination: column, before,
                    })} />
                </Show>
                <Show when={features.advanced}><TaskReference id={item().id} /></Show>
                <Show when={features.advanced && item().reference && preview() && unchanged()}>
                  <TaskFlow board={board} boards={props.boards} column={sourceColumn().id} card={item()} readOnly={props.readOnly} busy={props.busy} save={props.save} />
                </Show>
                <Show when={props.target && props.owner && !props.readOnly}>
                  <Drafts target={props.target!} owner={props.owner!} board={board.id} card={item().id} revision={props.revision}
                    dirty={!unchanged()} disabled={props.busy || props.readOnly} register={fn => { savedDraft = fn }}
                    edit={{ ...details, title: title(), description: description() }}
                    restore={copy => {
                      setTitle(copy.title)
                      setDescription(copy.description)
                      setDetails({ column: copy.column, tag: copy.tag, due: copy.due, priority: copy.priority, assignee: copy.assignee })
                      setPreview(false)
                    }} />
                </Show>
              </>
            )}</Show>
          </div>
          <Show when={!props.readOnly && !preview()}>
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
