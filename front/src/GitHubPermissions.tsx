import { Alert } from '@kobalte/core/alert'
import { Button } from '@kobalte/core/button'
import { GitFork, Plus, RefreshCw } from 'lucide-solid'
import { createSignal, For, onCleanup, onMount, Show } from 'solid-js'
import type { Installation, RepositoryReview } from './model'
import { activateRepository, checkRepository, getInstallations, waitlist } from './server/functions'
import { ProjectLinks } from './ProjectLinks'
import { RepositoryGuide, type GuidePage } from './RepositoryGuide'

const visibility = { public: 'Público', private: 'Privado', internal: 'Interno' }
type Selection = { installation: string; repository: string }

export function GitHubPermissions(props: { ready: boolean; login: string; open: (selection: Selection) => void }) {
  const [list, setList] = createSignal<Installation[]>()
  const [checked, setChecked] = createSignal<Selection & RepositoryReview>()
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  const [accepted, setAccepted] = createSignal(false)
  const [prefix, setPrefix] = createSignal('')
  const [guide, setGuide] = createSignal<GuidePage>()
  const [links, setLinks] = createSignal<string>()
  const [seat, setSeat] = createSignal<RepositoryReview['admission']>()
  const [disconnect, setDisconnect] = createSignal(false)
  const openLinks = (name?: string) => {
    clear()
    setLinks(name)
    if (name === undefined) queueMicrotask(() => start?.focus())
  }
  let start: HTMLButtonElement | undefined
  let results: HTMLDivElement | undefined
  let generation = 0

  function showGuide(page?: GuidePage) {
    clear()
    setGuide(page)
    if (!page) queueMicrotask(() => start?.focus())
  }

  function connect() {
    setGuide(undefined)
    void query()
  }

  function clear() {
    generation++
    setSeat(undefined)
    setLinks(undefined)
    setDisconnect(false)
    setAccepted(false)
    setPrefix('')
    setList(undefined)
    setChecked(undefined)
    setError('')
    setBusy(false)
  }

  // A different tab may sign out or switch accounts. Do not restore an old list on return.
  onMount(() => {
    const hide = () => { if (document.hidden) clear() }
    document.addEventListener('visibilitychange', hide)
    onCleanup(() => {
      document.removeEventListener('visibilitychange', hide)
      generation++
    })
  })

  async function checkSeat(action: 'status' | 'join') {
    if (busy()) return
    clear()
    const current = generation
    setBusy(true)
    try {
      const response = await waitlist({ data: { login: props.login, action } })
      if (current !== generation) return
      if (response.locked || response.login && response.login !== props.login) {
        window.location.replace('/')
        return
      }
      if (!response.admission || response.login !== props.login) throw Error()
      setSeat(response.admission)
    } catch {
      if (current === generation) setError('Não foi possível conferir sua inscrição. Consulte a fila novamente.')
    } finally {
      if (current === generation) setBusy(false)
    }
  }

  async function query(data?: Selection, action?: 'register' | 'preview' | 'confirm' | 'disconnect' | 'reconnect') {
    setSeat(undefined)
    const preview = checked()?.preview
    const current = ++generation
    setDisconnect(false)
    setBusy(true)
    setError('')
    setChecked(undefined)
    const acceptsPublic = accepted()
    const code = prefix()
    setAccepted(false)
    setPrefix('')
    if (!data) setList(undefined)
    try {
      const result = !data ? await getInstallations() : !action ? await checkRepository({ data }) :
        await activateRepository({ data: {
          installation: data.installation, repository: data.repository, login: props.login, action,
          receipt: preview?.receipt, acceptsPublic, prefix: preview?.format === 'new' ? code : undefined,
        } })
      if (current !== generation) return
      if (result.locked || (result.login && result.login !== props.login)) {
        clear()
        window.location.replace('/')
        return
      }
      if (result.login === props.login && data && result.access && result.account && result.name && result.visibility && result.admission) {
        setChecked({ installation: data.installation, repository: data.repository, access: result.access,
          name: result.name, account: result.account, visibility: result.visibility, admission: result.admission, preview: result.preview })
      }
      else if (result.login === props.login && !data && result.installations) setList(result.installations)
      else {
        setList(undefined)
        setError(result.error || 'Não foi possível confirmar o acesso.')
      }
    } catch {
      if (current === generation) {
        setList(undefined)
        setError('Falha de conexão. Consulte as instalações novamente.')
      }
    } finally {
      if (current === generation) {
        setBusy(false)
        if (!data && list()) results?.focus()
      }
    }
  }

  return <section aria-label="Acesso no GitHub" aria-busy={busy()}>
    <Show when={guide()}>{page =>
      <RepositoryGuide page={page()} change={showGuide} connect={connect} cancel={() => showGuide()} />
    }</Show>
    <Show when={links() !== undefined}>
      <ProjectLinks login={props.login} initial={links()!} close={() => openLinks()} />
    </Show>
    <Show when={!guide() && !checked() && links() === undefined}>
      <p>Escolha um repositório dedicado ao workspace. A lista e a verificação de permissões usam apenas metadados.</p>
      <Button class="button mt-5 w-full" classList={{ primary: !list() }} disabled={!props.ready || busy()} onClick={() => void query()}>
        <Show when={list()} fallback={<GitFork size={17} />}><RefreshCw size={17} /></Show>
        {busy() ? 'Consultando…' : list() ? 'Atualizar instalações' : 'Consultar instalações'}
      </Button>
      <Button class="button mt-3 w-full" disabled={!props.ready || busy()} onClick={() => void checkSeat('status')}>
        Consultar fila do beta
      </Button>
      <div aria-live="polite" class="text-sm">
        <Show when={seat()}>{status =>
          <section class="repo-review grid gap-2" aria-label="Inscrição antes da escolha">
            <Show when={status().state === 'available'}>
              <p>Sem reserva pessoal. Entre na fila antes de escolher o repositório. Se a equipe já tem uma vaga, consulte as instalações.</p>
              <Button class="button" disabled={busy()} onClick={() => void checkSeat('join')}>Entrar na fila do beta</Button>
            </Show>
            <Show when={status().state === 'waiting'}>
              <p>Posição na fila · {status().position}. Você pode experimentar a demonstração enquanto aguarda.</p>
            </Show>
            <Show when={status().state === 'released'}>
              <p>Vaga liberada. Crie um workspace ou consulte as instalações e solicite a vaga para o repositório escolhido.</p>
            </Show>
          </section>}
        </Show>
      </div>
      <Button ref={start} class="button mt-3 w-full" disabled={!props.ready || busy()} onClick={() => showGuide('choose')}>
        <Plus size={17} aria-hidden="true" /> Criar meu workspace
      </Button>
      <Button class="button mt-3 w-full" disabled={!props.ready || busy()} onClick={() => openLinks('')}>Projetos vinculados</Button>
      <Show when={error()}><Alert class="flash-error mt-3">{error()}</Alert></Show>
      <Show when={list() && !busy()}>
        <div ref={results} class="max-h-[40vh] overflow-auto" role="region" aria-label="Instalações disponíveis" tabindex="-1" aria-live="polite">
          <Show when={list()?.length === 0}><p>Nenhuma instalação ativa disponível para esta conta.</p></Show>
          <For each={list()}>{item => (
            <section class="repo-review">
              <h2 class="break-words font-semibold">{item.account}</h2>
              <div class="text-sm text-muted">App · Conteúdo {item.contents === 'write' ? 'com leitura e escrita' : item.contents === 'read' ? 'somente para leitura' : 'sem acesso confirmado'}</div>
              <For each={item.repositories} fallback={<p>Nenhum repositório disponível.</p>}>{repo => (
                <div class="repository">
                  <strong class="break-all">{repo.name}</strong> · {visibility[repo.visibility]}{repo.archived && ' · Arquivado'}
                  <Button data-repository={repo.id} class="button mt-2 w-full" disabled={busy()} aria-label={`Verificar permissões de ${item.account}/${repo.name}`}
                    onClick={() => void query({ installation: item.id, repository: repo.id })}>Verificar permissões</Button>
                </div>
              )}</For>
            </section>
          )}</For>
        </div>
        <Button class="text-button mt-3" onClick={() => showGuide('help')}>O repositório não aparece?</Button>
      </Show>
    </Show>
    <Show when={checked()} keyed>{repo =>
      <section class="repo-review text-sm" aria-live="polite">
        <h2 class="break-all font-semibold">{repo.account}/{repo.name} · {visibility[repo.visibility]}</h2>
        <div>{repo.access.write ? 'Leitura e escrita' : 'Somente leitura'} pela App com sua conta.</div>
        <div>{repo.access.admin ? 'Você administra este repositório.' : 'A primeira ativação exige o titular ou quem administra o repositório na organização.'}</div>
        <Show when={repo.admission.state === 'active'}>
          <strong class="mt-3 block">Workspace ativo · nenhuma outra vaga necessária.</strong>
          <Button class="button primary mt-3 w-full" onClick={() => props.open({
            installation: repo.installation, repository: repo.repository,
          })}>Abrir Kanban</Button>
          <Show when={repo.access.admin}>
            <Button class="button mt-3 w-full" onClick={() => openLinks(repo.account + '/' + repo.name)}>Gerenciar vínculos</Button>
            <Show when={disconnect()} fallback={
              <Button class="text-button mt-3" onClick={() => setDisconnect(true)}>Desconectar workspace</Button>}>
              <Alert class="mt-3">Toda a equipe perderá o acesso pelo UaiTatu. Os arquivos ficam no Git e todos os vínculos precisarão de novas aprovações.</Alert>
              <Button class="button mt-3 w-full" onClick={() => void query(repo, 'disconnect')}>Confirmar desconexão</Button>
              <Button class="button mt-2 w-full" onClick={() => setDisconnect(false)}>Cancelar desconexão</Button>
            </Show>
          </Show>
        </Show>
        <Show when={repo.admission.state === 'disconnected'}>
          <p>Workspace desconectado. A reconexão libera o Kanban e mantém os vínculos inativos.</p>
          <Show when={repo.access.admin}>
            <Button class="button mt-3 w-full" onClick={() => void query(repo, 'reconnect')}>Reconectar workspace</Button>
          </Show>
        </Show>
        <Show when={repo.admission.state === 'blocked'}>Confira o uso como projeto, o titular, a instalação e a visibilidade antes de prosseguir.</Show>
        <Show when={repo.visibility === 'internal'}>Para o beta, escolha um repositório privado ou público.</Show>
        <Show when={repo.admission.state === 'available' && repo.visibility !== 'internal'}>
          <p class="mt-3">Se você tem uma reserva pessoal, o pedido associa essa posição a este repositório.</p>
          <Button class="button primary mt-3 w-full" onClick={() => void query(repo, 'register')}>Solicitar vaga para este repositório</Button>
        </Show>
        <Show when={repo.admission.state === 'waiting'}>
          <div class="mt-3">Posição na fila · {repo.admission.position}. Verifique as permissões novamente para acompanhar.</div>
        </Show>
        <Show when={repo.admission.state === 'released'}>
          <strong class="mt-3 block">Vaga liberada</strong>
          <Show when={repo.access.admin && !repo.preview}>
            <div>O UaiTatu vai ler a estrutura e validar os arquivos do workspace sem gravar alterações.</div>
            <Button class="button primary mt-3 w-full" onClick={() => void query(repo, 'preview')}>Validar repositório</Button>
          </Show>
          <Show when={repo.preview}>{review =>
            <div class="mt-2 grid gap-3">
              <div class="break-all">Branch · {review().branch}{review().protected && ' · Protegida, somente leitura'}</div>
              <Show when={review().format === 'new'} fallback={<div>
                Workspace existente · {review().boards} {review().boards === 1 ? 'quadro' : 'quadros'}. Os arquivos e o histórico serão preservados.
                {review().format === 'legacy' && ' Formato anterior, sem migração automática.'}
              </div>}>
                <div>Será criado apenas o índice quadros/workspace.json em um commit. Os arquivos atuais serão mantidos.</div>
                <label class="form-field">Sigla · 2 a 12 letras ou números, começando por letra
                  <input value={prefix()} maxLength={12} placeholder="FIN" onInput={e => setPrefix(e.currentTarget.value.toUpperCase())} />
                </label>
              </Show>
              <Show when={repo.visibility === 'public'}>
                <label class="flex items-start gap-2"><input type="checkbox" checked={accepted()} onChange={e => setAccepted(e.currentTarget.checked)} />
                  Entendo que qualquer pessoa poderá consultar os dados no GitHub.</label>
              </Show>
              <Button class="button primary w-full" disabled={(repo.visibility === 'public' && !accepted()) ||
                (review().format === 'new' && !/^[A-Z][A-Z0-9]{1,11}$/.test(prefix()))}
                onClick={() => void query(repo, 'confirm')}>Confirmar ativação</Button>
            </div>}
          </Show>
        </Show>
        <Button class="button mt-3 w-full" onClick={() => {
          setPrefix('')
          setAccepted(false)
          setChecked(undefined)
          queueMicrotask(() => results?.querySelector<HTMLButtonElement>(`[data-repository="${repo.repository}"]`)?.focus())
        }}>Voltar às instalações</Button>
      </section>}
    </Show>
  </section>
}
