import { Alert } from '@kobalte/core/alert'
import { Button } from '@kobalte/core/button'
import { createSignal, For, onCleanup, onMount, Show } from 'solid-js'
import type { LinkAction, LinkPanel, LinkRow } from './model'
import { manageLinks } from './server/functions'

const status = {
  new: 'Novo pedido', pending: 'Aprovação pendente', active: 'Vínculo ativo',
  revoked: 'Vínculo revogado', rejected: 'Pedido recusado', disconnected: 'Aprovações invalidadas',
}
const processing = {
  disabled: 'Processamento desativado nesta instância. O Kanban continua disponível.',
  starting: 'Aguardando a primeira consulta ao GitHub.',
  ok: 'Última consulta ao GitHub concluída.',
  limited: 'Limite de consultas do GitHub atingido. O sistema vai tentar novamente.',
  gap: 'Histórico de eventos incompleto. Peça à operação para conferir o diário antes de retomar.',
  paused: 'Processamento pausado. O sistema vai tentar novamente.',
  delayed: 'Consulta atrasada. Peça à operação para conferir o serviço.',
}
const label = { workspace: 'Aprovar pelo workspace', project: 'Aprovar pelo projeto', both: 'Aprovar pelos dois lados' }
const reason: Record<string, string> = {
  repositories: 'Escolha repositórios diferentes com instalações separadas.',
  archived: 'Um dos repositórios está arquivado.',
  workspace: 'Confira a ativação do workspace e use um projeto dedicado ao código.',
  visibility: 'Os dois repositórios precisam ter a mesma visibilidade. Revise também o histórico e os PRs já publicados.',
  owner: 'Os repositórios precisam pertencer à mesma conta ou organização.',
  prefix: 'O workspace precisa de um índice com sigla. Confira a migração dos dados.',
  collision: 'Outro workspace já usa essa sigla neste projeto.',
  changed: 'A configuração mudou. Confira o Git e as instalações antes de renovar as aprovações.',
}
const valid = (name: string) => /^[\w-]{1,39}\/[\w.-]{1,100}$/.test(name)

