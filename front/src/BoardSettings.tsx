import { batch, For, Index, Show, createSignal } from 'solid-js'
import { createStore, unwrap } from 'solid-js/store'
import { Plus, Table2, Trash2 } from 'lucide-solid'
import { featuresOf, type Board, type BoardFeatures, type Card, type CardTable, type Column, type Command } from './model'

type Form = { board: Board; busy: boolean; close: () => void; save: (command: Command) => unknown }

function Actions(props: Pick<Form, 'busy' | 'close'> & { label: string; invalid?: boolean }) {
  return <div class="form-actions">
    <button type="button" class="button" disabled={props.busy} onClick={props.close}>Cancelar</button>
    <button type="submit" class="button primary" disabled={props.busy || props.invalid}>{props.label}</button>
  </div>
}

export function BoardSettings(props: Form) {
  const [options, setOptions] = createStore({ ...featuresOf(props.board) })
  const invalid = () => !options.tasks && !options.tables
  function choice(key: keyof BoardFeatures, label: string) {
    return <label class="feature-choice">
      <input type="checkbox" checked={options[key]} onChange={event => setOptions(key, event.currentTarget.checked)} />
      {label}
    </label>
  }
  return <form class="board-settings" onSubmit={event => {
    event.preventDefault()
    if (!invalid()) void props.save({ type: 'board.configure', board: props.board.id, features: { ...options } })
  }}>
    <fieldset disabled={props.busy}>
      <legend>Cartões que você pode criar</legend>
      <div class="choice-grid">{choice('tasks', 'Tarefas')}{choice('tables', 'Tabelas')}</div>
      <Show when={invalid()}><p role="alert" class="danger-text">Escolha pelo menos um tipo de cartão.</p></Show>
      <p>Você pode continuar abrindo e editando os cartões existentes.</p>
    </fieldset>
    <fieldset disabled={props.busy}>
      <legend>Campos das tarefas</legend>
      <div class="choice-grid">
        {choice('description', 'Descrição')}{choice('assignee', 'Responsável')}
        {choice('priority', 'Prioridade')}{choice('due', 'Prazo')}{choice('tag', 'Etiqueta')}
      </div>
      <p>Os valores dos campos ocultos ficam guardados.</p>
    </fieldset>
    <fieldset disabled={props.busy}>
      <legend>Outros recursos</legend>
      {choice('totals', 'Totais em reais por tabela e coluna')}
      {choice('advanced', 'Fluxo avançado de tarefas')}
      <p>Exibe identificadores, dependências e encerramento. Desativar pausa as automações do GitHub neste quadro.</p>
    </fieldset>
    <Actions {...props} label="Salvar configurações" invalid={invalid()} />
  </form>
}

export function CopyBoard(props: Form) {
  const [name, setName] = createSignal(('Cópia de ' + props.board.name).slice(0, 100))
  const [include, setInclude] = createSignal(false)
  return <form class="board-settings" onSubmit={event => {
    event.preventDefault()
    void props.save({ type: 'board.copy', board: props.board.id, name: name().trim(), includeCards: include() })
  }}>
    <label class="form-field">Nome da cópia
      <input required autofocus maxlength="100" value={name()} onInput={event => setName(event.currentTarget.value)} />
    </label>
    <p>A cópia terá a mesma descrição, cor, colunas, configurações e regras deste quadro.</p>
    <div>
      <label class="feature-choice"><input type="checkbox" checked={include()} onChange={event => setInclude(event.currentTarget.checked)} />Incluir cartões ativos</label>
      <p>Os cartões recebem novos identificadores. Tarefas encerradas, dependências e histórico de automações ficam na origem.</p>
    </div>
    <Actions {...props} label="Copiar quadro" invalid={!name().trim()} />
  </form>
}

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const decimal = (value: string) => value.trim().replace(',', '.')
function cents(value: string) {
  if (!value) return 0
  if (!/^-?\d{1,9}(\.\d{1,2})?$/.test(decimal(value))) return Number.NaN
  const [whole, fraction = ''] = decimal(value).split('.')
  return Number(whole) * 100 + (whole.startsWith('-') ? -1 : 1) * Number(fraction.padEnd(2, '0'))
}
function total(table: CardTable) {
  const index = table.fields.findIndex(field => field.sum)
  if (index < 0) return undefined
  return table.rows.reduce((sum, row) => sum + cents(row[index]), 0)
}
export function columnTotal(cards: Card[]) {
  const sums = cards.flatMap(card => card.table ? [total(card.table)] : []).filter(value => value !== undefined)
  if (sums.length) return reais.format(sums.reduce((sum, value) => sum + value, 0) / 100)
}

