import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { archive, projectFiles, capstones } from '../apps/web/project.ts'
import { allLessons, allSolutions } from '../grading/node-js/catalog.ts'

// Only repository-owned fixtures may run in native Node here.
for (const id of capstones)
  for (const edition of ['reference', 'alternative'] as const) {
    test(id + ' extracted ' + edition + ' app works without the course server', async () => {
      const lessons = allLessons.filter((l) => l.moduleId === id)
      const code = lessons.map((l) => allSolutions[allLessons.indexOf(l)][edition])
      const files = projectFiles(lessons, code)
      const dir = mkdtempSync(join(tmpdir(), 'trail-export-'))
      try {
        writeFileSync(join(dir, 'project.tar'), new Uint8Array(await archive(files).arrayBuffer()))
        execFileSync('tar', ['-xf', 'project.tar'], { cwd: dir, windowsHide: true })
        for (const [file, body] of Object.entries(files))
          assert.equal(readFileSync(join(dir, file), 'utf8'), body)
        const pkg = JSON.parse(files['package.json'])
        assert.deepEqual(pkg.dependencies, {})
        const run = (args: string[], extra: Record<string, string> = {}) =>
          execFileSync(process.execPath, args, {
            cwd: dir,
            encoding: 'utf8',
            timeout: 15000,
            windowsHide: true,
            env: { ...process.env, PROVIDER: '', ...extra },
          })
        try {
          run(['--test', 'test/api.test.js'])
        } catch (e) {
          throw Error(String((e as { stdout?: string }).stdout ?? e))
        }
        const { start } = await import(pathToFileURL(join(dir, 'src/app.js')).href)
        const server = await start({ port: 0 })
        try {
          assert.equal((await fetch(server.origin + '/health')).status, 200)
          // The server here runs on this event loop, so demo is asynchronous.
          const { execFile } = await import('node:child_process')
          const { promisify } = await import('node:util')
          const { stdout } = await promisify(execFile)(process.execPath, ['examples/demo.js'], {
            cwd: dir,
            encoding: 'utf8',
            timeout: 10000,
            windowsHide: true,
            env: { ...process.env, PORT: new URL(server.origin).port },
          })
          assert.match(stdout, /201/)
          assert.match(stdout, /409/)
        } finally {
          await server.close()
        }
        const reopened = await start({ port: 0 })
        try {
          if (id === '08') {
            const rows = await (await fetch(reopened.origin + '/tickets')).json()
            assert.equal(rows[0].resolution, 'Replace belt')
          } else {
            const body =
              id === 'I08'
                ? { role: 'lead', k: 'demo-1', n: 2 }
                : { region: 'west', seq: 1, item: 'Belt', limit: 1 }
            const response = await fetch(reopened.origin + '/service', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
            })
            assert.equal(response.status, 200)
          }
        } finally {
          await reopened.close()
        }
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    })
  }
