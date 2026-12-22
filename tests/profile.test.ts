import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { checkHost, containerArgs } from '../services/runner/profile.ts'

const image = 'sha256:' + '1'.repeat(64)
const host = {
  OSType: 'linux',
  CgroupVersion: '2',
  Runtimes: { runsc: {} },
  MemoryLimit: true,
  CpuCfsQuota: true,
  PidsLimit: true,
  SwapLimit: true,
}
const controllers = 'cpu cpuset io memory pids'
test('native supervisor configuration rejects missing prerequisites and image mismatch', () => {
  checkHost(host, controllers, image, image)
  for (const field of Object.keys(host)) {
    assert.throws(() => checkHost({ ...host, [field]: undefined }, controllers, image, image))
  }
  for (const name of ['cpu', 'pids', 'memory'])
    assert.throws(() =>
      checkHost(
        host,
        controllers
          .split(' ')
          .filter((v) => v !== name)
          .join(' '),
        image,
        image,
      ),
    )
  assert.throws(() => checkHost(host, controllers, image, 'sha256:' + '2'.repeat(64)))
  assert.throws(() => checkHost(host, controllers, 'latest', 'latest'))
})
test('native launch arguments specify isolation controls and resource bounds', () => {
  const name = 'trail-' + randomUUID()
  const args = containerArgs(name, image)
  for (const option of [
    '--rm',
    '--pull=never',
    '--runtime=runsc',
    '--network=none',
    '--read-only',
    '--cap-drop=ALL',
    '--security-opt=no-new-privileges',
    '--user=1000:1000',
    '--memory=256m',
    '--memory-swap=256m',
    '--cpus=1',
    '--pids-limit=64',
    'nofile=128:128',
    '--log-driver=none',
  ])
    assert(args.includes(option), option)
  assert.equal(args.at(-1), image)
  assert.equal(
    args[args.indexOf('--tmpfs') + 1],
    '/work:rw,noexec,nosuid,nodev,size=16m,uid=1000,gid=1000',
  )
  assert(!args.some((s) => /^--(volume|privileged|mount|device|env)(=|$)/.test(s)))
  assert.throws(() => containerArgs(name, 'latest'))
})
