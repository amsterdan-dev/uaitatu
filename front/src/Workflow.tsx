import { createSignal, For, Show } from 'solid-js'
import type { Automation, Board, Card, Command } from './model'

type Props = { board: Board; busy: boolean; save: (command: Command) => unknown }
const reasons: Record<string, string> = {
  completed: 'Concluída', cancelled: 'Cancelada', duplicate: 'Duplicada', unplanned: 'Não planejada',
}
const defaults: Automation = {
  progress: 'em-andamento', review: 'em-revisao', approved: 'aguardando-merge', reopen: '',
  enabled: true, assign: true, collaborate: true, close: true, blockDependencies: false,
}
const events = {
  branch: 'Branch criada', draft: 'PR em rascunho', ready: 'Pronto para revisão', changes: 'Alterações solicitadas',
  approved: 'PRs aprovados', closed: 'Fechado sem merge', unchecked: 'Merge sem marcação',
}

export function BoardFlow(props: Props) {
  const rules = props.board.flow?.rules ?? defaults
  return <form class="flow" onSubmit={event => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const get = (key: string) => String(form.get(key) ?? '')
    void props.save({ type: 'flow.set', board: props.board.id, automation: {
      enabled: form.has('enabled'), close: form.has('close'), blockDependencies: form.has('blockDependencies'),
      assign: form.has('assign'), collaborate: form.has('collaborate'), progress: get('progress'), review: get('review'),
      approved: get('approved'), reopen: get('reopen'), protectClose: form.getAll('protectClose').map(String),
      destinations: Object.fromEntries(Object.keys(events).map(key => [key, get('to-' + key)]).filter(([, value]) => value)),
      protectMove: form.getAll('protectMove').map(String), disabled: Object.keys(events).filter(key => !form.has('event-' + key)),
    } })
  }}>
    <p>As regras do GitHub exigem um projeto vinculado e o processamento de eventos no servidor.</p>
    <For each={Object.entries({ enabled: 'Ativar automações', assign: 'Atribuir ao criar branch', collaborate: 'Adicionar autor do PR como colaborador',
      close: 'Encerrar no merge com marcação', blockDependencies: 'Exigir dependências concluídas também no encerramento manual' })}>
      {([key, label]) => <label><input type="checkbox" name={key} checked={Boolean(rules[key as keyof Automation])} /> {label}</label>}
    </For>
    <fieldset><legend>Colunas de destino</legend>
      <For each={['progress', 'review', 'approved', 'reopen'] as const}>{key =>
        <label>{{ progress: 'Em andamento', review: 'Em revisão', approved: 'Aguardando merge', reopen: 'Ao reabrir' }[key]}
          <select name={key}>
            <option value="">{key === 'reopen' ? 'Escolher ao reabrir' : 'Manter na coluna atual'}</option>
            <For each={props.board.columns}>{column => <option value={column.id} selected={rules[key] === column.id}>{column.name}</option>}</For>
          </select>
        </label>}
      </For>
    </fieldset>
    <fieldset><legend>Eventos que movimentam tarefas</legend>
      <For each={Object.entries(events)}>{([key, label]) =>
        <div>
          <label><input type="checkbox" name={'event-' + key} checked={!rules.disabled?.includes(key)} /> {label}</label>
          <select aria-label={'Destino para ' + label} name={'to-' + key}>
            <option value="">Usar destino da etapa</option>
            <For each={props.board.columns}>{c => <option value={c.id} selected={rules.destinations?.[key] === c.id}>{c.name}</option>}</For>
          </select>
        </div>}
      </For>
    </fieldset>
    <For each={props.board.columns}>{column =>
      <fieldset><legend>{column.name}</legend>
        <label><input type="checkbox" name="protectMove" value={column.id} checked={rules.protectMove?.includes(column.id)} /> Impedir movimentos automáticos</label>
        <label><input type="checkbox" name="protectClose" value={column.id} checked={rules.protectClose?.includes(column.id)} /> Impedir encerramento automático</label>
      </fieldset>}
    </For>
    <button class="button primary" disabled={props.busy}>Salvar regras</button>
  </form>
}

