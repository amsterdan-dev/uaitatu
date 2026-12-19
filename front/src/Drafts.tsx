import { createEffect, createSignal, onCleanup, Show } from 'solid-js'
import { z } from 'zod'
import { cardFields, id, type Draft, type WorkspaceSelection } from './model'
import { readIndividual } from './server/functions'

const stored = cardFields.extend({
  title: z.string().max(100), column: id, revision: z.string().regex(/^[a-f0-9]{40}$/),
})
type Copy = z.infer<typeof stored>
export type LocalEdit = Draft & { column: string }

export function Drafts(props: {
  target: WorkspaceSelection; owner: string; board: string; card: string; revision: string
  edit: LocalEdit; dirty: boolean; disabled: boolean; restore: (copy: LocalEdit) => void
  register: (saved: () => void) => void
}) {
  const account = 'uaitatu.draft.v1.' + props.owner + '.'
  const key = account + [props.target.installation, props.target.repository, props.board, props.card].join('/')
  const [enabled, setEnabled] = createSignal(false)
  const [pending, setPending] = createSignal(false)
  const [copy, setCopy] = createSignal<Copy>()
  const [error, setError] = createSignal('')
  const [checking, setChecking] = createSignal(false)
  let disposed = false
  let own: string | null = null
  const failed = () => setError('Não foi possível usar o armazenamento local. Mantenha a aba aberta.')
  try {
    setEnabled(localStorage.getItem(account) === 'yes')
    setPending(enabled() && localStorage.getItem(key) !== null)
  } catch { failed() }

  function reset() {
    own = null
    setCopy(undefined)
    setPending(false)
  }
  function discard() {
    try {
      localStorage.removeItem(key)
      reset()
    } catch { failed() }
  }
  props.register(() => {
    try { if (own && own === localStorage.getItem(key)) discard() } catch { failed() }
  })

  function toggle(input: HTMLInputElement) {
    try {
      if (!input.checked) {
        const keys = Object.keys(localStorage).filter(k => k !== account && k.startsWith(account))
        if (keys.length && !window.confirm('Apagar os ' + keys.length + ' rascunhos desta conta neste navegador?')) {
          input.checked = true
          return
        }
        localStorage.removeItem(account)
        keys.forEach(k => localStorage.removeItem(k))
        reset()
      } else localStorage.setItem(account, 'yes')
      setEnabled(input.checked)
      setError('')
    } catch { input.checked = enabled(); failed() }
  }

  async function inspect() {
    setChecking(true)
    setCopy(undefined)
    setError('')
    try {
      const response = await readIndividual({ data: props.target })
      if (disposed || !enabled()) return
      if (response.login !== props.target.login || response.draftOwner !== props.owner || !response.binding ||
          !response.workspaceAccess || !response.state?.boards.find(b => b.id === props.board)
            ?.columns.some(c => c.cards.some(t => t.id === props.card)) || response.state.revision !== props.revision)
        throw Error()
      setCopy(stored.parse(JSON.parse(localStorage.getItem(key) ?? 'null')))
    } catch { setError('Confira a conexão e o acesso. Atualize o quadro antes de tentar novamente.') }
    finally { setChecking(false) }
  }

  function synchronize(event: StorageEvent) {
    if (event.key && event.key !== account && event.key !== key) return
    try {
      setCopy(undefined)
      setEnabled(localStorage.getItem(account) === 'yes')
      setPending(enabled() && localStorage.getItem(key) !== null)
      own = null
    } catch { failed() }
  }
  window.addEventListener('storage', synchronize)
  onCleanup(() => { disposed = true; window.removeEventListener('storage', synchronize) })

  createEffect(() => {
    if (!enabled() || pending() || !props.dirty || props.disabled) return
    try {
      if (localStorage.getItem(account) !== 'yes' || localStorage.getItem(key) !== own) { setPending(true); return }
      const value = JSON.stringify({ ...props.edit, revision: props.revision })
      localStorage.setItem(key, value)
      own = value
    } catch { failed() }
  })

  return <div class="flow">
    <label><input type="checkbox" checked={enabled()} onChange={e => toggle(e.currentTarget)} /> Guardar rascunhos neste navegador</label>
    <p>A cópia fica acessível neste perfil e se perde ao limpar os dados do site. Evite dispositivos compartilhados.</p>
    <Show when={pending()}>
      <button class="button" type="button" disabled={checking()} onClick={inspect}>Conferir rascunho</button>
      <Show when={copy()}>{draft => <>
        <strong>{draft().revision !== props.revision ? 'Outra revisão. Compare antes de recuperar.' : 'Cópia local'}</strong>
        <pre>{draft().title}{'\n'}{draft().description}{'\n'}{[draft().column, draft().assignee, draft().tag, draft().priority, draft().due].join(' · ')}</pre>
        <button type="button" class="button" disabled={props.disabled} onClick={() => {
          const value = draft()
          if (props.dirty && !window.confirm('Substituir a edição desta aba pela cópia local?')) return
          own = localStorage.getItem(key)
          props.restore(value)
          setCopy(undefined)
          setPending(false)
        }}>Recuperar sem salvar</button>
      </>}</Show>
      <button type="button" class="button" onClick={discard}>Descartar cópia</button>
    </Show>
    <Show when={error()}><p role="alert">{error()}</p></Show>
  </div>
}
