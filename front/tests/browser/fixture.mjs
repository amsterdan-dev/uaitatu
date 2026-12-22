import { createServer } from 'node:http'
import { once } from 'node:events'

const repository = { id: '42', name: 'dados', visibility: 'private', archived: false }
const installation = { id: '7', account: 'equipe', contents: 'write', repositories: [repository] }
const catalog = '/api/github/installations'
const checked = catalog + '/7/repositories/42'
const restored = { ...repository, id: '43', name: 'recuperado' }
const destination = catalog + '/7/repositories/43'
const workspace = checked + '/workspace'

// Only the HTTP boundary is simulated. The compiled UI and TanStack server functions run unchanged.
export async function fixture(port = 0) {
  const api = { github: [], actors: [], requests: [], backups: 0, archive: Buffer.from([35, 32, 118, 50, 10, 0, 254, 255]), errors: [], protected: false, refused: false, signedIn: true, guest: 'read' }
  const columns = [
    { id: 'a-fazer', name: 'A fazer', color: 'violet', cards: [] },
    { id: 'concluido', name: 'Concluído', color: 'green', cards: [] },
  ]
  const original = {
    boards: [{ id: 'tarefas', name: 'Entregas', schema: 1, description: '', color: 'violet', columns }],
    source: { type: 'github', name: 'equipe/dados', branch: 'main' }, prefix: null, commits: [], conflicts: [],
  }
  const server = createServer(async (request, response) => {
    const limit = () => {
      if (api.limit.delay) response.setHeader('retry-after', api.limit.delay)
      api.limit.calls++
      return send({ error: 'detalhe privado' }, 429)
    }
    const send = (value, status = 200) => {
      response.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
      response.end(JSON.stringify(value))
    }
    try {
      const path = request.url
      if (path === '/auth/github/start') {
        api.oauth = { origin: request.headers.origin, method: request.method }
        response.writeHead(302, { location: 'https://github.com/login/oauth/authorize?state=ficticio' })
        return response.end()
      }
      const guest = request.headers.cookie === 'uaitatu.identity=visitante-ficticio'
      const login = guest ? 'ana-teste' : 'bia-teste'
      const signedIn = guest ? api.guest !== 'expired' : api.signedIn
      const allowed = guest ? api.guest !== 'removed' : !api.refused
      const admin = () => guest ? api.guest === 'admin' : !api.refused
      const write = admin() || api.guest === 'write'
      if (path === '/api/session') {
        if (request.method === 'DELETE') {
          if (guest) api.guest = 'expired'
          else api.signedIn = false
          return send({ individual: true, login: null })
        }
        return send({ individual: true, login: signedIn ? login : null })
      }
      if (path === '/api/workspace' && request.method === 'GET') return send({})
      if (path.startsWith('/api/github/')) api.github.push(request.method + ' ' + path)
      if (!signedIn) return send({}, 401)
      if (path === '/api/github/waitlist' || path === '/api/github/links' || path === checked + '/activation') {
        let body = ''
        for await (const chunk of request) body += chunk
        const input = JSON.parse(body)
        if (request.method !== 'POST' || login !== input.login) throw Error('Conta incorreta')
        if (path === '/api/github/waitlist') return send({ login, admission: api.waitlist(input) })
        if (path === '/api/github/links') return send({ login, links: api.links(input) })
        if (!admin() || !['disconnect', 'reconnect'].includes(input.action)) throw Error('Transição indevida')
        api.disconnected = input.action === 'disconnect'
        return send({ login, account: 'equipe', ...repository, access: { read: true, write, admin: true },
          admission: { state: api.disconnected ? 'disconnected' : 'active' } })
      }
      if (api.recovery && !guest && allowed) {
        const copy = api.recovery
        const target = { ...restored, visibility: copy.visibility ?? restored.visibility }
        if (path === catalog) {
          const installations = [{ ...installation, repositories: [repository, target] }]
          if (copy.personalTwin) installations.unshift({ ...installation, id: '8', account: login,
            repositories: [{ ...target, id: '44' }] })
          return send({ login, installations })
        }
        if (path === destination || path === destination + '/activation') {
          const report = { login, account: 'equipe', ...target, access: { read: true, write: true, admin: copy.admin ?? true } }
          if (path === destination + '/activation') {
            let body = ''
            for await (const chunk of request) body += chunk
            const { action, receipt, prefix, acceptsPublic, login: actor } = JSON.parse(body)
            if (!report.access.admin && action !== 'register') return send({}, 403)
            const initialize = copy.format === 'new' && action === 'confirm'
            if (request.method !== 'POST' || actor !== login ||
                (initialize ? !/^[A-Z][A-Z0-9]{1,11}$/.test(prefix ?? '') : prefix !== undefined)) throw Error('Inicialização indevida')
            copy.actions.push(action)
            if (action === 'register' && copy.status === 'available') copy.status = 'waiting'
            else if (action === 'preview' && copy.status === 'released') {
              if (copy.incompatible) return send({ title: 'Há outros arquivos no repositório.' }, 422)
              report.preview = { branch: 'main', protected: !!copy.protected, format: copy.format,
                boards: copy.format === 'new' ? 0 : 1, receipt: 'recibo-copia' }
            } else if (action === 'confirm' && copy.status === 'released' && receipt === 'recibo-copia') {
              if (target.visibility === 'public' && acceptsPublic !== true) throw Error('Faltou o aceite público')
              if (copy.stale) return send({}, 409)
              if (initialize) copy.initialized = prefix
              copy.status = 'active'
            } else throw Error('Transição inesperada na cópia')
          }
          return send({ ...report, admission: { state: copy.status, position: copy.status === 'waiting' ? 1 : null } })
        }
      }
      const isCopy = path === destination + '/workspace' || path === destination + '/workspace/commands'
      if (isCopy) {
        if (guest || !allowed || api.recovery?.status !== 'active') throw Error('Cópia indisponível')
        if (!api.recovery.state) {
          api.recovery.state = structuredClone(original)
          if (api.recovery.initialized) {
            api.recovery.state.boards = []
            api.recovery.state.prefix = api.recovery.initialized
          }
          api.recovery.state.source.name = 'equipe/recuperado'
        }
      }
      const state = isCopy ? api.recovery.state : original
      const protectedBranch = () => isCopy ? !!api.recovery.protected : api.protected
      const selected = isCopy ? destination + '/workspace' : workspace
      const revision = () => state.commits[0]?.hash ?? 'a'.repeat(40)
      const binding = () => (isCopy ? 'recuperado-' : 'leitura-') + login + '-' + revision()
      const snapshot = (login, write) => ({
        login, draftOwner: guest ? "guest" : "owner", state: { ...state, revision: revision() }, binding: binding(), board: state.boards[0]?.id ?? null,
        workspaceAccess: { canWrite: write && !protectedBranch(), branchProtected: protectedBranch(), canBackup: admin() },
      })
      if (path === catalog) return send({ login, installations: allowed ? [installation] : [] })
      if (path === checked && !allowed) return send({}, 404)
      if (path === checked) return send({ login, account: 'equipe', ...repository,
        access: { read: true, write, admin: admin() }, admission: { state: 'active' } })
      if (path === selected && api.limit) {
        api.limit.reads++
        if (api.limit.action === 'read') return limit()
      }
      if (path === selected && request.method === 'GET') return allowed ? send(snapshot(login, write)) : send({}, 403)
      if (path === workspace + '/migration' && request.method === 'POST') {
        if (!admin() || !allowed || protectedBranch()) return send({}, 403)
        let payload = ''
        for await (const chunk of request) payload += chunk
        const { revision: base, binding: proof, prefix, receipt } = JSON.parse(payload)
        if (base !== revision() || proof !== binding() || prefix !== 'FIN') throw Error('Base incorreta')
        if (!receipt) return send({ login, migration: { file: 'quadros/workspace.json', contents: '{"schema":2}', revision: base, receipt: 'ficticio' } })
        if (receipt !== 'ficticio') throw Error('Confirmação incorreta')
        api.migrated = true
        state.prefix = prefix
        return send({ login, migrated: true })
      }
      if (![selected + '/commands', workspace + '/backup'].includes(path) || request.method !== 'POST') throw Error('Destino inesperado')
      let body = ''
      for await (const chunk of request) body += chunk
      const change = JSON.parse(body)
      if (change.revision !== revision() || change.binding !== binding()) throw Error('Origem ou revisão incorreta')
      if (path === workspace + '/backup') {
        api.backups++
        server.emit('backup')
        if (!admin()) return send({}, 403)
        if (api.beforeBackup) await api.beforeBackup()
        if (!admin()) return send({}, 403)
        if (api.limit?.action === 'backup') return limit()
        if (api.backupStatus) return send({ error: 'detalhe privado' }, api.backupStatus)
        response.writeHead(200, {
          'content-type': 'application/octet-stream', 'content-length': api.archive.length, 'cache-control': 'no-store',
          'content-disposition': 'attachment; filename=uaitatu-' + revision() + '.bundle',
        })
        return response.end(api.archive)
      }
      const c = change.command
      api.actors.push(login)
      api.requests.push(c)
      if (isCopy) api.recovery.writes = (api.recovery.writes ?? 0) + 1
      if (api.limit?.action === 'write') return limit()
      if (api.beforeWrite) await api.beforeWrite(c, state)
      if (!allowed || !write || protectedBranch()) return send({}, 403)
      if (c.type === 'board.create' && !state.boards.length && c.name === 'Entregas') {
        state.boards.push({ id: 'entregas', name: c.name, color: c.color, description: c.description,
          schema: 1, columns: structuredClone(columns) })
      } else {
        const board = state.boards.find(item => item.id === c.board)
        if (c.board !== board?.id || (!['board.configure','board.copy','flow.set','card.reopen','column.create','card.create'].includes(c.type) && c.column !== 'a-fazer')) throw Error('Quadro ou coluna incorretos')
        const [source, target] = board.columns
        if (c.type === 'board.configure') {
          board.features = c.features
        } else if (c.type === 'board.copy') {
          const copy = structuredClone(board)
          copy.id = 'copia-' + state.boards.length
          copy.name = c.name
          for (const col of copy.columns) {
            if (!c.includeCards) col.cards = []
            for (const card of col.cards) card.id = 'copia-' + card.id
          }
          state.boards.push(copy)
        } else if (c.type === 'column.create') {
          if (!c.name || c.column || board.columns.length >= 30) throw Error('Coluna inválida')
          board.columns.push({ id: 'etapa-' + (board.columns.length + 1), name: c.name, color: c.color, cards: [] })
        } else if (c.type === 'flow.set') {
          board.flow = { rules: c.automation, closed: [], collaborators: {}, dependencies: {}, notices: {} }
        } else if (c.type === 'card.close') {
          api.closed = source.cards.shift()
          board.flow.closed.push({ ...api.closed, column: source.id, reason: c.reason, at: '2026-12-18', revision: revision() })
        } else if (c.type === 'card.reopen') {
          const original = api.originals?.get(c.card) ?? api.closed
          if (c.card !== original?.id || !board.flow.closed.some(item => item.id === c.card)) throw Error('Tarefa incorreta')
          board.flow.closed = board.flow.closed.filter(item => item.id !== c.card)
          board.columns.find(col => col.id === c.destination).cards.push(original)
        } else if (c.type === 'card.ignore') {
          const card = source.cards.find(item => item.id === c.card)
          if (!board.flow.notices[card.reference]) throw Error('Aviso incorreto')
          delete board.flow.notices[card.reference]
        } else if (c.type === 'card.edit') {
          const item = source.cards.find(card => card.id === c.card)
          Object.assign(item, c)
          if (c.destination !== source.id) {
            source.cards.splice(source.cards.indexOf(item), 1)
            board.columns.find(col => col.id === c.destination).cards.push(item)
          }
        } else if (c.type === 'card.create') {
          const reference = state.prefix && !c.table ? state.prefix + '-1' : null
          const destination = board.columns.find(item => item.id === c.column)
          if (!destination) throw Error('Destino incorreto')
          destination.cards.push({ ...c, id: c.requestId, order: 0, reference })
        } else if (c.type === 'card.move' && c.destination === 'concluido' && c.card === source.cards[0]?.id) {
          target.cards.push(source.cards.shift())
        } else throw Error('Comando inesperado')
      }
      state.commits.unshift({
        hash: (state.commits.length + 11).toString(16).padStart(40, '0'),
        subject: c.type === 'board.create' ? 'Criar quadro fictício' :
          c.type === 'column.create' ? 'Criar coluna fictícia' :
          c.type === 'card.move' ? 'Mover tarefa fictícia' : 'Criar tarefa fictícia',
        date: '2026-12-18T00:00:00Z',
      })
      if (api.lostResponse) return send({}, 503)
      send({ ...snapshot(login, write), board: c.type === 'board.copy' ? state.boards.at(-1).id : state.boards[0].id })
    } catch (error) {
      api.errors.push(error.message)
      send({}, 500)
    }
  })
  api.waitForBackup = () => once(server, 'backup', { signal: AbortSignal.timeout(8000) })
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  api.url = 'http://127.0.0.1:' + server.address().port
  api.close = async () => {
    const closed = once(server, 'close')
    server.close()
    server.closeAllConnections()
    await closed
  }
  return api
}
