import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { createServerFn } from '@tanstack/solid-start'
import { deleteCookie, getCookie, setCookie } from '@tanstack/solid-start/server'
import { z } from 'zod'
import { mutation, type Snapshot } from '../model'
import { changeWorkspace, loadWorkspace } from './storage'
import { WorkspaceError } from './workspace-error'

type Result = { state?: Snapshot; board?: string; error?: string; locked?: boolean }
const digest = (value: string) => createHash('sha256').update(value).digest()

function accessKey() {
  const key = process.env.TRAMA_ACCESS_KEY?.trim()
  if (process.env.TRAMA_GITHUB_REPO?.trim() && (!key || key.length < 16)) {
    throw new WorkspaceError('Configure TRAMA_ACCESS_KEY com pelo menos 16 caracteres para usar o GitHub.')
  }
  return key
}

const cookieName = 'trama'
const sessionSeconds = 60 * 60 * 12
const cookieOptions = {
  path: '/', httpOnly: true, sameSite: 'strict' as const,
  secure: process.env.TRAMA_SECURE_COOKIE === 'true',
}

function signature(payload: string, key: string) {
  return createHmac('sha256', key).update(`trama-session:${payload}`).digest('hex')
}

function authorized() {
  const key = accessKey()
  if (!key) return true
  const cookie = getCookie(cookieName)
  if (!cookie || !/^\d+\.[a-f0-9]{32}\.[a-f0-9]{64}$/.test(cookie)) return false
  const separator = cookie.lastIndexOf('.')
  const payload = cookie.slice(0, separator)
  const expires = Number(payload.split('.')[0])
  return expires > Date.now() && timingSafeEqual(
    Buffer.from(cookie.slice(separator + 1), 'hex'), Buffer.from(signature(payload, key), 'hex'),
  )
}

async function perform(action: () => Promise<Result>): Promise<Result> {
  try {
    return await action()
  } catch (error) {
    if (error instanceof WorkspaceError) return { error: error.message }
    console.error('Falha no armazenamento notegit:', (error as Error).name)
    return { error: 'Não foi possível ler ou salvar os arquivos do quadro. Confira o formato do repositório.' }
  }
}

export const getWorkspace = createServerFn({ method: 'GET' }).handler(() => perform(async () => (
  authorized() ? { state: await loadWorkspace() } : { locked: true }
)))

export const saveWorkspace = createServerFn({ method: 'POST' })
  .validator(mutation)
  .handler(({ data }) => perform(async () => (
    authorized() ? changeWorkspace(data) : { locked: true }
  )))

export const signIn = createServerFn({ method: 'POST' })
  .validator(z.string().min(1).max(512))
  .handler(({ data }) => perform(async () => {
    const key = accessKey()
    if (!key || !timingSafeEqual(digest(key), digest(data))) {
      return { locked: true, error: 'Chave de acesso inválida.' }
    }
    const payload = `${Date.now() + sessionSeconds * 1000}.${randomBytes(16).toString('hex')}`
    setCookie(cookieName, `${payload}.${signature(payload, key)}`, { ...cookieOptions, maxAge: sessionSeconds })
    return { state: await loadWorkspace() }
  }))

export const signOut = createServerFn({ method: 'POST' }).handler(async () => {
  const key = accessKey()
  if (key) deleteCookie(cookieName, cookieOptions)
  return { locked: Boolean(key) }
})
