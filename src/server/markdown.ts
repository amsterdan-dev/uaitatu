import { parse, stringify } from 'yaml'

export function readMarkdown(contents: string) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/.exec(contents)
  if (!match) throw new Error('Cabeçalho YAML ausente no arquivo Markdown.')
  return { metadata: parse(match[1], { maxAliasCount: 0 }) as unknown, description: match[2].trim() }
}

export function writeMarkdown(metadata: object, description: string) {
  return `---\n${stringify(metadata, { lineWidth: 0 })}---\n${description.trim() ? `\n${description.trim()}\n` : ''}`
}
