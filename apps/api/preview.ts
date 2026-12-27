import express from 'express'
import { randomBytes, timingSafeEqual } from 'node:crypto'

const cookie = '__Host-bytetrail-preview'
const lifetime = 8 * 60 * 60 * 1000
const screen = (message: string) => `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Private preview · ByteTrail</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0b1010;color:#f1f5f3;font:16px/1.55 system-ui;display:grid;place-items:center;min-height:100svh}
main{width:min(90%,420px);background:#101818;border:1px solid #2b3937;padding:clamp(22px,6vw,36px);border-radius:18px}
strong{color:#75e6a0;font:700 17px monospace}h1{letter-spacing:-1px;margin:24px 0 4px}p{color:#b1bfbb;margin:0 0 22px}
label{font-size:14px}input,button{display:block;width:100%;border-radius:9px;padding:13px;font:inherit}
input{background:#090e0d;color:white;border:1px solid #52625f;margin:7px 0 18px}button{border:0;background:#75e6a0;color:#071811;font-weight:700;cursor:pointer}
[role=alert]{color:#ffc572}</style></head><body>
<main><strong>ByteTrail</strong><h1>Private preview</h1>
<p>This site is in private testing. Use the shared preview password here. Inside, sign in with email, Google or GitHub to sync your progress.</p>
${message ? '<p role="alert">' + message + '</p>' : ''}
<form method="post" action="/_preview"><label>Preview password<input type="password" name="password" required autocomplete="current-password"></label>
<button type="submit">Open ByteTrail</button></form></main></body></html>`

export function privatePreview(site: URL) {
  const password = Buffer.from(process.env.PREVIEW_PASSWORD || '')
  if (password.length < 24 || password.length > 256)
    throw Error('Set PREVIEW_PASSWORD to a unique random value of 24–256 bytes.')
  const sessions = new Map<string, number>()
  const router = express.Router()
  // A no-referrer document sends Origin: null on browser form submissions.
  // Preserve the same-site origin on the unlock page, including retries.
  const unlockPage = (res: express.Response, status: number, message: string) =>
    res.set('Referrer-Policy', 'same-origin').status(status).send(screen(message))
  router.use((_req, res, next) => {
    res.set({
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
    })
    next()
  })
  router.get('/healthz', (_req, res) => res.sendStatus(200))
  router.use((req, res, next) => {
    if (req.get('host')?.toLowerCase() !== site.host) return res.sendStatus(403)
    next()
  })
  let failures = 0,
    until = 0
  router.post('/_preview', express.urlencoded({ extended: false, limit: '2kb' }), (req, res) => {
    if (req.get('origin') !== site.origin)
      return unlockPage(res, 403, 'Reopen the preview link in your browser and try again.')
    const now = Date.now()
    if (now >= until) {
      failures = 0
      until = now + 60000
    }
    if (failures >= 15)
      return unlockPage(
        res.set('Retry-After', String(Math.ceil((until - now) / 1000))),
        429,
        'Please wait a minute before trying again.',
      )
    const value = Buffer.from(typeof req.body?.password === 'string' ? req.body.password : '')
    if (value.length !== password.length || !timingSafeEqual(value, password)) {
      failures++
      return unlockPage(res, 401, 'That preview password did not match.')
    }
    for (const [id, expiry] of sessions) if (expiry <= now) sessions.delete(id)
    if (sessions.size >= 100) return res.sendStatus(429)
    const id = randomBytes(32).toString('hex')
    sessions.set(id, now + lifetime)
    res.cookie(cookie, id, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: lifetime,
    })
    return res.redirect(303, '/')
  })
  router.use((req, res, next) => {
    const id = req
      .get('cookie')
      ?.split(/;\s*/)
      .find((v) => v.startsWith(cookie + '='))
      ?.slice(cookie.length + 1)
    if (id && (sessions.get(id) ?? 0) > Date.now()) return next()
    if (req.path.startsWith('/api/') || req.method !== 'GET')
      return res
        .status(401)
        .json({ message: 'Private preview. Reload and enter the preview password.' })
    return unlockPage(res, 401, '')
  })
  return router
}
