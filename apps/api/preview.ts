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
<p>Enter the preview password to open ByteTrail. Your learner login comes next.</p>
${message ? '<p role="alert">' + message + '</p>' : ''}
<form method="post" action="/_preview"><label>Preview password<input type="password" name="password" required autocomplete="current-password"></label>
<button type="submit">Open ByteTrail</button></form></main></body></html>`

export function privatePreview(site: URL) {
  const password = Buffer.from(process.env.PREVIEW_PASSWORD || '')
  if (password.length < 24 || password.length > 256)
    throw Error('Set PREVIEW_PASSWORD to a unique random value of 24–256 bytes.')
  const sessions = new Map<string, number>()
  const router = express.Router()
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
    if (req.get('origin') !== site.origin) return res.sendStatus(403)
    const now = Date.now()
    if (now >= until) {
      failures = 0
      until = now + 60000
    }
    if (failures >= 15)
      return res
        .set('Retry-After', String(Math.ceil((until - now) / 1000)))
        .status(429)
        .send(screen('Please wait a minute before trying again.'))
    const value = Buffer.from(typeof req.body?.password === 'string' ? req.body.password : '')
    if (value.length !== password.length || !timingSafeEqual(value, password)) {
      failures++
      return res.status(401).send(screen('That preview password did not match.'))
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
    return res.status(401).send(screen(''))
  })
  return router
}
