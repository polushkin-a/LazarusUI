// Serves an exported site for the scripts that open it in a browser. On loopback only, never a file outside the export.
import { existsSync, readFile, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'

const TYPES = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
}

/** A browser of your own in place of Playwright's: `BROWSER_PATH=/usr/bin/chromium node scripts/visual/…`. */
export const LAUNCH = { executablePath: process.env.BROWSER_PATH || undefined }

/** `missing` collects the requests that had no file. */
export async function serve(dir) {
  const root = resolve(dir)
  const missing = []
  // A route (a path with no extension) is the index.html of a single-page app; a missing asset is a 404, so a broken
  // font or image path shows.
  const fileFor = (url = '/') => {
    let path
    try {
      path = decodeURIComponent(url.split('?')[0])
    } catch {
      return null
    }
    const f = resolve(root, `.${path}`)
    if (f !== root && !f.startsWith(root + sep)) return null
    if (existsSync(f) && !statSync(f).isDirectory()) return f
    if (extname(path)) return null
    const own = join(f, 'index.html')
    return existsSync(own) ? own : join(root, 'index.html')
  }
  const server = createServer((q, r) => {
    const f = fileFor(q.url)
    if (!f) {
      missing.push(q.url)
      r.writeHead(404)
      r.end()
      return
    }
    readFile(f, (e, b) => {
      r.writeHead(e ? 404 : 200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' })
      r.end(e ? '' : b)
    })
  })
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  return { url: `http://127.0.0.1:${server.address().port}`, missing, close: () => server.close() }
}
