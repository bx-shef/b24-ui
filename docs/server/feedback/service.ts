import { createHash, randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { createRateLimiter } from '../utils/chatGuard'
import { repository, deliver, issueDigest } from './github'
import { reportFor } from './report'

const hash = (value: string) => createHash('sha256').update(value).digest('hex')
const limit = createRateLimiter({ perKey: 3, global: 10, daily: 50 })

function token() {
  if (process.env.FEEDBACK_ENABLED === 'true' && process.env.FEEDBACK_GITHUB_REPOSITORY === repository) {
    return process.env.FEEDBACK_GITHUB_TOKEN?.trim()
  }
}

let connection: DatabaseSync | undefined
function database() {
  if (connection) return connection
  const db = new DatabaseSync(process.env.FEEDBACK_DATABASE || '/feedback/state.sqlite')
  db.exec(`
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY, digest TEXT NOT NULL, marker TEXT NOT NULL, payload TEXT NOT NULL,
      created INTEGER NOT NULL, number INTEGER
    );
    CREATE INDEX IF NOT EXISTS reports_created ON reports(created);
  `)
  connection = db
  return db
}

export function feedbackEnabled() {
  if (!token()) return false
  try {
    database()
    return true
  } catch {
    return false
  }
}

export async function agentFeedback(input: unknown, components: string[], address: string) {
  const credential = token()
  if (!credential) return { status: 'disabled' }
  const report = reportFor(input, components)
  if (!report) return { status: 'invalid' }
  const { data, title, body } = report
  const id = hash(data.feedbackId.toLowerCase())
  const digest = hash(JSON.stringify([data.kind, data.tool, data.component, data.expected, data.result, data.code]))
  const db = database()
  const row = db.prepare('SELECT * FROM reports WHERE id=?').get(id)
  if (row && row.digest !== digest) return { status: 'conflict' }
  if (row?.number) return { status: 'sent', issueNumber: row.number }
  if (!limit.hit(address).ok) return { status: 'rate_limited' }

  const created = Date.now()
  const marker = row ? String(row.marker) : randomUUID()
  if (!row) {
    // Commit the claim and enforce the rolling public issue budget before network I/O.
    // A crash after this point permits reconciliation only, never a second automatic POST.
    const claim = db.prepare(`
      INSERT OR IGNORE INTO reports (id,digest,marker,payload,created)
      SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM reports WHERE created>=?) < 20
    `).run(id, digest, marker, issueDigest(title, body), created, created - 86400000)
    if (!claim.changes) return { status: db.prepare('SELECT 1 FROM reports WHERE id=?').get(id) ? 'unknown' : 'rate_limited' }
  }
  const result = await deliver(credential, marker, row ? { digest: String(row.payload) } : { title, body })
  if (result.status === 'sent') {
    db.prepare('UPDATE reports SET number=? WHERE id=? AND marker=?').run(result.number, id, marker)
  } else if (result.status === 'rejected') {
    db.prepare('DELETE FROM reports WHERE id=? AND marker=? AND number IS NULL').run(id, marker)
  }
  return result.status === 'sent' ? { status: result.status, issueNumber: result.number } : result
}
