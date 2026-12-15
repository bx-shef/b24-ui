import { setTimeout as sleep } from 'node:timers/promises'
import { getPublicResponse, PublicResponseError } from './public-response.mjs'

const revision = process.argv[2]
const checks = JSON.parse(process.env.PUBLIC_CHECKS ?? 'null')
if (!/^[a-f0-9]{40}$/.test(revision) || !Array.isArray(checks) || !checks.length) {
  throw new Error('Expected the build SHA and checks from the template manifest')
}

async function checkSite({ site, sha, urls }) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(site) || !/^[a-f0-9]{40}$/.test(sha) || !Array.isArray(urls) || !urls.length) {
    throw new Error('Invalid template check')
  }
  const origin = `https://${site}.templates.bx-shef.by`
  const signal = AbortSignal.timeout(540_000)
  let lastError
  while (!signal.aborted) {
    try {
      const response = await getPublicResponse(`${origin}/template-build.json`, origin, { signal })
      const manifest = await response.json()
      if (manifest.sha !== revision || manifest.template !== site || manifest.sourceSha !== sha) {
        throw new PublicResponseError(`waiting for build ${revision} and source ${sha} at /template-build.json`, true)
      }
      for (const url of urls) {
        const page = await getPublicResponse(url, origin, { signal })
        await page.body?.cancel()
        if (!page.headers.get('content-type')?.includes('text/html')) {
          throw new PublicResponseError(`${url}: expected HTML`)
        }
      }
      console.log(`${site}: expected revision and demo links verified`)
      return
    } catch (error) {
      if (!error.retryable) throw new Error(`${site}: ${error.message}`, { cause: error })
      lastError = error
    }
    await sleep(15_000, undefined, { signal }).catch(() => {})
  }
  throw new Error(`${site}: timed out: ${lastError?.message ?? 'no response'}`)
}

for (const result of await Promise.allSettled(checks.map(checkSite))) {
  if (result.status === 'rejected') {
    console.error(result.reason.message)
    process.exitCode = 1
  }
}