export function Closed(props: Props & { readOnly: boolean }) {
  const [query, setQuery] = createSignal('')
  return <div class="flow">
    <label>Buscar por referência ou título<input type="search" onInput={e => setQuery(e.currentTarget.value.toLowerCase())} /></label>
    <For each={props.board.flow?.closed.filter(c => (c.reference + ' ' + c.title).toLowerCase().includes(query()))} fallback={<p>Nenhuma tarefa encontrada.</p>}>{item => {
      const preferred = props.board.flow?.rules.reopen || item.column
      const [column, setColumn] = createSignal(props.board.columns.some(c => c.id === preferred) ? preferred : '')
      return <fieldset><legend>{item.reference} · {item.title}</legend>
        <p>{reasons[item.reason]} {item.original} · {new Date(item.at).toLocaleDateString('pt-BR')}</p>
        <p>{item.assignee || 'Sem responsável'} · Revisão {item.revision.slice(0, 8)}</p>
        <Show when={!props.readOnly}>
          <label>Reabrir em<select onChange={e => setColumn(e.currentTarget.value)}>
            <option value="">Escolha a coluna</option>
            <For each={props.board.columns}>{c => <option value={c.id} selected={column() === c.id}>{c.name}</option>}</For>
          </select></label>
          <button class="button" disabled={props.busy || !column()} onClick={() => props.save({
            type: 'card.reopen', board: props.board.id, card: item.id, destination: column(),
          })}>Reabrir {item.reference}</button>
        </Show>
      </fieldset>
    }}</For>
  </div>
}

export function TaskFlow(props: Props & { boards: Board[]; card: Card; column: string; readOnly: boolean }) {
  const ref = props.card.reference!
  const flow = props.board.flow
  const [reason, setReason] = createSignal('completed')
  const [original, setOriginal] = createSignal('')
  const [list, setList] = createSignal(flow?.dependencies[ref]?.join(' ') ?? '')
  const command = () => ({ board: props.board.id, column: props.column, card: props.card.id })
  const incoming = () => props.boards.flatMap(b => Object.entries(b.flow?.dependencies ?? {}).filter(([, deps]) => deps.includes(ref)).map(([key]) => key))
  const closed = (key: string) => props.boards.flatMap(b => b.flow?.closed ?? []).find(c => c.reference === key)
  return <div class="flow">
    <Show when={flow?.notices[ref]}>{notice => <div class="flow-note">
      <p>{notice()}</p>
      <Show when={!props.readOnly}><button type="button" class="button" disabled={props.busy}
        onClick={() => props.save({ type: 'card.ignore', ...command() })}>Ignorar aviso</button></Show>
    </div>}</Show>
    <Show when={flow?.collaborators[ref]?.length}><p>Colaboração de {flow?.collaborators[ref].join(', ')}</p></Show>
    <Show when={incoming().length}><p>Bloqueia {incoming().join(', ')}</p></Show>
    <For each={flow?.dependencies[ref]}>{key => <p>Depende de {key} · {reasons[closed(key)?.reason ?? ''] ?? 'Aberta'}</p>}</For>
    <Show when={!props.readOnly}>
      <details><summary>Dependências</summary>
        <label>Referências separadas por espaço<input type="text" value={list()} onInput={e => setList(e.currentTarget.value)} /></label>
        <button type="button" class="button" disabled={props.busy} onClick={() => props.save({
          type: 'card.dependencies', ...command(), dependencies: list().split(/[,\s]+/).filter(Boolean),
        })}>Salvar dependências</button>
      </details>
      <details><summary>Encerrar tarefa</summary>
        <label>Motivo<select onChange={e => setReason(e.currentTarget.value)}>
          <For each={Object.entries(reasons)}>{([value, label]) => <option value={value}>{label}</option>}</For>
        </select></label>
        <Show when={reason() === 'duplicate'}><label>Referência original<input type="text" onInput={e => setOriginal(e.currentTarget.value.trim())} /></label></Show>
        <p>O arquivo sai do quadro. Você pode reabrir a tarefa pelo histórico de encerradas.</p>
        <button type="button" class="button" disabled={props.busy || reason() === 'duplicate' && !original()}
          onClick={() => props.save({ type: 'card.close', ...command(), reason: reason(), original: reason() === 'duplicate' ? original() : undefined })}>Confirmar encerramento</button>
      </details>
    </Show>
  </div>
}
