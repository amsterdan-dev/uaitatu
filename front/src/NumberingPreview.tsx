import { createSignal, Show } from 'solid-js'
import type { WorkspaceSelection } from './model'
import { migrateIndividual } from './server/functions'

export function NumberingPreview(props: { target: WorkspaceSelection; binding: string; revision: string; done: () => void }) {
  const [prefix, setPrefix] = createSignal('')
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  const [preview, setPreview] = createSignal<Awaited<ReturnType<typeof migrateIndividual>>['migration']>()
  async function run(receipt?: string) {
    if (busy()) return
    setBusy(true)
    setError('')
    try {
      const result = await migrateIndividual({ data: { ...props.target, prefix: prefix(), revision: props.revision, binding: props.binding, receipt } })
      if (result.login !== props.target.login || result.error) throw Error()
      if (result.migrated) props.done()
      else setPreview(result.migration)
    } catch {
      setPreview(undefined)
      setError('Não foi possível confirmar a operação. Atualize o quadro e confira o histórico antes de tentar novamente.')
    } finally { setBusy(false) }
  }
  return <details class="flow">
    <summary>Adicionar numeração ao workspace</summary>
    <p>O formato original continua disponível. A versão 2 acrescenta um índice em um único commit. Baixe o backup antes de aprovar.</p>
    <label>Sigla do workspace<input placeholder="FIN" maxlength="12" value={prefix()} disabled={busy()}
      onInput={e => { setPreview(undefined); setPrefix(e.currentTarget.value.toUpperCase()) }} /></label>
    <button class="button" disabled={busy() || !/^[A-Z][A-Z0-9]{1,11}$/.test(prefix())} onClick={() => void run()}>Gerar prévia</button>
    <Show when={preview()?.revision === props.revision && preview()}>{plan => <>
      <p>Revisão {plan().revision}</p>
      <strong>Adicionar {plan().file}</strong>
      <pre>{plan().contents}</pre>
      <button class="button" disabled={busy()} onClick={() => setPreview(undefined)}>Adiar</button>
      <button class="button primary" disabled={busy()} onClick={() => void run(plan().receipt)}>Aprovar numeração</button>
    </>}</Show>
    <Show when={error()}><p role="alert">{error()}</p></Show>
  </details>
}