type FieldType = CardTable['fields'][number]['type']
const fieldTypes: Record<FieldType, string> = {
  text: 'Texto', number: 'Número', money: 'Reais (R$)', date: 'Data', check: 'Marcação',
}
function display(value: string, type: FieldType) {
  if (type === 'check') return value === 'true' ? 'Sim' : 'Não'
  if (!value) return '—'
  if (type === 'money') return reais.format(cents(value) / 100)
  if (type === 'number') return value.replace('.', ',')
  if (type === 'date') return value.split('-').reverse().join('/')
  return value
}

export function TablePreview(props: { table: CardTable; totals: boolean }) {
  const fields = () => props.table.fields.slice(0, 3)
  return <span class="table-preview">
    <span class="table-summary"><Table2 size={15} aria-hidden="true" /> Tabela · {props.table.rows.length} {props.table.rows.length === 1 ? 'linha' : 'linhas'}
      <Show when={props.totals && total(props.table) !== undefined}><strong>{reais.format(total(props.table)! / 100)}</strong></Show>
    </span>
    <span class="mini-grid" style={{ 'grid-template-columns': `repeat(${fields().length}, minmax(0, 1fr))` }}>
      <For each={fields()}>{field => <strong>{field.name}</strong>}</For>
      <For each={props.table.rows.slice(0, 3)}>{row => <For each={fields()}>{(field, i) =>
        <span>{display(row[i()], field.type)}</span>
      }</For>}</For>
    </span>
  </span>
}

