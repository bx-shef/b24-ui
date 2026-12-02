// Keep anonymous sessions valid when Docker recreates the container.
import { randomBytes } from 'node:crypto'
import { mkdir, readFile, writeFile, link, unlink } from 'node:fs/promises'
import { join } from 'node:path'

const directory = process.env.CHAT_DATA_DIR || '/app/data'
await mkdir(directory, { recursive: true, mode: 0o700 })

async function readOrCreateSecret(name, bytes) {
  const file = join(directory, name)
  try {
    return await readFile(file, 'utf8')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }

  const temporary = file + '.' + randomBytes(12).toString('hex')
  await writeFile(temporary, randomBytes(bytes).toString('hex'), { flag: 'wx', mode: 0o600 })
  try {
    await link(temporary, file)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  } finally {
    await unlink(temporary)
  }
  return readFile(file, 'utf8')
}

const secrets = { NUXT_APP_SECRET: 48, NUXT_CSURF_ENCRYPT_SECRET: 16, SESSION_SECRET: 48 }
for (const [name, bytes] of Object.entries(secrets)) {
  if (!process.env[name]) process.env[name] = await readOrCreateSecret(name, bytes)
}

await import('./server/index.mjs')
