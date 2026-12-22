// Real local API, isolated Git repository and compiled front. See compose.quadros.yaml.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'

test('quadro, campos e cópias sobrevivem ao ciclo completo pelo Git local', async t => {
  const url = 'http://127.0.0.1:3001/'
  const api = 'http://127.0.0.1:8080'
  const browser = await chromium.launch()
  const front = spawn(process.execPath, ['.output/server/index.mjs'], {
    stdio: 'inherit', env: { ...process.env, HOST: '127.0.0.1', PORT: '3001', UAITATU_API_URL: api },
  })
  t.after(async () => { front.kill(); await browser.close() })
  for (let n = 0; n < 100; n++) {
    if (await fetch(url).then(r => r.ok, () => false)) break
    await delay(100)
  }
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.setDefaultTimeout(9000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const button = name => page.getByRole('button', { name, exact: true })
  async function menu(action, name = 'Ações do quadro') {
    await button(name).click()
    await page.getByRole('menuitem', { name: action, exact: true }).click()
  }
  const read = async () => (await (await fetch(api + '/api/workspace')).json()).state.boards
  const original = await read()
  assert.ok(original.length && !original.some(board => board.name === 'Casa'))
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await menu('Novo quadro', 'Quadros')
  await page.getByRole('textbox', { name: 'Nome', exact: true }).fill('Casa')
  await button('Criar quadro').click()
  await page.getByRole('heading', { name: 'Casa', exact: true }).waitFor()
  assert.equal(await page.locator('.column').count(), 3)
  await menu('Configurar quadro')
  await page.getByLabel('Tabelas', { exact: true }).check()
  await page.getByLabel('Descrição', { exact: true }).uncheck()
  await button('Salvar configurações').click()
  await button('Adicionar tarefa em A fazer').click()
  await page.getByRole('textbox', { name: 'Título' }).fill('Lavar roupa')
  await button('Criar tarefa').click()
  await page.getByText('Lavar roupa').waitFor()
  await button('Adicionar tabela em A fazer').click()
  await page.getByLabel('Título da tabela').fill('Feira')
  await button('Adicionar campo').click()
  await page.getByLabel('Nome do campo 2').fill('Valor')
  await page.getByLabel('Tipo do campo 2').selectOption('money')
  await page.getByLabel('Item, linha 1').fill('Pão')
  await page.getByLabel('Valor, linha 1').fill('14,25')
  await button('Criar tabela').click()
  await page.getByText('Feira', { exact: true }).waitFor()
  const source = (await read()).find(b => b.name === 'Casa')
  assert.ok(source.features.tables && !source.features.description)
  assert.equal(source.columns[0].cards[1].table.rows[0][1], '14.25')
  for (const [name, full] of [['Casa dois', true], ['Casa três', false]]) {
    await menu('Copiar quadro')
    await page.getByLabel('Nome da cópia').fill(name)
    if (full) await page.getByLabel('Incluir cartões ativos').check()
    await button('Copiar quadro').click()
    await page.getByRole('heading', { name, exact: true }).waitFor()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('heading', { name, exact: true }).waitFor()
    assert.equal(await page.locator('.task-card').count(), full ? 2 : 0)
    if (full) {
      await page.getByText('Feira', { exact: true }).click()
      await page.getByLabel('Valor, linha 1').fill('0,01')
      await page.getByRole('combobox', { name: 'Coluna', exact: true }).selectOption('concluido')
      await button('Salvar tabela').click()
      await page.getByRole('region', { name: 'Concluído' }).getByText('Feira', { exact: true }).waitFor()
    }
  }
  const boards = await read()
  assert.equal(boards.length, original.length + 3)
  assert.deepEqual(boards.find(b => b.name === 'Casa'), source)
  assert.equal(boards.find(b => b.name === 'Casa dois').columns[2].cards[0].table.rows[0][1], '0.01')
  assert.deepEqual(boards.find(b => b.name === 'Casa três').features, source.features)
  for (const board of original) assert.deepEqual(boards.find(b => b.id === board.id), board)
  assert.deepEqual(errors, [])
})
