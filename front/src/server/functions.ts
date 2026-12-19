import { createServerFn } from '@tanstack/solid-start'
import { getCookie, getRequest, setResponseHeader } from '@tanstack/solid-start/server'
import { z } from 'zod'
import { mutation, type LinkPanel, type Installation, type RepositoryReview, type Snapshot, type WorkspaceAccess } from '../model'

type Result = Partial<RepositoryReview> & {
  migration?: { file: string; contents: string; revision: string; receipt: string }
  limited?: boolean
  migrated?: boolean
  draftOwner?: string
  workspaceAccess?: WorkspaceAccess
  links?: LinkPanel
  binding?: string
  installations?: Installation[]
  individual?: boolean; login?: string | null; state?: Snapshot; board?: string; error?: string; locked?: boolean
}
type Endpoint = 'github/waitlist' | 'github/links' | 'github/installations' | `github/installations/${string}/repositories/${string}` | 'workspace' | 'workspace/commands' | 'session'
const cookieNames = ['uaitatu.session', 'uaitatu.identity']

function limitMessage(response: Response) {
  const delay = response.headers.get('retry-after') ?? ''
  const wait = /^[1-9]\d{0,9}$/.test(delay) ? (delay === '1' ? 'um segundo' : delay + ' segundos') : 'um minuto'
  return 'Limite de consultas do GitHub atingido. Aguarde pelo menos ' + wait + '.'
}

// Same-origin transport for SSR and browser calls. Only ASP.NET Core interprets the session.
async function api(path: Endpoint, method: 'GET' | 'POST' | 'DELETE', body?: unknown, session?: string): Promise<Result> {
  const url = process.env.UAITATU_API_URL || 'http://127.0.0.1:5080'
  const cookies = cookieNames.map(name => {
    const value = name === 'uaitatu.session' && session ? session : getCookie(name)
    return value ? name + '=' + encodeURIComponent(value) : ''
  }).filter(Boolean)
  setResponseHeader('cache-control', 'no-store')
  try {
    const headers = new Headers({ accept: 'application/json' })
    if (cookies.length) headers.set('cookie', cookies.join('; '))
    if (body !== undefined) headers.set('content-type', 'application/json')
    const response = await fetch(new URL('/api/' + path, url), {
      method, headers, body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(60_000),
    })
    const code = response.headers.get('x-uaitatu-code')
    if (code && /^UT-(INPUT|SESSION|ACCESS|CONFLICT|LIMIT|SERVICE)$/.test(code)) setResponseHeader('x-uaitatu-code', code)
    const updated = response.headers.get('set-cookie')
    if (updated && cookieNames.some(name => updated.startsWith(name + '='))) setResponseHeader('set-cookie', updated)
    if (response.status === 401) return { locked: true, error: path === 'session' ? 'Chave de acesso inválida.' : undefined }
    if (response.status === 429 && path.startsWith('github/'))
      return { limited: true, error: limitMessage(response) + (method === 'POST' ? ' Confira o estado no Git antes de repetir a alteração.' : '') }
    if (path.startsWith('github/') && path.includes('/workspace')) {
      if (response.ok || response.status === 409) return await response.json() as Result
      if (response.status === 403 || response.status === 404)
        return { error: 'Acesso não confirmado. Volte à sua conta e verifique as permissões e a branch.' }
      if (response.status === 422) return { error: 'Confira os campos, o formato dos arquivos e as regras da branch antes de tentar novamente.' }
      return { error: 'Operação não confirmada. Atualize do Git antes de repetir qualquer alteração.' }
    }
    if (path === 'github/links' && !response.ok) {
      if (response.status === 409) return { error: 'A revisão perdeu a validade. Consulte novamente antes de confirmar.' }
      if (response.status === 403 || response.status === 404)
        return { error: 'Acesso não confirmado. Confira os nomes, o ID do projeto, a administração e as duas instalações.' }
      return { error: 'Verificação incompleta. Confira as integrações e os arquivos do workspace antes de repetir.' }
    }
    if (path.startsWith('github/') && !response.ok) {
      if (response.status === 409) return { error: 'A confirmação perdeu a validade. Verifique o repositório novamente.' }
      if (response.status === 400) return { error: 'Confira a sigla e a confirmação de visibilidade.' }
      if (response.status === 422) return { error: (await response.json()).title }
      if (response.status === 403 || response.status === 404) return { error: 'Acesso não confirmado. Atualize as instalações e confira as permissões no GitHub.' }
      return { error: 'Operação não confirmada. Confira a branch no GitHub antes de tentar novamente.' }
    }
    if (response.status === 429) return { locked: true, error: 'Muitas tentativas. Aguarde um minuto.' }
    if (response.status === 204) {
      const value = updated?.split(';', 1)[0]?.slice('uaitatu.session='.length)
      return api('workspace', 'GET', undefined, value)
    }
    if (response.ok || response.status === 409) return await response.json() as Result
    if (response.status === 422) return { error: (await response.json()).title }
  } catch {
    setResponseHeader('x-uaitatu-code', 'UT-CONNECTION')
    // No raw response, private URL or credential should reach the browser.
  }
  return { error: 'Não foi possível confirmar a operação. Confira a API do UaiTatu e atualize o quadro.', locked: path === 'session' }
}

export const getSession = createServerFn({ method: 'GET' }).handler(() => api('session', 'GET'))
export const getWorkspace = createServerFn({ method: 'GET' }).handler(() => api('workspace', 'GET'))
export const saveWorkspace = createServerFn({ method: 'POST' }).validator(mutation)
  .handler(({ data }) => api('workspace/commands', 'POST', data))
