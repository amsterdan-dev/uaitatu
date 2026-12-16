import { createPrivateKey } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { App, Octokit } from 'octokit'
import type { Commit, Snapshot } from '../model'
import { WorkspaceError } from './workspace-error'

const boardRoot = 'quadros'
const apiVersion = '2026-03-10'
const createCommit = `
  mutation SaveNotegitFiles($input: CreateCommitOnBranchInput!) {
    createCommitOnBranch(input: $input) {
      commit { oid committedDate messageHeadline }
    }
  }
`

export type RemoteFileChanges = {
  additions: { path: string; contents: string }[]
  deletions: { path: string }[]
}
type Params = { owner: string; repo: string }
type RemoteFile = { path: string; sha: string }
type ApiError = { status?: number; errors?: { type?: string }[] }
type Api = Pick<Octokit, 'rest' | 'graphql'>

const status = (error: unknown) => (error as ApiError)?.status
const isBlockedEntry = ({ mode }: { mode?: string }) => mode === '120000' || mode === '160000'
const pathId = '[a-z0-9][a-z0-9-]{0,63}'
const workspaceFile = new RegExp(
  `^${pathId}/(?:quadro\\.md|${pathId}/(?:[^/\\\\]+\\.md|\\.gitkeep))$`,
)

export function isWorkspaceFile(path: string) {
  return workspaceFile.test(path)
}

export function createGithubRepository(api: Api, params: Params, branch: string) {
  const fullName = `${params.owner}/${params.repo}`
  const source: Snapshot['source'] = { type: 'github', name: fullName, branch, url: `https://github.com/${fullName}` }
  const blobs = new Map<string, string>()
  // Git blobs are immutable. Bound the cache and reuse content across snapshots.
  const cachedBlobLimit = 384
  const cacheableBase64Length = 48_000

  async function getBlob({ sha }: RemoteFile) {
    const existing = blobs.get(sha)
    if (existing !== undefined) {
      blobs.delete(sha)
      blobs.set(sha, existing)
      return existing
    }
    const { data } = await api.rest.git.getBlob({ ...params, file_sha: sha })
    if (data.encoding !== 'base64') throw new WorkspaceError('O GitHub retornou um arquivo em um formato inesperado.')
    const encoded = data.content.replace(/\s/g, '')
    if (encoded.length <= cacheableBase64Length) {
      if (blobs.size >= cachedBlobLimit) {
        const oldest = blobs.keys().next().value
        if (oldest !== undefined) blobs.delete(oldest)
      }
      blobs.set(sha, encoded)
    }
    return encoded
  }

  async function readFiles(revision: string) {
    const { data: commit } = await api.rest.git.getCommit({ ...params, commit_sha: revision })
    const { data: root } = await api.rest.git.getTree({ ...params, tree_sha: commit.tree.sha })
    if (root.truncated) throw new WorkspaceError('O GitHub retornou uma árvore Git incompleta.')
    const folder = root.tree.find(({ path }) => path === boardRoot)
    if (!folder) return new Map<string, string>()
    if (folder.type !== 'tree' || !folder.sha) throw new WorkspaceError('O caminho quadros precisa ser uma pasta do repositório.')

    const { data } = await api.rest.git.getTree({ ...params, tree_sha: folder.sha, recursive: '1' })
    if (data.truncated) throw new WorkspaceError('O GitHub retornou uma lista incompleta dos arquivos do espaço de trabalho.')
    if (data.tree.some(isBlockedEntry)) {
      throw new WorkspaceError('A pasta quadros contém links simbólicos ou submódulos. Use apenas arquivos e pastas comuns.')
    }
    const files: RemoteFile[] = []
    for (const entry of data.tree) {
      if (entry.type === 'blob' && entry.sha && entry.path && isWorkspaceFile(entry.path)) {
        files.push({ path: entry.path, sha: entry.sha })
      }
    }
    const content = new Map<string, string>()
    for (let cursor = 0; cursor < files.length; cursor += 8) {
      await Promise.all(files.slice(cursor, cursor + 8).map(async (file) => {
        content.set(`${boardRoot}/${file.path}`, await getBlob(file))
      }))
    }
    return content
  }

  async function readHistory(revision: string): Promise<Commit[]> {
    const { data } = await api.rest.repos.listCommits({ ...params, sha: revision, path: boardRoot, per_page: 20 })
    return data.map(({ sha, commit }) => ({
      hash: sha, date: commit.author?.date ?? commit.committer?.date ?? '',
      subject: commit.message.split('\n')[0],
    }))
  }

  async function read() {
    try {
      const { data: head } = await api.rest.git.getRef({ ...params, ref: `heads/${branch}` })
      const revision = head.object.sha
      const [files, commits] = await Promise.all([readFiles(revision), readHistory(revision)])
      return { revision, files, commits, source }
    } catch (error) {
      if (error instanceof WorkspaceError) throw error
      if (status(error) === 404 || status(error) === 409) {
        throw new WorkspaceError('O GitHub não encontrou a branch ou o repositório. Confira a instalação e inicialize a branch com um commit.')
      }
      throw new WorkspaceError('Falha ao ler o repositório pelo GitHub. Confira a conexão e o acesso da GitHub App.')
    }
  }

  async function commit(revision: string, title: string, changes: RemoteFileChanges): Promise<Commit | null> {
    try {
      const result = await api.graphql<{
        createCommitOnBranch: { commit: { oid: string; committedDate: string; messageHeadline: string } | null } | null
      }>(createCommit, {
        request: { retries: 0 },
        input: {
          branch: { repositoryNameWithOwner: fullName, branchName: branch },
          expectedHeadOid: revision, message: { headline: title.replace(/[\r\n]+/g, ' ') },
          fileChanges: changes,
        },
      })
      const saved = result.createCommitOnBranch?.commit
      if (!saved) throw new WorkspaceError('O GitHub não confirmou o commit. Atualize o quadro antes de tentar de novo.')
      return { hash: saved.oid, date: saved.committedDate, subject: saved.messageHeadline }
    } catch (error) {
      if (error instanceof WorkspaceError) throw error
      if ((error as ApiError)?.errors?.some(({ type }) => type === 'STALE_DATA')) return null
      throw new WorkspaceError('O GitHub não confirmou a gravação. Atualize o quadro e confira se a GitHub App pode gravar nessa branch.')
    }
  }

  return { read, commit }
}

