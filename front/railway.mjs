// Runtime entry point for the public service. Never proxy an arbitrary or public API.
const { UAITATU_API_URL: api, PORT: port } = process.env
if (!/^http:\/\/[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.railway\.internal:[1-9]\d{0,4}$/.test(api ?? '') ||
    Number(api.split(':').at(-1)) > 65535 || !/^[1-9]\d{0,4}$/.test(port ?? '') || Number(port) > 65535) {
  throw new Error('Confira PORT e o endereço privado da API.')
}
if (Object.keys(process.env).some(name => /^(UAITATU_(?:GITHUB_|CODE_|DATA_|DB_|WEBHOOK_|POSTGRES_)|DATABASE_URL$|PGPASSWORD$)/i.test(name))) {
  throw new Error('O front não deve receber credenciais da API ou do banco.')
}
process.env.NITRO_HOST = '::'
process.env.NITRO_PORT = port
await import('./.output/server/index.mjs')
