import { z } from 'zod'

export const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/)
export const colors = ['violet', 'blue', 'green', 'amber', 'pink', 'slate'] as const
export const priorities = ['none', 'low', 'medium', 'high'] as const
const name = z.string().trim().min(1).max(100)
export const cardFields = z.object({
  title: name,
  description: z.string().max(30000),
  assignee: z.string().trim().max(80),
  tag: z.string().trim().max(32),
  priority: z.enum(priorities),
  due: z.union([z.literal(''), z.iso.date()]),
})
export const maxColumns = 30
export const columnFile = z.object({ id, name, color: z.enum(colors) })
export const boardFile = z.object({
  schema: z.literal(1),
  id,
  name,
  color: z.enum(colors),
  columns: z.array(columnFile).min(1).max(maxColumns),
})
export const taskFile = cardFields.omit({ description: true }).extend({
  id,
  order: z.number().int().nonnegative(),
})

const features = z.object({
  tasks: z.boolean(), tables: z.boolean(), description: z.boolean(), assignee: z.boolean(),
  priority: z.boolean(), due: z.boolean(), tag: z.boolean(), advanced: z.boolean(), totals: z.boolean(),
}).refine(value => value.tasks || value.tables)
export type BoardFeatures = z.infer<typeof features>
export function featuresOf(board?: Board): BoardFeatures {
  return board?.features ?? { tasks: true, tables: false, description: true, assignee: true,
    priority: true, due: true, tag: true, advanced: true, totals: true }
}
const table = z.object({
  fields: z.array(z.object({
    name: z.string().trim().min(1).max(40), type: z.enum(['text', 'number', 'date', 'money', 'check']), sum: z.boolean(),
  })).min(1).max(8),
  rows: z.array(z.array(z.string().max(240)).max(8)).max(100),
})
export type CardTable = z.infer<typeof table>

const boardFields = boardFile.pick({ name: true, color: true }).extend({
  description: z.string().max(1000),
})
const steps = z.array(z.string()).nullable().optional()
const automation = z.object({
  progress: z.string(), review: z.string(), approved: z.string(), reopen: z.string(),
  blockDependencies: z.boolean(), enabled: z.boolean(), close: z.boolean(), assign: z.boolean(), collaborate: z.boolean(),
  protectMove: steps, protectClose: steps, disabled: steps, destinations: z.record(z.string(), id).nullable().optional(),
})
export type Automation = z.infer<typeof automation>
type Flow = {
  rules: Automation
  closed: { id: string; reference: string; title: string; assignee: string; reason: string; original?: string; column: string; at: string; revision: string }[]
  notices: Record<string, string>
  collaborators: Record<string, string[]>
  dependencies: Record<string, string[]>
}
const task = z.object({ board: id, column: id, card: id })
export const command = z.discriminatedUnion('type', [
  z.object({ type: z.literal('flow.set'), board: id, automation }),
  task.extend({ type: z.literal('card.dependencies'), dependencies: z.array(z.string()).max(100) }),
  task.extend({ type: z.literal('card.ignore') }),
  task.extend({ type: z.literal('card.close'), reason: z.string(), original: z.string().optional() }),
  z.object({ type: z.literal('card.reopen'), board: id, card: id, destination: id }),
  z.object({ type: z.literal('board.configure'), board: id, features }),
  z.object({ type: z.literal('board.copy'), board: id, name, includeCards: z.boolean() }),
  boardFields.extend({ type: z.literal('board.create') }),
  boardFields.extend({ type: z.literal('board.edit'), board: id }),
  z.object({ type: z.literal('board.delete'), board: id }),
  columnFile.omit({ id: true }).extend({ type: z.literal('column.create'), board: id }),
  columnFile.omit({ id: true }).extend({ type: z.literal('column.edit'), board: id, column: id }),
  z.object({ type: z.literal('column.shift'), board: id, column: id, delta: z.union([z.literal(-1), z.literal(1)]) }),
  z.object({ type: z.literal('column.move'), board: id, column: id, before: id.optional() }),
  z.object({ type: z.literal('column.delete'), board: id, column: id }),
  cardFields.extend({ table: table.optional(), type: z.literal('card.create'), requestId: z.uuid(), board: id, column: id }),
  cardFields.extend({ table: table.optional(), type: z.literal('card.edit'), board: id, column: id, card: id, destination: id }),
  z.object({ type: z.literal('card.delete'), board: id, column: id, card: id }),
  z.object({ type: z.literal('card.move'), board: id, column: id, card: id, destination: id, before: id.optional() }),
])
export const mutation = z.object({ revision: z.string().regex(/^[a-f0-9]{40}$/), command })
export type Command = z.infer<typeof command>
export type Color = typeof colors[number]
export type Draft = z.infer<typeof cardFields>
export type Card = z.infer<typeof taskFile> & { description: string; reference?: string | null; table?: CardTable | null }
export type Column = z.infer<typeof columnFile> & { cards: Card[] }

export function reorderColumns(columns: Column[], column: string, before?: string) {
  const source = columns.findIndex(({ id }) => id === column)
  const target = before ? columns.findIndex(({ id }) => id === before) : columns.length
  if (source < 0 || target < 0) return undefined

  const destination = target > source ? target - 1 : target
  if (destination === source) return columns

  const reordered = [...columns]
  const [moved] = reordered.splice(source, 1)
  reordered.splice(destination, 0, moved)
  return reordered
}

export type Board = Omit<z.infer<typeof boardFile>, 'columns'> & { description: string; columns: Column[]; features?: BoardFeatures; flow?: Flow }
export type Commit = { hash: string; subject: string; date: string }
export type Snapshot = {
  revision: string
  prefix: string | null
  conflicts: string[]
  boards: Board[]
  commits: Commit[]
  source: { type: 'local' | 'github'; name: string; branch: string; url?: string }
}

export type Installation = {
  id: string
  account: string
  contents: string | null
  repositories: { id: string; name: string; visibility: 'private' | 'internal' | 'public'; archived: boolean }[]
}

export type RepositoryAccess = { read: boolean; write: boolean; admin: boolean }

export type RepositoryReview = {
  access: RepositoryAccess
  account: string
  name: string
  visibility: 'private' | 'public' | 'internal'
  admission: { state: 'available' | 'waiting' | 'released' | 'active' | 'disconnected' | 'blocked'; position: number | null }
  preview?: { branch: string; protected: boolean; format: 'legacy' | 'current' | 'new'; boards: number; receipt: string } | null
}

export type WorkspaceSelection = { installation: string; repository: string; login: string }
export type WorkspaceAccess = { canWrite: boolean; branchProtected: boolean; canBackup: boolean }

export type LinkAction = 'workspace' | 'project' | 'both'
export type LinkStatus = 'pending' | 'active' | 'rejected' | 'revoked' | 'disconnected'
export type LinkRow = { key: string; receipt: string; state: LinkStatus }
export type LinkPanel =
  | { state: 'disabled' }
  | { state: 'blocked'; reason: string }
  | { state: 'configuration'; projects: string[] }
  | { state: 'list'; repositoryId: string; items: LinkRow[]
      processing?: { state: 'starting' | 'disabled' | 'ok' | 'limited' | 'gap' | 'paused' | 'delayed'; checkedAt: string | null } | null }
  | { state: 'review'; key: string | null; status: LinkStatus | 'new'; configured: boolean; protected: boolean
      visibility: 'private' | 'public'; peer: string | null; details?: { title: boolean; link: boolean } | null; targets?: string[] | null; actions: LinkAction[]; receipt: string }
  | { state: LinkStatus; key: string }
