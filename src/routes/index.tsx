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
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CalendarDays, Check,
  ChevronDown, CircleHelp, Ellipsis, Flag, GitBranch, GitFork, GripVertical, History, Kanban,
  Layers3, List, Moon, Plus, RefreshCw, Search, Settings2, Sun, Tag, Trash2, UserRound, X,
} from 'lucide-solid'
import { createMemo, createSignal, createUniqueId, For, onCleanup, onMount, Show, type JSX } from 'solid-js'
import { createStore } from 'solid-js/store'
import { micromark } from 'micromark'
import { gfm, gfmHtml } from 'micromark-extension-gfm'
import { colors, type Board, type Card, type Color, type Column, type Command, type Draft, type Snapshot } from '../model'
import { getWorkspace, saveWorkspace, signIn, signOut } from '../server/functions'
import { useTheme } from '../theme'

type View = 'board' | 'list' | 'history'
type Modal =
  | { type: 'board'; board?: Board }
  | { type: 'column'; board: Board; column?: Column }
  | { type: 'card'; board: Board; column: Column; card?: Card }
  | { type: 'settings' }
  | { type: 'confirm'; message: string; command: Command }

export const Route = createFileRoute('/')({
  validateSearch: (input: Record<string, unknown>): { board?: string; view?: View } => ({
    board: typeof input.board === 'string' ? input.board : undefined,
    view: input.view === 'list' || input.view === 'history' ? input.view : undefined,
  }),
  loader: () => getWorkspace(),
  component: Workspace,
})

const priorityNames: Record<Draft['priority'], string> = {
  none: 'Sem prioridade', low: 'Baixa', medium: 'Média', high: 'Alta',
}
const priorityOptions = Object.entries(priorityNames).map(([value, label]) => ({ value, label }))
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
}).format(new Date(date)) : ''
const personColor = (name: string) => name === 'Marina Costa' ? 'pink'
  : name === 'Rafael Lima' ? 'blue' : name === 'Julia Alves' ? 'green' : 'violet'
const tagColor = (tag: string) => /segurança/i.test(tag) ? 'pink' : /backup/i.test(tag) ? 'blue'
  : /document/i.test(tag) ? 'amber' : /monitor/i.test(tag) ? 'green' : 'violet'