export const signIn = createServerFn({ method: 'POST' }).validator(z.string().min(1).max(512))
  .handler(({ data }) => api('session', 'POST', { key: data }))
export const signOut = createServerFn({ method: 'POST' }).handler(() => api('session', 'DELETE'))

const githubId = z.string().regex(/^[1-9][0-9]{0,18}$/)
export const getInstallations = createServerFn({ method: 'POST' }).handler(() => api('github/installations', 'GET'))
export const checkRepository = createServerFn({ method: 'POST' })
  .validator(z.object({ installation: githubId, repository: githubId }))
  .handler(({ data }) => api(`github/installations/${data.installation}/repositories/${data.repository}`, 'GET'))

export const activateRepository = createServerFn({ method: 'POST' })
  .validator(z.object({
    installation: githubId, repository: githubId, login: z.string().min(1),
    action: z.enum(['register', 'preview', 'confirm', 'disconnect', 'reconnect']), receipt: z.string().max(4096).optional(),
    prefix: z.string().regex(/^[A-Z][A-Z0-9]{1,11}$/).optional(), acceptsPublic: z.boolean().optional(),
  }))
  .handler(({ data: { installation, repository, ...body } }) =>
    api(`github/installations/${installation}/repositories/${repository}/activation`, 'POST', body))

export const waitlist = createServerFn({ method: 'POST' })
  .validator(z.object({ login: z.string().min(1), action: z.enum(['status', 'join']) }))
  .handler(({ data }) => api('github/waitlist', 'POST', data))

export const manageLinks = createServerFn({ method: 'POST' })
  .validator(z.object({
    login: z.string().min(1), side: z.enum(['workspace', 'project']), repository: z.string().min(1).max(140),
    action: z.enum(['list', 'configuration', 'review', 'workspace', 'project', 'both', 'reject', 'revoke', 'targets', 'details']),
    details: z.object({ title: z.boolean(), link: z.boolean() }).optional(),
    targets: z.array(z.string().min(1).max(200)).max(20).optional(),
    key: z.string().uuid().optional(), receipt: z.string().max(8192).optional(),
    peer: z.string().max(140).optional(), projectId: githubId.optional(),
  })).handler(({ data }) => api('github/links', 'POST', data))

const destination = z.object({ installation: githubId, repository: githubId })

// Private snapshots are requested only from an open tab. They never enter the SSR route loader.
export const readIndividual = createServerFn({ method: 'POST' }).validator(destination)
  .handler(({ data }) => api(`github/installations/${data.installation}/repositories/${data.repository}/workspace`, 'GET'))
export const migrateIndividual = createServerFn({ method: 'POST' })
  .validator(destination.extend({ revision: z.string().regex(/^[a-f0-9]{40}$/), binding: z.string().min(1).max(4096),
    prefix: z.string().regex(/^[A-Z][A-Z0-9]{1,11}$/), receipt: z.string().min(1).max(8192).optional() }))
  .handler(({ data: { installation, repository, ...input } }) =>
    api(`github/installations/${installation}/repositories/${repository}/workspace/migration`, 'POST', input))
export const saveIndividual = createServerFn({ method: 'POST' })
  .validator(destination.extend({ change: mutation.extend({ binding: z.string().min(1).max(4096) }) }))
  .handler(({ data }) => api(`github/installations/${data.installation}/repositories/${data.repository}/workspace/commands`, 'POST', data.change))

// Keep the archive out of JSON, SSR data and reusable download URLs.
export const exportWorkspace = createServerFn({ method: 'POST' })
  .validator(destination.extend({ revision: z.string().regex(/^[a-f0-9]{40}$/), binding: z.string().min(1).max(4096) }))
  .handler(async ({ data: { installation, repository, ...payload } }) => {
    setResponseHeader('cache-control', 'no-store')
    const identity = getCookie('uaitatu.identity')
    const headers = new Headers({ 'content-type': 'application/json' })
    if (identity) headers.set('cookie', 'uaitatu.identity=' + encodeURIComponent(identity))
    const path = `/api/github/installations/${installation}/repositories/${repository}/workspace/backup`
    try {
      const response = await fetch(new URL(path, process.env.UAITATU_API_URL || 'http://127.0.0.1:5080'), {
        method: 'POST', headers, body: JSON.stringify(payload), redirect: 'error',
        signal: AbortSignal.any([getRequest().signal, AbortSignal.timeout(60_000)]),
      })
      const code = response.headers.get('x-uaitatu-code')
      if (code && /^UT-(INPUT|SESSION|ACCESS|CONFLICT|LIMIT|SERVICE)$/.test(code)) setResponseHeader('x-uaitatu-code', code)
      const updated = response.headers.get('set-cookie')
      if (updated?.startsWith('uaitatu.identity=')) setResponseHeader('set-cookie', updated)
      const length = Number(response.headers.get('content-length'))
      const filename = `uaitatu-${payload.revision}.bundle`
      if (response.status !== 200 || response.headers.get('content-type') !== 'application/octet-stream' ||
          !response.headers.get('content-disposition')?.includes(filename) ||
          !Number.isSafeInteger(length) || length <= 0 || length > 32 * 1024 * 1024) {
        await response.body?.cancel()
        return { status: response.ok ? 503 : response.status,
          limit: response.status === 429 && response.headers.has('retry-after') ? limitMessage(response) : undefined }
      }
      return new Response(response.body, { headers: {
        'cache-control': 'no-store', 'content-type': 'application/octet-stream', 'content-length': String(length),
        'content-disposition': 'attachment; filename=' + filename, 'x-content-type-options': 'nosniff',
      } })
    } catch {
      return { status: 503, limit: undefined }
    }
  })