export function TableEditor(props: Form & {
  column: Column; card?: Card; readOnly: boolean; remove: (message: string, command: Command) => void
}) {
  const { board, card, column } = props
  const requestId = crypto.randomUUID()
  const [title, setTitle] = createSignal(card?.title ?? '')
  const [destination, setDestination] = createSignal(column.id)
  const [error, setError] = createSignal('')
  const [data, setData] = createStore<CardTable>(card?.table
    ? { fields: card.table.fields.map(field => ({ ...field })), rows: card.table.rows.map(row => [...row]) }
    : { fields: [{ name: 'Item', type: 'text', sum: false }], rows: [['']] })
  const totals = featuresOf(board).totals
  function addField() {
    setData('rows', data.rows.map(row => [...row, '']))
    setData('fields', data.fields.length, { name: '', type: 'text', sum: false })
  }
  function removeField(index: number) {
    if (data.rows.some(row => row[index]) && !window.confirm('Remover o campo e seus valores? A mudança só será gravada ao salvar.')) return
    batch(() => {
      setData('fields', data.fields.filter((_, i) => i !== index))
      setData('rows', data.rows.map(row => row.filter((_, i) => i !== index)))
    })
  }
  function changeType(index: number, type: FieldType) {
    const previous = data.fields[index]
    setData('fields', index, { type, sum: type === 'money' && (previous.sum || !data.fields.some(f => f.sum)) })
  }
  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (props.busy || props.readOnly) return
    const table = structuredClone(unwrap(data))
    for (const field of table.fields) field.name = field.name.trim()
    if (table.fields.some(field => !field.name) || new Set(table.fields.map(field => field.name.toLowerCase())).size !== table.fields.length)
      return setError('Dê um nome diferente a cada campo.')
    if (table.rows.flat().join('').length > 18000)
      return setError('Reduza o conteúdo da tabela a 18.000 caracteres.')
    for (const [r, row] of table.rows.entries()) {
      for (const [i, field] of table.fields.entries()) {
        if (field.type !== 'money' && field.type !== 'number') continue
        row[i] = decimal(row[i])
        const pattern = field.type === 'money' ? /^-?\d{1,9}(\.\d{1,2})?$/ : /^-?\d{1,9}(\.\d{1,6})?$/
        if (row[i] && !pattern.test(row[i])) return setError(`Confira ${field.name} na linha ${r + 1}. Use vírgula para decimais e até ${field.type === 'money' ? 2 : 6} casas.`)
      }
    }
    setError('')
    const fields = { board: board.id, title: title().trim(), table, description: '', priority: 'none' as const, tag: '', assignee: '', due: '' }
    void props.save(card
      ? { ...fields, type: 'card.edit', column: column.id, card: card.id, destination: destination() }
      : { ...fields, type: 'card.create', column: destination(), requestId })
  }
  return <form class="table-editor" onSubmit={submit}>
    <fieldset disabled={props.busy || props.readOnly}>
      <div class="sheet-title">
        <label class="form-field">Título da tabela
          <input autofocus required maxlength="100" value={title()} onInput={e => setTitle(e.currentTarget.value)} />
        </label>
        <label class="form-field">Coluna
          <select value={destination()} onChange={e => setDestination(e.currentTarget.value)}>
            <For each={board.columns}>{item => <option value={item.id} selected={destination() === item.id}>{item.name}</option>}</For>
          </select>
        </label>
      </div>
      <div class="sheet-scroll" tabindex="0" role="region" aria-label="Conteúdo da tabela">
        <table aria-label="Campos e linhas">
          <thead><tr>
            <Index each={data.fields}>{(field, i) => <th scope="col">
              <div class="sheet-field">
                <input required aria-label={`Nome do campo ${i + 1}`} maxlength="40" placeholder="Nome do campo"
                  value={field().name} onInput={e => setData('fields', i, 'name', e.currentTarget.value)} />
                <Show when={!props.readOnly && data.fields.length > 1}>
                  <button type="button" class="icon-button danger-text" aria-label={`Remover campo ${i + 1}`} onClick={() => removeField(i)}><Trash2 size={15} /></button>
                </Show>
              </div>
              <select aria-label={`Tipo do campo ${i + 1}`} value={field().type}
                disabled={data.rows.some(row => Boolean(row[i]))}
                onChange={e => changeType(i, e.currentTarget.value as FieldType)}>
                <For each={Object.entries(fieldTypes)}>{([value, name]) =>
                  <option value={value} selected={field().type === value}>{name}</option>
                }</For>
              </select>
              <Show when={totals && field().type === 'money'}>
                <label class="feature-choice"><input type="checkbox" checked={field().sum}
                  onChange={event => {
                    const selected = event.currentTarget.checked
                    setData('fields', data.fields.map((f, j) => ({ ...f, sum: selected && j === i })))
                  }} />Somar valores</label>
              </Show>
            </th>}</Index>
            <Show when={!props.readOnly}><th scope="col" aria-label="Ações"><span class="sr-only">Ações</span></th></Show>
          </tr></thead>
          <tbody><Index each={data.rows}>{(row, r) => <tr>
            <Index each={data.fields}>{(field, i) => {
              const label = () => `${field().name || 'Campo ' + (i + 1)}, linha ${r + 1}`
              return <td><Show when={field().type === 'check'} fallback={
                <input aria-label={label()} type={field().type === 'date' ? 'date' : 'text'}
                  inputmode={['number','money'].includes(field().type) ? 'decimal' : 'text'} maxlength="240"
                  value={row()[i] ?? ''} onInput={e => setData('rows', r, i, e.currentTarget.value)} />
              }>
                <input type="checkbox" aria-label={label()} checked={row()[i] === 'true'}
                  onChange={e => setData('rows', r, i, String(e.currentTarget.checked))} />
              </Show></td>
            }}</Index>
            <Show when={!props.readOnly}><td>
              <button type="button" class="icon-button danger-text" aria-label={`Remover linha ${r + 1}`}
                onClick={() => setData('rows', data.rows.filter((_, i) => i !== r))}><Trash2 size={16} /></button>
            </td></Show>
          </tr>}</Index></tbody>
        </table>
      </div>
      <div class="sheet-tools">
        <Show when={!props.readOnly}>
          <button type="button" class="button" disabled={data.rows.length >= 100}
            onClick={() => setData('rows', data.rows.length, data.fields.map(() => ''))}><Plus size={15} />Adicionar linha</button>
          <button type="button" class="button" disabled={data.fields.length >= 8} onClick={addField}><Plus size={15} />Adicionar campo</button>
        </Show>
        <Show when={totals && total(data) !== undefined && Number.isFinite(total(data))}>
          <strong>Total {reais.format(total(data)! / 100)}</strong>
        </Show>
      </div>
      <Show when={!props.readOnly}><p>Até 8 campos e 100 linhas. Escolha o tipo de cada campo antes de preenchê-lo.</p></Show>
    </fieldset>
    <Show when={error()}><p role="alert" class="flash-error">{error()}</p></Show>
    <Show when={!props.readOnly}>
      <div class="sheet-footer">
        <Show when={card}>{item =>
          <button type="button" class="text-button danger-text" disabled={props.busy}
            onClick={() => props.remove('Excluir esta tabela?', { type: 'card.delete', board: board.id, column: column.id, card: item().id })}>Excluir tabela</button>
        }</Show>
        <Actions {...props} label={card ? 'Salvar tabela' : 'Criar tabela'} invalid={!title().trim()} />
      </div>
    </Show>
  </form>
}
