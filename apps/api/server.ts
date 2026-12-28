import { sqlAttempt } from '../../grading/sql/run.ts'
import { executePractice } from '../../grading/practice/execute.ts'
import { practice, editorial } from '../../grading/practice/index.ts'
import express from 'express'
import { resolve } from 'node:path'
import { accounts, accountConfig } from './accounts.ts'
import { execute } from '../../services/runner/sandbox/run.ts'
import { grade } from '../../grading/node-js/beginner/grade.ts'
import {
  courses,
  allLessons as lessons,
  job,
  allScenarios as scenarios,
} from '../../grading/node-js/catalog.ts'
import { validate, type Attempt, type Report, type Result } from '../../packages/contracts/index.ts'

const token = process.env.BYTETRAIL_TOKEN
async function worker(path: string, body?: unknown, signal?: AbortSignal) {
  if (!token || token.length < 32) throw Error('Node runner unavailable.')
  const abort = AbortSignal.timeout(body ? 14000 : 900)
  const response = await fetch('http://127.0.0.1:4877/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    redirect: 'error',
    body: body ? JSON.stringify(body) : undefined,
    signal: signal ? AbortSignal.any([abort, signal]) : abort,
  })
  if (!response.ok)
    throw Error(
      response.status === 429
        ? 'Worker busy. Try again shortly.'
        : 'Execution stopped or exceeded a limit. Check your code and retry.',
    )
  return response.json()
}
export function createApp(loadProfile = false, publicOrigin = '') {
  const site = publicOrigin ? new URL(publicOrigin) : null
  if (site && (site.protocol !== 'https:' || site.origin !== publicOrigin)) {
    throw Error('PUBLIC_ORIGIN must be an HTTPS origin without a path or trailing slash.')
  }
  const account = accountConfig(loadProfile && !site)
  if (site && !account) throw Error('Hosted mode requires Supabase server environment variables.')
  if (site && token) throw Error('Hosted sites require the sandbox runner.')
  let running = 0
  const app = express()
  app.disable('x-powered-by')
  app.use((_req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff')
    res.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; connect-src 'self'",
    )
    next()
  })
  if (site) {
    app.get('/healthz', (_req, res) => res.sendStatus(200))
    app.use((req, res, next) => {
      res.set({
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex, nofollow',
        'Referrer-Policy': 'no-referrer',
      })
      if (req.get('host')?.toLowerCase() !== site.host) return res.sendStatus(403)
      next()
    })
  }
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    const host = req.get('host')
    const origin = req.get('origin')
    const expected = site?.origin ?? req.protocol + '://' + host
    const validHost = site
      ? host?.toLowerCase() === site.host
      : !!host && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(host)
    if (!validHost || (origin && origin !== expected)) {
      return res.status(403).json({ message: 'Open ByteTrail from its configured address.' })
    }
    next()
  })
  if (account) app.use('/api/accounts', accounts(account))
  app.get(['/api/course', '/api/catalog'], async (req, res) => {
    const live = Boolean(token)
    if (
      live &&
      !(await worker('ready')
        .then((r) => r.ready === true)
        .catch(() => false))
    )
      return res.status(503).json({ message: 'The configured Node worker is offline.' })
    const tracks = courses(live)
    res.json(
      req.path === '/api/course' ? tracks[0] : { courses: tracks, account: Boolean(account) },
    )
  })
  app.get('/api/practice', (_req, res) => {
    res.json({ problems: practice.catalog })
  })
  app.get('/api/practice/:id/solution', (req, res) => {
    const answer = editorial(req.params.id)
    if (!answer) return res.status(404).json({ message: 'Solution unavailable.' })
    res.json(answer)
  })
  app.get('/api/practice/:id', (req, res) => {
    const problem = practice.problem(req.params.id)
    if (!problem) return res.status(404).json({ message: 'Problem unavailable.' })
    res.json(problem)
  })
  const counts = new Map<string, number>()
  let minute = 0
  app.post(
    ['/api/attempt', '/api/practice/attempt', '/api/sql/attempt'],
    express.json({ limit: '104kb', inflate: false }),
    async (req, res) => {
      const start = Date.now(),
        ip = req.ip || 'local'
      if (Math.floor(start / 60000) !== minute) {
        minute = Math.floor(start / 60000)
        counts.clear()
      }
      counts.set(ip, (counts.get(ip) || 0) + 1)
      if (counts.get(ip)! > 60 || counts.size > 2048)
        return res
          .set('Retry-After', String(60 - (Math.floor(start / 1000) % 60)))
          .status(429)
          .json({ message: 'Too many requests. Try again in a minute.' })
      if (req.path.toLowerCase().startsWith('/api/sql/')) {
        if (running >= 2)
          return res.status(429).json({ message: 'Both execution slots are busy. Retry shortly.' })
        const controller = new AbortController()
        res.once('close', () => controller.abort())
        running++
        try {
          return res.json(await sqlAttempt(req.body, controller.signal))
        } catch (e) {
          return res.status(422).json({ message: (e as Error).message })
        } finally {
          running--
        }
      }
      const a: Attempt = req.body
      const isPractice = req.path.toLowerCase().startsWith('/api/practice/')
      let prepared: ReturnType<typeof practice.prepare> | undefined
      const id = lessons.findIndex((l) => l.id === a?.id)
      try {
        if (isPractice) prepared = practice.prepare(a?.id, a)
        else validate(a, lessons[id])
      } catch (e) {
        return res.status(400).json({ message: (e as Error).message })
      }
      const mode = a.mode
      let results: Result[], message: string
      if (running >= 2)
        return res
          .set('Retry-After', '1')
          .status(429)
          .json({ message: 'Both execution slots are busy. Please retry.' })
      const controller = new AbortController()
      res.once('close', () => controller.abort())
      running++
      try {
        if (prepared) {
          results = await executePractice(prepared, controller.signal)
        } else {
          const suite = scenarios[id]
          const cases = mode === 'run' ? [suite.filter((s) => s.sample)[a.sample]] : suite
          const inputs = job(id, a.files, cases)
          const output = token
            ? await worker('execute', { lesson: id, job: inputs, mode }, controller.signal)
            : await execute(inputs, controller.signal)
          results = grade(cases, output)
        }
      } catch (e) {
        const detail = (e as Error).message
        return res.status(token && !prepared ? 503 : 422).json({
          message:
            token && !prepared
              ? 'Node worker unavailable or execution exceeded a limit. Retry your draft.'
              : detail,
        })
      } finally {
        running--
      }
      const count = results.filter((r) => r.ok).length
      message =
        mode === 'run'
          ? count
            ? 'Sample passed'
            : 'Sample failed'
          : count === results.length
            ? prepared
              ? 'Submission passed'
              : 'Lesson complete'
            : count + ' of ' + results.length + ' checks passed'
      res.json({
        mode,
        results,
        message,
        passed: mode === 'submit' && results.every((r) => r.ok),
        ms: Date.now() - start,
      } satisfies Report)
    },
  )
  app.use('/api', (_req, res) => {
    res.status(404).json({ message: 'Unknown endpoint.' })
  })
  app.use(express.static(resolve('dist')))
  app.use(((err, req, res, _next) => {
    res
      .status(err.status === 413 ? 413 : 400)
      .json({ message: 'Invalid request. Check the draft size and try again.' })
  }) as express.ErrorRequestHandler)
  return app
}
if (process.argv[1] === resolve('apps/api/server.ts')) {
  if (process.argv.includes('--dev')) {
    const { build } = await import('vite')
    await build({ configLoader: 'native', build: { watch: {}, minify: false } })
  }
  const port = Number(process.env.PORT || 5173)
  const origin = process.env.PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_URL || ''
  if (!origin && process.env.RENDER) throw Error('A hosted site requires an HTTPS origin.')
  createApp(true, origin).listen(port, origin ? '0.0.0.0' : '127.0.0.1', () =>
    console.log(
      origin ? 'ByteTrail hosted service ready' : 'ByteTrail at http://127.0.0.1:' + port,
    ),
  )
}
