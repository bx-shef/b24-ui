// Keep anonymous sessions valid when Docker recreates the container.
import { randomBytes } from 'node:crypto'
import { mkdir, readFile, writeFile, link, unlink } from 'node:fs/promises'
import { join } from 'node:path'

const directory = process.env.CHAT_DATA_DIR || '/app/data'
await mkdir(directory, { recursive: true, mode: 0o700 })

async function readOrCreateSecret(name) {
  const file = join(directory, name)
  try {
    return await readFile(file, 'utf8')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }

  const temporary = file + '.' + randomBytes(12).toString('hex')
  await writeFile(temporary, randomBytes(48).toString('hex'), { flag: 'wx', mode: 0o600 })
  try {
    await link(temporary, file)
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  } finally {
    await unlink(temporary)
  }
  return readFile(file, 'utf8')
}

for (const name of ['NUXT_APP_SECRET', 'NUXT_CSRF_SECRET', 'SESSION_SECRET']) {
  if (!process.env[name]) process.env[name] = await readOrCreateSecret(name)
}

await import('./server/index.mjs')
