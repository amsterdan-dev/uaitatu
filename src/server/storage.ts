import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { boardFile, id, reorderColumns, taskFile, type Board, type Card, type Column, type Command, type Snapshot } from '../model'
import { defaultColumns, demoBoards } from './demo'
import { getGithubRepository, isWorkspaceFile, type GithubRepository, type RemoteFileChanges } from './github'
import { readMarkdown, writeMarkdown } from './markdown'
import { WorkspaceError } from './workspace-error'

const exec = promisify(execFile)
const dataDirectory = resolve(process.env.TRAMA_DATA_DIR || '.kanban-data')
const boardRoot = 'quadros'
type Checkout = { dir: string; source: Snapshot['source'] }
type Input = { revision: string; command: Command }

function git(dir: string, args: string[]) {
  const settings: Record<string, string> = {
    'core.hooksPath': '/dev/null',
    'user.name': 'notegit',
    'user.email': 'notegit@users.noreply.github.com',
  }
  const env = { ...process.env, LC_ALL: 'C', GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_COUNT: String(Object.keys(settings).length) }
  Object.entries(settings).forEach(([key, value], index) => {
    Object.assign(env, { [`GIT_CONFIG_KEY_${index}`]: key, [`GIT_CONFIG_VALUE_${index}`]: value })
  })
  return exec('git', args, { cwd: dir, env, timeout: 30000, maxBuffer: 8 * 1024 * 1024 })
}

function cardPath(dir: string, board: string, column: string, card: string) {
  return join(dir, boardRoot, board, column, `${card}.md`)
}

async function writeBoard(dir: string, board: Board, old?: Board) {
  const base = join(dir, boardRoot, board.id)
  await mkdir(base, { recursive: true })
  const { description, columns, ...metadata } = board
  const boardText = writeMarkdown({
    ...metadata,
    columns: columns.map(({ id, name, color }) => ({ id, name, color })),
  }, description)
  await writeFile(join(base, 'quadro.md'), boardText)

  for (const column of columns) {
    const folder = join(base, column.id)
    await mkdir(folder, { recursive: true })
    if (!old?.columns.some(({ id }) => id === column.id)) {
      await writeFile(join(folder, '.gitkeep'), '', { flag: 'wx' }).catch(ignoreExisting)
    }
    const previousColumn = old?.columns.find(({ id }) => id === column.id)
    for (const item of column.cards) {
      const previous = previousColumn?.cards.find(({ id }) => id === item.id)
      if (previous && JSON.stringify(previous) === JSON.stringify(item)) continue
      const previousLocation = old?.columns.find((candidate) => candidate.id !== column.id
        && candidate.cards.some((card) => card.id === item.id && JSON.stringify(card) === JSON.stringify(item)))
      const destination = cardPath(dir, board.id, column.id, item.id)
      if (previousLocation) {
        await copyFile(cardPath(dir, board.id, previousLocation.id, item.id), destination)
      } else {
        const { description, ...fields } = item
        await writeFile(destination, writeMarkdown(fields, description))
      }
    }
  }
  if (old) await removeOldFiles(dir, old, board)
}

function ignoreExisting(error: NodeJS.ErrnoException) {
  if (error.code !== 'EEXIST') throw error
}

async function removeOldFiles(dir: string, old: Board, next?: Board) {
  const base = join(dir, boardRoot, old.id)
  for (const column of old.columns) {
    const current = next?.columns.find(({ id }) => id === column.id)
    for (const card of column.cards) {
      if (!current?.cards.some(({ id }) => id === card.id)) {
        await rm(cardPath(dir, old.id, column.id, card.id), { force: true })
      }
    }
    if (!current) await rm(join(base, column.id, '.gitkeep'), { force: true })
  }
  if (!next) await rm(join(base, 'quadro.md'), { force: true })
}