export type GithubRepository = ReturnType<typeof createGithubRepository>

let remote: Promise<GithubRepository> | undefined

export function getGithubRepository(name: string) {
  return remote ??= connect(name).catch((error: unknown) => {
    remote = undefined
    throw error
  })
}

async function connect(name: string) {
  if (!/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(name) || /\/\.{1,2}$/.test(name)) {
    throw new WorkspaceError('Configure TRAMA_GITHUB_REPO no formato organizacao/repositorio.')
  }
  const [owner, repo] = name.split('/')
  const branch = process.env.TRAMA_GITHUB_BRANCH?.trim() || 'main'
  const appId = process.env.TRAMA_GITHUB_APP_ID?.trim()
  const keyFile = process.env.TRAMA_GITHUB_APP_PRIVATE_KEY_FILE?.trim()
  if (!appId || !/^\d+$/.test(appId) || !keyFile) {
    throw new WorkspaceError('Informe o App ID e o caminho da chave PEM da GitHub App no servidor.')
  }

  let privateKey: string
  try {
    privateKey = await readFile(keyFile, 'utf8')
    if (createPrivateKey(privateKey).asymmetricKeyType !== 'rsa') throw new Error('Chave incompatível')
  } catch {
    throw new WorkspaceError('Não foi possível ler uma chave PEM válida da GitHub App. Confira o caminho e as permissões do arquivo.')
  }

  const ServerOctokit = Octokit.defaults({
    userAgent: 'notegit',
    request: {
      fetch: (input: RequestInfo | URL, init?: RequestInit) => {
        const deadline = AbortSignal.timeout(20_000)
        const signal = init?.signal ? AbortSignal.any([init.signal, deadline]) : deadline
        const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined))
        const url = new URL(input instanceof Request ? input.url : input)
        if (url.origin === 'https://api.github.com' && url.pathname !== '/graphql') {
          headers.set('x-github-api-version', apiVersion)
        }
        return fetch(input, { ...init, headers, signal })
      },
    },
  })
  // The SDK renews the installation credential without storing it in the environment.
  const app = new App({ appId, privateKey, Octokit: ServerOctokit })
  try {
    const { data: installation } = await app.octokit.rest.apps.getRepoInstallation({
      owner, repo,
    })
    if (installation.permissions?.contents !== 'write') {
      throw new WorkspaceError('A instalação da GitHub App precisa da permissão Contents: Read and write.')
    }
    const octokit = await app.getInstallationOctokit(installation.id)
    return createGithubRepository({
      rest: octokit.rest,
      graphql: octokit.graphql,
    }, { owner, repo }, branch)
  } catch (error) {
    if (error instanceof WorkspaceError) throw error
    if (status(error) === 401) throw new WorkspaceError('O GitHub recusou as credenciais. Confira se o App ID e a chave PEM pertencem à mesma GitHub App.')
    if (status(error) === 404) throw new WorkspaceError('Instale a GitHub App da empresa com acesso ao repositório configurado.')
    throw new WorkspaceError('Não foi possível localizar a instalação da GitHub App.')
  }
}
