import { checkHost, containerArgs } from './profile.ts'
import express from 'express'
import { randomUUID, timingSafeEqual } from 'node:crypto'
import { spawn, execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { validate } from '../../packages/contracts/index.ts'
import {
  allLessons as lessons,
  job,
  allScenarios as scenarios,
  allSolutions as solutions,
} from '../../grading/node-js/catalog.ts'
import { isDeepStrictEqual } from 'node:util'
import { grade } from '../../grading/node-js/beginner/grade.ts'

const secret = process.env.BYTETRAIL_TOKEN || ''
const image = process.env.BYTETRAIL_IMAGE || ''
const trial = process.argv.includes('--trial')
if (
  process.platform !== 'linux' ||
  (!trial && secret.length < 32) ||
  !/^sha256:[a-f0-9]{64}$/.test(image) ||
  (!trial && process.env.BYTETRAIL_VERIFIED !== 'yes')
)
  throw Error('Requires a verified Linux worker, token and pinned image digest.')
const docker = (...args: string[]) =>
  execFileSync('docker', args, { encoding: 'utf8', timeout: 5000 }).trim()
function verify() {
  const info = JSON.parse(docker('info', '--format', '{{json .}}'))
  checkHost(
    info,
    readFileSync('/sys/fs/cgroup/cgroup.controllers', 'utf8'),
    image,
    docker('image', 'inspect', image, '--format', '{{.Id}}'),
  )
}
verify()
for (const id of docker('ps', '-aq', '--filter', 'label=bytetrail.worker=isolated')
  .split(/\s+/)
  .filter(Boolean))
  docker('rm', '-f', id)
function execute(input: unknown, timeout: number, signal: AbortSignal) {
  const name = 'trail-' + randomUUID()
  const child = spawn('docker', containerArgs(name, image))
  return new Promise<unknown>((resolve, reject) => {
    let size = 0,
      data = '',
      stopped = false
    const stop = () => {
      stopped = true
      child.kill('SIGKILL')
    }
    const timer = setTimeout(stop, timeout)
    signal.addEventListener('abort', stop, { once: true })
    child.stdin.on('error', stop)
    child.on('error', stop)
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding('utf8')
      stream.on('data', (s: string) => {
        size += Buffer.byteLength(s)
        if (size > 32768) stop()
        else if (stream === child.stdout) data += s
      })
    }
    child.on('close', (code) => {
      clearTimeout(timer)
      signal.removeEventListener('abort', stop)
      if (stopped || code !== 0) {
        try {
          docker('rm', '-f', name)
        } catch {}
        return reject(Error('Job stopped'))
      }
      try {
        resolve(JSON.parse(data))
      } catch {
        reject(Error('Invalid output'))
      }
    })
    child.stdin.end(JSON.stringify(input))
  })
}
async function checkFixture(id: number, edition: 'files' | 'reference' | 'alternative') {
  const cases = scenarios[id]
  const actual = await execute(
    job(id, edition === 'files' ? lessons[id].files : solutions[id][edition], cases),
    10000,
    new AbortController().signal,
  )
  const ok = grade(cases, actual).every((result) => result.ok)
  if (ok !== (edition !== 'files')) throw Error('Fixture mismatch for ' + lessons[id].id)
}
if (trial) {
  for (const [id, unit] of lessons.entries()) {
    const start = Date.now()
    await Promise.all([checkFixture(id, 'files'), checkFixture(id, 'reference')])
    await checkFixture(id, 'alternative')
    console.log(unit.id, 'three controls passed in', Date.now() - start, 'ms')
  }
  if (docker('ps', '-aq', '--filter', 'label=bytetrail.worker=isolated'))
    throw Error('Job cleanup incomplete')
  process.exit(0)
}
// Fail closed if the selected runtime cannot launch and distinguish these controls.
await checkFixture(0, 'reference')
await checkFixture(0, 'files')
const app = express()
app.use((req, res, next) => {
  const sent = Buffer.from(req.get('authorization') || ''),
    auth = Buffer.from('Bearer ' + secret)
  if (sent.length !== auth.length || !timingSafeEqual(sent, auth)) return res.sendStatus(403)
  next()
})
app.get('/ready', (_, res) => {
  try {
    verify()
    res.json({ ready: true })
  } catch {
    res.status(503).json({ ready: false })
  }
})
let running = 0
app.post('/execute', express.json({ limit: '420kb' }), async (req, res) => {
  if (running >= 2) return res.sendStatus(429)
  const { lesson: id, mode, job: input } = req.body ?? {}
  if (!Number.isInteger(id) || !lessons[id] || !['run', 'submit'].includes(mode))
    return res.sendStatus(400)
  const suite = scenarios[id]
  try {
    validate(
      { id: lessons[id].id, revision: lessons[id].revision, mode, files: input.files, sample: 0 },
      lessons[id],
    )
    const choices = mode === 'run' ? suite.filter((s) => s.sample).map((c) => [c]) : [suite]
    if (
      !choices.some((cases) =>
        isDeepStrictEqual(JSON.parse(JSON.stringify(job(id, input.files, cases))), input),
      )
    )
      return res.sendStatus(400)
  } catch {
    return res.sendStatus(400)
  }
  running++
  const cancel = new AbortController()
  res.once('close', () => cancel.abort())
  try {
    verify()
    res.json(await execute(input, mode === 'run' ? 5000 : 10000, cancel.signal))
  } catch {
    res.sendStatus(503)
  } finally {
    running--
  }
})
app.listen(4877, '127.0.0.1')