export function ProjectLinks(props: { login: string; initial: string; close: () => void }) {
  const [side, setSide] = createSignal<'workspace' | 'project'>('workspace')
  const [name, setName] = createSignal(props.initial)
  const [peer, setPeer] = createSignal('')
  const [projectId, setProjectId] = createSignal('')
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  const [panel, setPanel] = createSignal<LinkPanel>()
  const [ending, setEnding] = createSignal<LinkRow>()
  let heading!: HTMLHeadingElement
  let result!: HTMLDivElement
  let destinations: HTMLTextAreaElement | undefined
  let shareTitle: HTMLInputElement | undefined
  let shareLink: HTMLInputElement | undefined
  let closed = false
  onMount(() => heading.focus())
  onCleanup(() => { closed = true })

  function reset() {
    setPanel(undefined)
    setPeer('')
    setProjectId('')
    setError('')
    setEnding(undefined)
    heading.focus()
  }

  async function run(action: 'list' | 'configuration' | 'review' | LinkAction | 'reject' | 'revoke' | 'targets' | 'details',
    proof?: { key: string | null; receipt: string }) {
    if (busy()) return
    setBusy(true)
    setError('')
    setEnding(undefined)
    try {
      const response = await manageLinks({ data: {
        details: action === 'details' ? { title: !!shareTitle?.checked, link: !!shareLink?.checked } : undefined,
        targets: action === 'targets' ? destinations?.value.split('\n').map(s => s.trim()).filter(Boolean) : undefined,
        action, login: props.login, side: side(), repository: name(), peer: peer() || undefined,
        projectId: projectId() || undefined, key: proof?.key ?? undefined, receipt: proof?.receipt,
      } })
      if (closed) return
      if (response.locked || response.login && response.login !== props.login) {
        window.location.replace('/')
        return
      }
      if (!response.links || response.login !== props.login) throw Error(response.error ?? 'Verifique o acesso novamente.')
      setPanel(response.links)
    } catch (e) {
      setPanel(undefined)
      setError(e instanceof Error && e.message.startsWith('Acesso não confirmado') ? e.message :
        'Verificação incompleta. Consulte novamente e confira as instalações, a branch e as permissões.')
    } finally {
      if (!closed) {
        setBusy(false)
        result.focus()
      }
    }
  }

  return <section class="grid gap-3 text-sm" aria-label="Vínculos de projetos" aria-busy={busy()}>
    <h2 ref={heading} tabindex="-1" class="font-semibold">Projetos vinculados</h2>
    <p>Selecione apenas os repositórios necessários. A UaiTatu pode gravar nos dados. A UaiTatu Automations pode ler o código e editar PRs. As automações ainda estão em desenvolvimento.</p>
    <Show when={!panel()} fallback={<strong class="break-all">{side() === 'workspace' ? 'Workspace' : 'Projeto'} · {name()}</strong>}>
      <fieldset disabled={busy()} class="flex flex-wrap gap-3">
        <legend class="mb-2">Qual lado você administra?</legend>
        <For each={['workspace', 'project'] as const}>{item =>
          <label><input type="radio" name="side" checked={side() === item} onChange={() => {
            reset()
            setSide(item)
            setName('')
          }} /> {item === 'workspace' ? 'Workspace' : 'Projeto de código'}</label>}
        </For>
      </fieldset>
      <label class="form-field">Repositório administrado
        <input disabled={busy()} value={name()} maxLength={140} placeholder="equipe/dados" onInput={e => setName(e.currentTarget.value.trim())} />
      </label>
      <Button class="button primary" disabled={busy() || !valid(name())} onClick={() => void run('list')}>Consultar vínculos</Button>
    </Show>
    <div ref={result} tabindex="-1" aria-live="polite" class="grid gap-3 break-words">
      <Show when={busy()}>Consultando…</Show>
      <Show when={error()}><Alert class="flash-error">{error()}</Alert></Show>
      <Show when={panel()} keyed>{p => {
        if (p.state === 'disabled') return <p>Esta instância ainda precisa das duas GitHub Apps. O Kanban continua disponível.</p>
        if (p.state === 'blocked') return <Alert class="flash-error">Vínculo indisponível. {reason[p.reason]}</Alert>
        if (p.state === 'configuration') return <p>IDs de projetos no Git · {p.projects.join(', ') || 'nenhum'}. Após restaurar, solicite cada vínculo novamente pelo nome do projeto.</p>
        if (p.state === 'list') return <>
          <Show when={side() === 'workspace' && p.processing}>{health =>
            <section class="repo-review grid gap-2" aria-label="Processamento de eventos">
              <h3 class="font-semibold">Processamento de eventos</h3>
              <p>{processing[health().state]}</p>
              <Show when={health().checkedAt}>{date => <p>Última verificação · <time dateTime={date()}>
                {new Date(date()).toLocaleString('pt-BR')}
              </time></p>}</Show>
              <Button class="button" disabled={busy()} onClick={() => void run('list')}>Atualizar diagnóstico</Button>
            </section>}
          </Show>
          <p>ID deste repositório · {p.repositoryId}. Confira a referência do pedido com a outra administração antes de aprovar.</p>
          <For each={p.items} fallback={<p>Nenhum pedido registrado.</p>}>{row =>
            <section class="repo-review grid gap-2">
              <strong>Último registro · {status[row.state]}</strong>
              <code class="break-all">{row.key}</code>
              <Button class="button" disabled={busy()} onClick={() => void run('review', row)}>Revisar vínculo</Button>
              <Show when={row.state === 'pending' || row.state === 'active'}>
                <Show when={ending() === row} fallback={<Button class="text-button" disabled={busy()} onClick={() => setEnding(row)}>
                  {row.state === 'active' ? 'Revogar vínculo' : 'Recusar pedido'}
                </Button>}>
                  <p>As aprovações deste par perderão a validade. Os arquivos ficam no Git.</p>
                  <Button class="button" disabled={busy()} onClick={() => void run(row.state === 'active' ? 'revoke' : 'reject', row)}>
                    {row.state === 'active' ? 'Confirmar revogação' : 'Confirmar recusa'}
                  </Button>
                  <Button class="button" onClick={() => setEnding(undefined)}>Cancelar</Button>
                </Show>
              </Show>
            </section>}
          </For>
          <Show when={side() === 'workspace'}>
            <label class="form-field">Projeto de código
              <input value={peer()} disabled={busy()} maxLength={140} placeholder="equipe/backend" onInput={e => setPeer(e.currentTarget.value.trim())} />
            </label>
            <label class="form-field">ID do projeto se você não tiver leitura
              <input value={projectId()} disabled={busy()} inputmode="numeric" maxLength={19} onInput={e => setProjectId(e.currentTarget.value.trim())} />
            </label>
            <Button class="button primary" disabled={busy() || !valid(peer()) || !!projectId() && !/^[1-9]\d{0,18}$/.test(projectId())}
              onClick={() => void run('review')}>Revisar projeto</Button>
            <Button class="button" disabled={busy()} onClick={() => void run('configuration')}>Consultar configuração no Git</Button>
          </Show>
        </>
        if (p.state === 'review') return <>
          <strong>{status[p.status]} · {p.visibility === 'public' ? 'Público' : 'Privado'}</strong>
          <p class="break-all">{(p.peer ?? (p.key ? "" : peer())) || 'Nome restrito à outra equipe'}</p>
          <Show when={p.key}><code class="break-all">{p.key}</code></Show>
          <Show when={!p.configured}>
            <p>{p.protected ? 'A branch protegida impede a gravação direta da configuração.' :
              'A confirmação adiciona o ID do projeto em um commit na branch padrão do workspace. O arquivo acompanha o histórico e os backups.'}</p>
          </Show>
          <Show when={p.targets}>{targets => <div class="flow">
            <label>Branches que permitem encerrar tarefas
              <textarea ref={destinations} value={targets().join('\n')} rows={3} />
            </label>
            <p>Uma por linha. Deixe em branco para usar apenas a branch padrão. A mudança vale para merges futuros.</p>
            <Button class="button" disabled={busy()} onClick={() => void run('targets', p)}>Salvar destinos</Button>
          </div>}</Show>
          <Show when={side() === 'workspace' && p.details}>{fields =>
            <fieldset class="repo-review grid gap-2" disabled={busy()}>
              <legend class="font-semibold">Informações nos novos checkboxes</legend>
              <p>Quem lê o PR poderá ver os dados escolhidos, mesmo sem acesso ao workspace. O link exige HTTPS e permissão para abrir o cartão. Alterar esta opção mantém o conteúdo já publicado.</p>
              <label><input ref={shareTitle} type="checkbox" checked={fields().title} /> Incluir título da tarefa</label>
              <label><input ref={shareLink} type="checkbox" checked={fields().link} /> Incluir link do cartão</label>
              <Button class="button" onClick={() => void run('details', p)}>Salvar informações do PR</Button>
            </fieldset>}
          </Show>
          <For each={p.actions}>{action =>
            <Button class="button primary" disabled={busy()} onClick={() => void run(action, p)}>{label[action]}</Button>}
          </For>
        </>
        return <><strong>{status[p.state]}</strong><code class="break-all">{p.key}</code>
          <Show when={p.state === 'pending'}><p>Compartilhe a referência com a outra administração para concluir a aprovação.</p></Show></>
      }}</Show>
      <Show when={panel() && panel()?.state !== 'list' && panel()?.state !== 'disabled'}>
        <Button class="button" disabled={busy()} onClick={() => void run('list')}>Voltar aos vínculos</Button>
      </Show>
      <Show when={panel()}><Button class="button" disabled={busy()} onClick={reset}>Trocar repositório</Button></Show>
    </div>
    <Button class="text-button" disabled={busy()} onClick={props.close}>Voltar à conta</Button>
  </section>
}