function Workspace() {
  const initial = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/' })
  const [data, setData] = createSignal(initial())
  const [modal, setModal] = createSignal<Modal>()
  const [query, setQuery] = createSignal('')
  const [assignee, setAssignee] = createSignal('')
  const [priority, setPriority] = createSignal('')
  const [filters, setFilters] = createSignal(false)
  const [busy, setBusy] = createSignal(false)
  const [alert, setAlert] = createSignal('')
  const [drag, setDrag] = createSignal<{ card: string; column: string }>()
  const [hover, setHover] = createSignal('')
  let searchInput: HTMLInputElement | undefined
  const state = () => data().state
  const board = createMemo(() => state()?.boards.find((item) => item.id === search().board) ?? state()?.boards[0])
  const view = () => search().view ?? 'board'
  const members = createMemo(() => Array.from(new Set(board()?.columns.flatMap((column) => (
    column.cards.map((card) => card.assignee).filter(Boolean)
  )) ?? [])).sort())
  const total = () => board()?.columns.reduce((sum, col) => sum + col.cards.length, 0) ?? 0
  const filterCount = () => Number(Boolean(assignee())) + Number(Boolean(priority()))
  const matches = (card: Card) => {
    const keyword = query().trim().toLocaleLowerCase('pt-BR')
    return (!keyword || [card.title, card.description, card.tag, card.assignee].some(
      (field) => field.toLocaleLowerCase('pt-BR').includes(keyword),
    )) && (!assignee() || card.assignee === assignee()) && (!priority() || card.priority === priority())
  }
  const visibleCount = () => board()?.columns.flatMap(({ cards }) => cards.filter(matches)).length ?? 0

  function notify(message: string) {
    toaster.show(({ toastId }) => (
      <Toast toastId={toastId} class="toast"><Check size={17} aria-hidden="true" /><Toast.Title>{message}</Toast.Title></Toast>
    ))
  }

  onMount(() => {
    const keyboard = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !modal() && searchInput) {
        event.preventDefault()
        searchInput.focus()
      }
    }
    window.addEventListener('keydown', keyboard)
    onCleanup(() => window.removeEventListener('keydown', keyboard))
  })

  function select(id?: string, mode?: View) {
    void navigate({ search: { board: id, view: mode === 'board' ? undefined : mode } })
    setFilters(false)
  }

  function chooseBoard(id: string) {
    setQuery('')
    setAssignee('')
    setPriority('')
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

  async function apply(command: Command) {
    const revision = state()?.revision
    if (!revision || busy()) return
    setBusy(true)
    setAlert('')
    try {
      const result = await saveWorkspace({ data: { revision, command } })
      if (result.state || result.locked) setData(result)
      if (result.error) {
        setAlert(result.error)
        return
      }
      if (command.type !== 'card.edit' || result.locked) setModal(undefined)
      if (command.type === 'board.create') chooseBoard(result.board!)
      if (command.type === 'board.delete') select(undefined)
      notify('Alteração salva no Git')
      return result.state
    } catch {
      setAlert('Não foi possível salvar a alteração. Revise os campos e tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  function open(value: Modal) {
    setAlert('')
    setModal(value)
  }

  function confirm(message: string, command: Command) {
    open({ type: 'confirm', message, command })
  }

  function drop(event: DragEvent, destination: string, before?: string) {
    event.preventDefault()
    event.stopPropagation()
    const move = drag()
    const target = board()
    setDrag(undefined)
    setHover('')
    if (!move || !target || before === move.card) return
    void apply({ type: 'card.move', board: target.id, ...move, destination, before })
  }

  function accepting(event: DragEvent, target: string) {
    if (!drag() || busy()) return
    event.preventDefault()
    event.stopPropagation()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
    setHover(target)
  }

  return (
    <Show when={!data().locked} fallback={<Access error={data().error} onUnlock={setData} />}>
      <div class="min-h-dvh">
        <header class="workspace-header">
          <Brand />
          <DropdownMenu placement="bottom-start" gutter={7} modal={false}>
            <DropdownMenu.Trigger class="button board-picker">
              <Layers3 size={17} /> <span>Quadros</span> <ChevronDown size={14} />
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content class="floating-menu board-menu" aria-label="Quadros">
                <For each={state()?.boards}>{(item) => (
                  <DropdownMenu.Item class="board-choice" aria-current={board()?.id === item.id ? 'page' : undefined} onSelect={() => chooseBoard(item.id)}>
                    <span class={`status-dot tone-${item.color}`} />
                    <span>{item.name}</span>
                    <Show when={board()?.id === item.id}><Check size={15} /></Show>
                  </DropdownMenu.Item>
                )}</For>
                <Show when={state()?.boards.length}><DropdownMenu.Separator class="board-menu-separator" /></Show>
                <DropdownMenu.Item onSelect={() => open({ type: 'board' })}><Plus size={16} /> Novo quadro</DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu>
          <div class="workspace-actions">
            <ThemeSwitcher />
            <ActionHint label="Atualizar do Git">
              <Tooltip.Trigger as={Button} class="icon-button refresh" disabled={busy()} onClick={() => void refresh()} aria-label="Atualizar do Git"><RefreshCw size={17} classList={{ spinning: busy() }} /></Tooltip.Trigger>
            </ActionHint>
            <Button class="button connection-action" aria-label="Repositório e acesso" title="Repositório e acesso" onClick={() => open({ type: 'settings' })}>
              <GitBranch size={16} />
              <span>{state()?.source.type === 'github' ? 'GitHub App conectada' : 'Git local'}</span>
            </Button>
          </div>
        </header>
        <main class="workspace">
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
              <section class="board-top">
                <div class="title-row">
                  <div class="board-title">
                    <h1>{current().name}</h1>
                    <Show when={current().description}><p>{current().description}</p></Show>
                  </div>
                  <div class="ml-auto flex items-center flex-none gap-2">
                    <DropdownMenu placement="bottom-end" gutter={7} modal={false}>
                      <ActionHint label="Configurações do quadro">
                        <Tooltip.Trigger as={DropdownMenu.Trigger} class="button square" aria-label="Configurações do quadro"><Ellipsis size={19} /></Tooltip.Trigger>
                      </ActionHint>
                      <DropdownMenu.Portal>
                        <DropdownMenu.Content class="floating-menu">
                          <DropdownMenu.Item onSelect={() => open({ type: 'board', board: current() })}>Editar quadro</DropdownMenu.Item>
                          <DropdownMenu.Item class="danger-text" onSelect={() => confirm('Excluir o quadro e todos os seus cartões? O histórico continua no Git.', { type: 'board.delete', board: current().id })}>Excluir quadro</DropdownMenu.Item>
                        </DropdownMenu.Content>
                      </DropdownMenu.Portal>
                    </DropdownMenu>
                    <Button class="button primary" disabled={busy()} onClick={() => open({ type: 'card', board: current(), column: current().columns[0] })}><Plus size={17} /> <span>Nova tarefa</span></Button>
                  </div>
                </div>
                <div class="board-toolbar">
                  <ToggleGroup class="tabs" aria-label="Visualização do quadro" value={view()} onChange={(mode) => {
                    if (mode === 'board' || mode === 'list' || mode === 'history') select(current().id, mode)
                  }}>
                    <ToggleGroup.Item value="board"><Kanban size={16} /> Quadro</ToggleGroup.Item>
                    <ToggleGroup.Item value="list"><List size={17} /> Lista</ToggleGroup.Item>
                    <ToggleGroup.Item value="history"><History size={16} /> Histórico</ToggleGroup.Item>
                  </ToggleGroup>
                  <div class="toolbar-actions">
                    <Show when={view() !== 'history'}>
                      <TextField class="search-box" value={query()} onChange={setQuery}>
                        <Search size={16} aria-hidden="true" />
                        <TextField.Input ref={searchInput} placeholder="Buscar tarefas…" aria-label="Buscar tarefas" />
                        <kbd>Ctrl K</kbd>
                      </TextField>
                    </Show>
                    <Show when={view() === 'board'}>
                      <Button class="button small toolbar-column" aria-label="Adicionar coluna" title="Nova coluna" onClick={() => open({ type: 'column', board: current() })}><Plus size={15} /><span>Nova coluna</span></Button>
                    </Show>
                    <Show when={view() !== 'history'}>
                      <span class="task-total">{visibleCount() === total() ? total() : `${visibleCount()} de ${total()}`} {total() === 1 ? 'tarefa' : 'tarefas'}</span>
                      <Popover placement="bottom-end" gutter={7} open={filters()} onOpenChange={setFilters}>
                        <Popover.Trigger class="button small" classList={{ 'filter-active': Boolean(filterCount()) }}><Settings2 size={15} /> Filtros<Show when={filterCount()}> ({filterCount()})</Show></Popover.Trigger>
                        <Popover.Portal>
                          <Popover.Content class="filter-menu" aria-label="Filtros de tarefas">
                            <SelectField label="Responsável" options={[{ value: '', label: 'Todos' }, ...members().map((name) => ({ value: name, label: name }))]} value={assignee()} onChange={setAssignee} />
                            <SelectField label="Prioridade" options={[{ value: '', label: 'Todas' }, ...priorityOptions]} value={priority()} onChange={setPriority} />
                            <Popover.CloseButton class="text-button" aria-label="Limpar filtros" onClick={() => { setAssignee(''); setPriority('') }}>Limpar filtros</Popover.CloseButton>
                          </Popover.Content>
                        </Popover.Portal>
                      </Popover>
                    </Show>
                  </div>
                </div>
              </section>

              <Show when={view() === 'board'}>
                <Show when={!visibleCount() && (query().trim() || filterCount())}><p class="filtered-empty" role="status">Nenhuma tarefa encontrada.</p></Show>
                <div class="kanban" role="region" aria-label="Quadro Kanban" tabIndex={0}>
                  <For each={current().columns}>{(column, index) => (
                    <section class="column" classList={{ 'drop-column': hover() === column.id }}
                      aria-label={column.name} onDragOver={(e) => accepting(e, column.id)} onDrop={(e) => drop(e, column.id)}>
                      <div class="column-head">
                        <span class={`status-dot tone-${column.color}`} />
                        <h2>{column.name}</h2><Badge class="column-count">{column.cards.filter(matches).length}</Badge>
                        <div class="ml-auto flex items-center">
                          <DropdownMenu placement="bottom-end" gutter={7} modal={false}>
                            <ActionHint label={`Opções da coluna ${column.name}`}>
                              <Tooltip.Trigger as={DropdownMenu.Trigger} class="icon-button h-8 w-7.5" aria-label={`Opções da coluna ${column.name}`}><Ellipsis size={17} /></Tooltip.Trigger>
                            </ActionHint>
                            <DropdownMenu.Portal>
                              <DropdownMenu.Content class="floating-menu">
                                <DropdownMenu.Item onSelect={() => open({ type: 'column', board: current(), column })}>Editar coluna</DropdownMenu.Item>
                                <DropdownMenu.Item disabled={index() === 0 || busy()} onSelect={() => void apply({ type: 'column.shift', board: current().id, column: column.id, delta: -1 })}><ArrowLeft size={14} /> Mover à esquerda</DropdownMenu.Item>
                                <DropdownMenu.Item disabled={index() === current().columns.length - 1 || busy()} onSelect={() => void apply({ type: 'column.shift', board: current().id, column: column.id, delta: 1 })}><ArrowRight size={14} /> Mover à direita</DropdownMenu.Item>
                                <DropdownMenu.Item class="danger-text" disabled={Boolean(column.cards.length) || current().columns.length === 1} onSelect={() => confirm('Excluir esta coluna vazia?', { type: 'column.delete', board: current().id, column: column.id })}>Excluir coluna</DropdownMenu.Item>
                              </DropdownMenu.Content>
                            </DropdownMenu.Portal>
                          </DropdownMenu>
                        </div>
                      </div>
                      <div class="grid gap-2">
                        <For each={column.cards.filter(matches)}>{(card) => (
                          <div class="card-slot" classList={{ 'drop-before': hover() === card.id, dragging: drag()?.card === card.id }}
                            onDragOver={(e) => accepting(e, card.id)} onDrop={(e) => drop(e, column.id, card.id)}>
                            <Button class="task-card" draggable={!busy()} onDragStart={(event) => {
                              if (event.dataTransfer) { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', card.id) }
                              setDrag({ card: card.id, column: column.id })
                            }} onDragEnd={() => { setDrag(undefined); setHover('') }}
                              onClick={() => open({ type: 'card', board: current(), column, card })}>
                              <span class="w-full flex items-start gap-[5px]">
                                <span class="min-w-0 text-[14px] font-[650] leading-[1.35] wrap-anywhere">{card.title}</span>
                                <GripVertical class="drag-handle" size={15} aria-hidden="true" />
                              </span>
                              <Show when={card.tag}><Badge class={`tag tone-${tagColor(card.tag)}`}><span class="w-[5px] h-[5px] self-center flex-none bg-(--tone)" />{card.tag}</Badge></Show>
                              <Show when={card.due || card.priority !== 'none' || card.assignee}>
                                <span class="task-meta">
                                  <Show when={card.due}><span class="due"><CalendarDays size={13} />{shortDate(card.due)}</span></Show>
                                  <Show when={card.priority !== 'none'}><span class={`priority priority-${card.priority}`} title={priorityNames[card.priority]}><Flag size={13} /> {priorityNames[card.priority]}</span></Show>
                                  <Show when={card.assignee}><Avatar name={card.assignee} /></Show>
                                </span>
                              </Show>
                            </Button>
                          </div>
                        )}</For>
                      </div>
                      <Button class="add-card" aria-label={`Adicionar tarefa em ${column.name}`} onClick={() => open({ type: 'card', board: current(), column })}><Plus size={15} /> Adicionar tarefa</Button>
                    </section>
                  )}</For>
                </div>
              </Show>
              <Show when={view() === 'list'}>
                <div class="secondary-view">
                  <Show when={visibleCount()} fallback={<p class="text-muted p-4.5 text-[14px]">Nenhuma tarefa encontrada.</p>}>
                    <table class="task-table">
                      <thead><tr><th>Tarefa</th><th>Coluna</th><th>Responsável</th><th>Prazo</th><th>Prioridade</th></tr></thead>
                      <tbody><For each={current().columns}>{(column) => <For each={column.cards.filter(matches)}>{(card) => (
                        <tr><td><Button class="text-button text-left" onClick={() => open({ type: 'card', board: current(), column, card })}>{card.title}</Button></td>
                          <td><span class="inline-flex items-center gap-[7px] whitespace-nowrap"><span class={`status-dot tone-${column.color}`} />{column.name}</span></td>
                          <td>{card.assignee || '—'}</td><td>{shortDate(card.due) || '—'}</td><td>{priorityNames[card.priority]}</td></tr>
                      )}</For>}</For></tbody>
                    </table>
                  </Show>
                </div>
              </Show>
              <Show when={view() === 'history'}>
                <div class="secondary-view">
                  <div class="history-heading"><h2>Alterações no repositório</h2><span><GitBranch size={15} /> {state()?.source.branch}</span></div>
                  <For each={state()?.commits} fallback={<p class="text-muted p-4.5 text-[14px]">Nenhuma alteração registrada.</p>}>{(commit) => (
                    <div class="commit"><History size={17} /><div><strong>{commit.subject}</strong><span>{shortDate(commit.date)}</span></div><code>{commit.hash.slice(0, 7)}</code></div>
                  )}</For>
                </div>
              </Show>
            </>
          )}</Show>
        </main>
      </div>

      <Show when={modal()} keyed>{(editor) => (
        editor.type === 'card' ? (
          <CardEditor editor={editor} busy={busy()} close={() => setModal(undefined)} save={apply} remove={confirm} error={alert()} />
        ) : (
          <Dialog destructive={editor.type === 'confirm'} title={modalTitle(editor)} close={() => setModal(undefined)} busy={busy()}>
            <Show when={alert()}><Alert as="p" class="flash-error">{alert()}</Alert></Show>
            {editor.type === 'board' && <BoardForm editor={editor} busy={busy()} close={() => setModal(undefined)} save={apply} />}
            {editor.type === 'column' && <ColumnForm editor={editor} busy={busy()} close={() => setModal(undefined)} save={apply} />}
            {editor.type === 'confirm' && <><AlertDialogDescription class="dialog-description">{editor.message}</AlertDialogDescription><div class="form-actions"><DialogCloseButton class="button" aria-label="Cancelar" disabled={busy()} autofocus>Cancelar</DialogCloseButton><Button class="button destructive" disabled={busy()} onClick={() => void apply(editor.command)}>Excluir</Button></div></>}
            {editor.type === 'settings' && (
              <div class="settings-body">
                <div class="connection"><div class="grid place-items-center bg-recess p-[7px]"><GitFork size={22} /></div><div><strong>{state()?.source.name ?? 'Repositório'}</strong><span><GitBranch size={14} /> {state()?.source.branch ?? '—'}</span></div></div>
                <p>Os quadros e cartões são arquivos Markdown. Cada alteração fica registrada em um commit.</p>
                <Show when={state()?.source.url} fallback={<div class="settings-note"><CircleHelp size={18} /><span>O modo local usa um repositório Git nesta máquina. Para conectar o GitHub, configure o repositório e a branch no servidor.</span></div>}>{(url) => <Link class="button" href={url()} target="_blank" rel="noreferrer"><GitFork size={16} /> Abrir repositório</Link>}</Show>
                <div class="form-actions"><Button class="button" onClick={() => setModal(undefined)}>Fechar</Button><Button class="button" disabled={busy()} onClick={async () => { const result = await signOut(); if (result.locked) { setModal(undefined); setData(result) } else notify('Acesso local sem chave') }}>Sair</Button><Button class="button primary" disabled={busy()} onClick={() => void refresh()}><RefreshCw size={15} /> Atualizar</Button></div>
              </div>
            )}
          </Dialog>
        )
      )}</Show>
      <Toast.Region aria-label="Notificações" duration={3600} limit={1}><Toast.List class="toast-list" /></Toast.Region>
    </Show>
  )
}

function Brand() {
  return (
    <div class="brand">
      <span>notegit</span>
      <span class="brand-logo"><img src="/cloudco-logo.png" width="1334" height="254" alt="CloudCo" /></span>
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
  return (
    <ToggleGroup class="theme-switch" aria-label="Tema da interface" value={theme() ?? null} onChange={(value) => {
      if (value === 'light' || value === 'dark') choose(value)
    }}>
      <ActionHint label="Tema claro"><Tooltip.Trigger as={ToggleGroup.Item} value="light" class="icon-button" aria-label="Tema claro"><Sun size={17} /></Tooltip.Trigger></ActionHint>
      <ActionHint label="Tema escuro"><Tooltip.Trigger as={ToggleGroup.Item} value="dark" class="icon-button" aria-label="Tema escuro"><Moon size={16} /></Tooltip.Trigger></ActionHint>
    </ToggleGroup>
  )
}

function Avatar(props: { name: string }) {
  return (
    <Image as="span" class={`avatar tone-${personColor(props.name)}`} title={props.name} aria-label={props.name}>
      <Image.Fallback>{initials(props.name)}</Image.Fallback>
    </Image>
  )
}

function modalTitle(modal: Exclude<Modal, { type: 'card' }>) {
  switch (modal.type) {
    case 'board': return modal.board ? 'Editar quadro' : 'Novo quadro'
    case 'column': return modal.column ? 'Editar coluna' : 'Nova coluna'
    case 'confirm': return 'Confirmar exclusão'
    case 'settings': return 'Repositório'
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
          onCloseAutoFocus={() => { if (opener instanceof HTMLElement && opener.isConnected) opener.focus() }}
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
  return <main class="access">
    <header class="access-header"><Brand /><ThemeSwitcher /></header>
    <div class="access-card">
    <h1>Entrar no espaço de trabalho</h1>
    <form onSubmit={async (event) => {
      event.preventDefault()
      setBusy(true)
      try {
        const result = await signIn({ data: String(new FormData(event.currentTarget).get('key')) })
        if (result.locked) setError(result.error)
        else props.onUnlock(result)
      } catch { setError('Não foi possível entrar. Tente novamente.') }
      finally { setBusy(false) }
    }}>
      <TextField class="form-field" name="key" required>
        <TextField.Label>Chave de acesso</TextField.Label>
        <TextField.Input type="password" autocomplete="current-password" maxlength="512" />
      </TextField>
      <Show when={error()}><Alert as="p" class="flash-error">{error()}</Alert></Show>
      <Button class="button primary" type="submit" disabled={busy()}>Entrar <ArrowRight size={17} /></Button>
    </form>
    </div>
  </main>
}

type FormProps = { busy: boolean; close: () => void; save: (command: Command) => Promise<Snapshot | undefined> }
const value = (form: FormData, name: string) => String(form.get(name) ?? '')

type SelectOption = { value: string; label: string }

function SelectField(props: {
  label: string
  name?: string
  options: SelectOption[]
  value: string
  onChange: (value: string) => void
  insideDialog?: boolean
  labelledBy?: string
  valuePrefix?: JSX.Element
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
          <Select.ItemLabel>{item.item.rawValue.label}</Select.ItemLabel>
          <Select.ItemIndicator><Check size={14} /></Select.ItemIndicator>
        </Select.Item>
      )}
    >
      <Show when={!props.labelledBy}><Select.Label>{props.label}</Select.Label></Show>
      <Show when={props.name}><Select.HiddenSelect /></Show>
      <Select.Trigger class="select-trigger" aria-labelledby={props.labelledBy}>
        <Select.Value<SelectOption>>{(state) => (
          <>{props.valuePrefix}{state.selectedOption()?.label}</>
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
  return <form onSubmit={(event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const fields = { board: board.id, name: value(form, 'name'), color: value(form, 'color') as Color }
    void props.save(column ? { type: 'column.edit', column: column.id, ...fields } : { type: 'column.create', ...fields })
  }}>
    <TextField class="form-field" name="name" defaultValue={column?.name ?? ''} required>
      <TextField.Label>Nome</TextField.Label><TextField.Input placeholder="Ex.: Em validação" maxlength="100" autofocus />
    </TextField>
    <ColorField value={column?.color ?? 'violet'} />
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

function CardEditor(props: FormProps & {
  editor: Extract<Modal, { type: 'card' }>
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
  const columnOptions = board.columns.map(({ id, name }) => ({ value: id, label: name }))
  const selectedColumn = createMemo(() => board.columns.find((item) => item.id === details.column))
  const columnMarker = () => (
    <Show when={selectedColumn()}>{(item) => <span class={`status-dot tone-${item().color}`} aria-hidden="true" />}</Show>
  )
  const index = createMemo(() => sourceColumn().cards.findIndex(({ id }) => id === card?.id))
  const move = (before?: string) => {
    const column = sourceColumn().id
    if (card) void props.save({ type: 'card.move', board: board.id, column, card: card.id, destination: column, before })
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
          <ToggleGroup.Item value="edit">Editar</ToggleGroup.Item>
          <ToggleGroup.Item value="preview" ref={visualizeButton}>Visualizar</ToggleGroup.Item>
        </ToggleGroup>
      }
    >
      <form id={formId} class="task-editor-form" onSubmit={submit}>
        <Show when={props.error}><Alert as="p" class="flash-error">{props.error}</Alert></Show>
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
                <Show when={description().trim()} fallback={<p class="text-muted">Nenhuma descrição para visualizar.</p>}>
                  <div innerHTML={micromark(description(), markdownOptions)} />
                </Show>
              </div>
            </Show>
          </TextField>
          <div id={detailsId} class="task-editor-details">
            <h3>Detalhes</h3>
            <dl class="task-editor-metadata">
              <TaskDetail label="Coluna" icon={<Kanban size={16} aria-hidden="true" />} preview={preview()}
                value={<>{columnMarker()}<span>{selectedColumn()?.name}</span></>}
                edit={(labelId) => (
                  <SelectField insideDialog label="Coluna" labelledBy={labelId} name="column" options={columnOptions}
                    value={details.column} valuePrefix={columnMarker()} onChange={(value) => setDetails('column', value)} />
                )}
              />
              <TaskDetail label="Prioridade" icon={<Flag size={16} aria-hidden="true" />} preview={preview()}
                empty={details.priority === 'none'} value={<span class={`priority-${details.priority}`}>{priorityNames[details.priority]}</span>}
                edit={(labelId) => (
                  <SelectField insideDialog label="Prioridade" labelledBy={labelId} name="priority" options={priorityOptions}
                    value={details.priority} onChange={(value) => setDetails('priority', value as Draft['priority'])} />
                )}
              />
              <TaskDetail label="Responsável" icon={<UserRound size={16} aria-hidden="true" />} preview={preview()}
                empty={!details.assignee.trim()} value={details.assignee.trim() || 'Sem responsável'} edit={(labelId) => (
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
                empty={!details.tag.trim()} value={details.tag.trim() || 'Sem etiqueta'} edit={(labelId) => (
                <TextField class="form-field" name="tag" value={details.tag} onChange={(value) => setDetails('tag', value)}>
                  <TextField.Input aria-labelledby={labelId} maxlength="32" placeholder="Sem etiqueta" />
                </TextField>
              )} />
            </dl>
          </div>
          <Show when={!preview()}>
            <footer class="task-editor-footer">
              <Submit {...props} label={card ? 'Salvar tarefa' : 'Criar tarefa'}>
                <Show when={card}>{(item) => <div class="editor-actions">
                  <ActionHint label="Excluir tarefa" insideDialog>
                    <Tooltip.Trigger as={Button} class="icon-button danger-text" aria-label="Excluir tarefa" disabled={props.busy} onClick={() => props.remove('Excluir esta tarefa?', { type: 'card.delete', board: board.id, column: sourceColumn().id, card: item().id })}><Trash2 size={17} /></Tooltip.Trigger>
                  </ActionHint>
                  <ActionHint label="Subir tarefa" insideDialog>
                    <Tooltip.Trigger as={Button} class="icon-button" aria-label="Subir tarefa" disabled={props.busy || index() < 1} onClick={() => move(sourceColumn().cards[index() - 1]?.id)}><ArrowUp size={17} /></Tooltip.Trigger>
                  </ActionHint>
                  <ActionHint label="Descer tarefa" insideDialog>
                    <Tooltip.Trigger as={Button} class="icon-button" aria-label="Descer tarefa" disabled={props.busy || index() >= sourceColumn().cards.length - 1} onClick={() => move(sourceColumn().cards[index() + 2]?.id)}><ArrowDown size={17} /></Tooltip.Trigger>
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