async function list(dir: string) {
  try {
    return await readdir(dir, { withFileTypes: true })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

const folderName = (value: string) => value.replace(/-/g, ' ').replace(/^./, (first) => first.toUpperCase())

function readCard(contents: string, name: string, order: number): Card {
  if (/^---\r?\n/.test(contents)) {
    const raw = readMarkdown(contents)
    return { ...taskFile.parse(raw.metadata), description: raw.description }
  }
  const heading = /^#\s+([^\r\n]+)(?:\r?\n|$)/.exec(contents.trimStart())
  return {
    id: id.parse(name), title: (heading?.[1].trim() || folderName(name)).slice(0, 100),
    description: heading ? contents.trimStart().slice(heading[0].length).trim() : contents.trim(),
    order, assignee: '', tag: '', priority: 'none', due: '',
  }
}

async function readBoards(dir: string) {
  const base = join(dir, boardRoot)
  const boards: Board[] = []
  for (const folder of await list(base)) {
    if (!folder.isDirectory() || !id.safeParse(folder.name).success) continue
    const path = join(base, folder.name)
    const entries = await list(path)
    const detected: Column[] = []
    for (const entry of entries) {
      if (!entry.isDirectory() || !id.safeParse(entry.name).success) continue
      const files = await list(join(path, entry.name))
      if (files.some((file) => file.isFile() && (file.name === '.gitkeep' || file.name.endsWith('.md')))) {
        detected.push({ id: entry.name, name: folderName(entry.name), color: 'slate', cards: [] })
      }
    }
    const hasManifest = entries.some((entry) => entry.name === 'quadro.md' && entry.isFile())
    if (!hasManifest && !detected.length) continue
    const manifest = hasManifest
      ? readMarkdown(await readFile(join(path, 'quadro.md'), 'utf8'))
      : { metadata: { schema: 1, id: folder.name, name: folderName(folder.name), color: 'violet', columns: detected }, description: '' }
    const data = boardFile.parse(manifest.metadata)
    for (const column of detected) {
      if (!data.columns.some(({ id }) => id === column.id)) data.columns.push(column)
    }
    if (data.id !== folder.name || new Set(data.columns.map(({ id }) => id)).size !== data.columns.length) {
      throw new WorkspaceError(`Confira os identificadores no quadro ${folder.name}.`)
    }
    const seenCards = new Set<string>()
    const columns: Column[] = []
    for (const column of data.columns) {
      const cards: Card[] = []
      const columnDir = join(path, column.id)
      for (const file of (await list(columnDir)).sort((a, b) => a.name.localeCompare(b.name))) {
        if (!file.isFile() || !file.name.endsWith('.md')) continue
        const item = readCard(await readFile(join(columnDir, file.name), 'utf8'), file.name.slice(0, -3), cards.length)
        if (`${item.id}.md` !== file.name || seenCards.has(item.id)) {
          throw new WorkspaceError(`Confira o identificador do cartão ${file.name} no quadro ${data.name}.`)
        }
        seenCards.add(item.id)
        cards.push(item)
      }
      cards.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
      columns.push({ ...column, cards })
    }
    boards.push({ ...data, description: manifest.description, columns })
  }
  return boards.sort((a, b) => {
    if (a.id === 'infraestrutura') return -1
    if (b.id === 'infraestrutura') return 1
    return a.name.localeCompare(b.name, 'pt-BR')
  })
}

let localInit: Promise<string> | undefined
function localRepository() {
  return localInit ??= initializeLocal().catch((error) => {
    localInit = undefined
    throw error
  })
}

async function initializeLocal() {
  await mkdir(dataDirectory, { recursive: true, mode: 0o700 })
  const repo = join(dataDirectory, 'repo.git')
  if ((await list(repo)).some((entry) => entry.name === 'HEAD')) return repo
  const staging = await mkdtemp(join(dataDirectory, 'setup-'))
  try {
    const bare = join(staging, 'repo.git')
    await git(staging, ['init', '--bare', '--initial-branch=main', bare])
    await git(staging, ['init', '--initial-branch=main'])
    for (const board of demoBoards()) await writeBoard(staging, board)
    await git(staging, ['add', '--', boardRoot])
    await git(staging, ['commit', '-m', 'Criar quadros de demonstração'])
    await git(staging, ['push', bare, 'HEAD:refs/heads/main'])
    await rename(bare, repo).catch(async (error: NodeJS.ErrnoException) => {
      if (!(await list(repo)).some((entry) => entry.name === 'HEAD')) throw error
    })
    return repo
  } finally {
    await rm(staging, { recursive: true, force: true })
  }
}

async function inWorkspace<T>(callback: (dir: string) => Promise<T>) {
  const dir = await mkdtemp(join(tmpdir(), 'trama-workspace-'))
  try {
    return await callback(dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

function localCheckout<T>(callback: (checkout: Checkout) => Promise<T>) {
  return inWorkspace(async (dir) => {
    const location = pathToFileURL(await localRepository()).href
    await git(dir, ['clone', '--quiet', '--depth', '40', '--single-branch', '--branch', 'main', '--', location, '.'])
    return callback({ dir, source: { type: 'local', name: 'Repositório local', branch: 'main' } })
  })
}

async function localSnapshot({ dir, source }: Checkout): Promise<Snapshot> {
  const { stdout } = await git(dir, ['ls-files', '--stage', '-z', '--', boardRoot])
  if (stdout.split('\0').some((entry) => /^(120000|160000) /.test(entry))) {
    throw new WorkspaceError('A pasta quadros contém links simbólicos ou submódulos. Use apenas arquivos e pastas comuns.')
  }
  const [{ stdout: revision }, { stdout: log }, boards] = await Promise.all([
    git(dir, ['rev-parse', 'HEAD']),
    git(dir, ['log', '-20', '--format=%H%x1f%aI%x1f%s', '--', boardRoot]),
    readBoards(dir),
  ])
  return {
    revision: revision.trim(), boards, source,
    commits: log.trim().split('\n').filter(Boolean).map((line) => {
      const [hash, date, ...subject] = line.split('\x1f')
      return { hash, date, subject: subject.join(' ') }
    }),
  }
}

const slug = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 45).replace(/-$/, '') || 'item'

function uniqueId(name: string, siblings: { id: string }[]) {
  const base = slug(name)
  return siblings.some(({ id }) => id === base) ? `${base}-${randomUUID().slice(0, 8)}` : base
}

function required<T>(value: T | undefined, error: string) {
  if (!value) throw new WorkspaceError(error)
  return value
}

function placeCard(board: Board, from: Column, card: Card, destination: string, before?: string) {
  const target = required(board.columns.find(({ id }) => id === destination), 'Coluna de destino indisponível.')
  if (before === card.id) return
  const index = target.cards.findIndex(({ id }) => id === before)
  if (before && index < 0) throw new WorkspaceError('A posição do cartão mudou. Atualize o quadro.')
  from.cards = from.cards.filter(({ id }) => id !== card.id)
  const insertionIndex = before ? target.cards.findIndex(({ id }) => id === before) : target.cards.length
  target.cards.splice(insertionIndex, 0, card)
}

async function applyCommand(dir: string, boards: Board[], command: Command) {
  if (command.type === 'board.create') {
    const board: Board = {
      schema: 1, id: uniqueId(command.name, boards), name: command.name, color: command.color,
      description: command.description, columns: defaultColumns(),
    }
    if ((await list(join(dir, boardRoot))).some((entry) => entry.name === board.id)) {
      board.id = `${board.id}-${randomUUID().slice(0, 8)}`
    }
    await writeBoard(dir, board)
    return { board: board.id, title: `Criar quadro: ${board.name}` }
  }

  const old = required(boards.find(({ id }) => id === command.board), 'Quadro indisponível.')
  if (command.type === 'board.delete') {
    await removeOldFiles(dir, old)
    return { board: undefined, title: `Excluir quadro: ${old.name}` }
  }
  const board = structuredClone(old)
  let title: string
  if (command.type === 'board.edit') {
    board.name = command.name
    board.description = command.description
    board.color = command.color
    title = `Editar quadro: ${board.name}`
  } else if (command.type === 'column.create') {
    if (board.columns.length >= 30) throw new WorkspaceError('O quadro já tem 30 colunas.')
    const existing = await list(join(dir, boardRoot, board.id))
    const columnId = uniqueId(command.name, existing.map(({ name }) => ({ id: name })).concat(board.columns))
    board.columns.push({ id: columnId, name: command.name, color: command.color, cards: [] })
    title = `Criar coluna: ${command.name}`
  } else {
    const column = required(board.columns.find(({ id }) => id === command.column), 'Coluna indisponível.')
    switch (command.type) {
      case 'column.edit':
        column.name = command.name
        column.color = command.color
        title = `Editar coluna: ${column.name}`
        break
      case 'column.shift': {
        const index = board.columns.indexOf(column)
        const other = board.columns[index + command.delta]
        if (other) {
          board.columns[index] = other
          board.columns[index + command.delta] = column
        }
        title = `Reordenar coluna: ${column.name}`
        break
      }
      case 'column.move':
        board.columns = required(reorderColumns(board.columns, column.id, command.before), 'A posição da coluna mudou. Atualize o quadro.')
        title = `Reordenar coluna: ${column.name}`
        break
      case 'column.delete':
        if (column.cards.length) throw new WorkspaceError('Mova as tarefas antes de excluir a coluna.')
        if (board.columns.length === 1) throw new WorkspaceError('O quadro precisa de pelo menos uma coluna.')
        board.columns = board.columns.filter(({ id }) => id !== column.id)
        title = `Excluir coluna: ${column.name}`
        break
      case 'card.create': {
        const { title: name, description, tag, assignee, priority, due } = command
        column.cards.push({ id: randomUUID(), order: column.cards.length, title: name, description, tag, assignee, priority, due })
        title = `Criar tarefa: ${name}`
        break
      }
      default: {
        const card = required(column.cards.find(({ id }) => id === command.card), 'Tarefa indisponível.')
        if (command.type === 'card.delete') {
          column.cards = column.cards.filter(({ id }) => id !== card.id)
          title = `Excluir tarefa: ${card.title}`
        } else if (command.type === 'card.move') {
          placeCard(board, column, card, command.destination, command.before)
          title = `Mover tarefa: ${card.title}`
        } else {
          const { title: name, description, tag, assignee, priority, due } = command
          Object.assign(card, { title: name, description, tag, assignee, priority, due })
          if (column.id !== command.destination) placeCard(board, column, card, command.destination)
          title = `Editar tarefa: ${card.title}`
        }
      }
    }
  }
  board.columns.forEach((column) => column.cards.forEach((card, order) => { card.order = order }))
  await writeBoard(dir, board, old)
  return { board: board.id, title }
}

async function materialize(dir: string, files: Map<string, string>) {
  for (const [path, content] of files) {
    const target = join(dir, path)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, Buffer.from(content, 'base64'))
  }
}

async function remoteChanges(dir: string, before: Map<string, string>): Promise<RemoteFileChanges> {
  const base = join(dir, boardRoot)
  const remaining = new Set(before.keys())
  const additions: RemoteFileChanges['additions'] = []
  const entries = await readdir(base, { recursive: true, withFileTypes: true })
  for (const entry of entries) {
    if (!entry.isFile()) continue
    const fullPath = join(entry.parentPath, entry.name)
    if (!isWorkspaceFile(relative(base, fullPath).split(sep).join('/'))) continue
    const path = relative(dir, fullPath).split(sep).join('/')
    const contents = (await readFile(fullPath)).toString('base64')
    remaining.delete(path)
    if (before.get(path) !== contents) additions.push({ path, contents })
  }
  return { additions, deletions: Array.from(remaining, (path) => ({ path })) }
}

async function remoteSnapshot(store: GithubRepository) {
  const { files, ...state } = await store.read()
  return inWorkspace(async (dir): Promise<Snapshot> => {
    await materialize(dir, files)
    return { ...state, boards: await readBoards(dir) }
  })
}

const staleMessage = 'O repositório mudou desde a última leitura. Confira o quadro atualizado e tente de novo.'
const conflictMessage = 'Outra alteração chegou primeiro. O quadro foi atualizado.'

async function changeRemoteWorkspace(store: GithubRepository, input: Input) {
  const { files, ...initial } = await store.read()
  return inWorkspace(async (dir) => {
    await materialize(dir, files)
    const state: Snapshot = { ...initial, boards: await readBoards(dir) }
    if (state.revision !== input.revision) return { state, error: staleMessage }

    const change = await applyCommand(dir, state.boards, input.command)
    const changes = await remoteChanges(dir, files)
    if (!changes.additions.length && !changes.deletions.length) return { state, board: change.board }

    const saved = await store.commit(state.revision, change.title, changes)
    if (!saved) return { state: await remoteSnapshot(store), error: conflictMessage }
    return {
      board: change.board,
      state: {
        ...state,
        revision: saved.hash,
        boards: await readBoards(dir),
        commits: [saved, ...state.commits].slice(0, 20),
      },
    }
  })
}

export async function loadWorkspace() {
  const name = process.env.TRAMA_GITHUB_REPO?.trim()
  return name ? remoteSnapshot(await getGithubRepository(name)) : localCheckout(localSnapshot)
}

export async function changeWorkspace(input: Input) {
  const name = process.env.TRAMA_GITHUB_REPO?.trim()
  if (name) return changeRemoteWorkspace(await getGithubRepository(name), input)
  return localCheckout(async (repo) => {
    const state = await localSnapshot(repo)
    if (state.revision !== input.revision) return { state, error: staleMessage }

    const change = await applyCommand(repo.dir, state.boards, input.command)
    await git(repo.dir, ['add', '--', boardRoot])
    const { stdout } = await git(repo.dir, ['diff', '--cached', '--name-only'])
    if (stdout.trim()) {
      await git(repo.dir, ['commit', '-m', change.title])
      try {
        await git(repo.dir, ['push', 'origin', `HEAD:refs/heads/${repo.source.branch}`])
      } catch (error) {
        const detail = String((error as { stderr?: string }).stderr || '')
        if (/non-fast-forward|fetch first|cannot lock ref|stale info/.test(detail)) {
          return { state: await loadWorkspace(), error: conflictMessage }
        }
        throw new WorkspaceError('Falha ao salvar no repositório Git local.')
      }
    }
    return { state: await localSnapshot(repo), board: change.board }
  })
}
