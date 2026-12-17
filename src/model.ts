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
export const columnFile = z.object({ id, name, color: z.enum(colors) })
export const boardFile = z.object({
  schema: z.literal(1),
  id,
  name,
  color: z.enum(colors),
  columns: z.array(columnFile).min(1).max(30),
})
export const taskFile = cardFields.omit({ description: true }).extend({
  id,
  order: z.number().int().nonnegative(),
})

const boardFields = boardFile.pick({ name: true, color: true }).extend({
  description: z.string().max(1000),
})
export const command = z.discriminatedUnion('type', [
  boardFields.extend({ type: z.literal('board.create') }),
  boardFields.extend({ type: z.literal('board.edit'), board: id }),
  z.object({ type: z.literal('board.delete'), board: id }),
  columnFile.omit({ id: true }).extend({ type: z.literal('column.create'), board: id }),
  columnFile.omit({ id: true }).extend({ type: z.literal('column.edit'), board: id, column: id }),
  z.object({ type: z.literal('column.shift'), board: id, column: id, delta: z.union([z.literal(-1), z.literal(1)]) }),
  z.object({ type: z.literal('column.move'), board: id, column: id, before: id.optional() }),
  z.object({ type: z.literal('column.delete'), board: id, column: id }),
  cardFields.extend({ type: z.literal('card.create'), board: id, column: id }),
  cardFields.extend({ type: z.literal('card.edit'), board: id, column: id, card: id, destination: id }),
  z.object({ type: z.literal('card.delete'), board: id, column: id, card: id }),
  z.object({ type: z.literal('card.move'), board: id, column: id, card: id, destination: id, before: id.optional() }),
])
export const mutation = z.object({ revision: z.string().regex(/^[a-f0-9]{40}$/), command })
export type Command = z.infer<typeof command>
export type Color = typeof colors[number]
export type Draft = z.infer<typeof cardFields>
export type Card = z.infer<typeof taskFile> & { description: string }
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

export type Board = Omit<z.infer<typeof boardFile>, 'columns'> & { description: string; columns: Column[] }
export type Commit = { hash: string; subject: string; date: string }
export type Snapshot = {
  revision: string
  boards: Board[]
  commits: Commit[]
  source: { type: 'local' | 'github'; name: string; branch: string; url?: string }
}
