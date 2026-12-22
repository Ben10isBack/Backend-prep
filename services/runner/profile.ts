// Pure checks shared by the native supervisor and browser-free configuration tests.
const pinnedImage = /^sha256:[a-f0-9]{64}$/
type DockerInfo = {
  OSType?: string
  CgroupVersion?: string
  Runtimes?: Record<string, unknown>
  MemoryLimit?: boolean
  CpuCfsQuota?: boolean
  PidsLimit?: boolean
  SwapLimit?: boolean
}
export function checkHost(
  info: DockerInfo,
  controllers: string,
  expected: string,
  observed: string,
) {
  if (
    info.OSType !== 'linux' ||
    info.CgroupVersion !== '2' ||
    !info.Runtimes?.runsc ||
    info.MemoryLimit !== true ||
    info.CpuCfsQuota !== true ||
    info.PidsLimit !== true ||
    info.SwapLimit !== true
  )
    throw Error('Required runtime controls unavailable')
  const available = new Set(controllers.trim().split(/\s+/))
  if (!['cpu', 'memory', 'pids'].every((name) => available.has(name)))
    throw Error('Missing cgroup controllers')
  if (!pinnedImage.test(expected) || observed !== expected)
    throw Error('Worker image does not match the configured image ID')
}
export function containerArgs(name: string, image: string) {
  if (!/^trail-[0-9a-f-]{36}$/.test(name) || !pinnedImage.test(image))
    throw Error('Invalid container identity')
  return [
    'run',
    '--rm',
    '--pull=never',
    '--name',
    name,
    '--label',
    'bytetrail.worker=isolated',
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
    '--ulimit',
    'nofile=128:128',
    '--tmpfs',
    '/work:rw,noexec,nosuid,nodev,size=16m,uid=1000,gid=1000',
    '--log-driver=none',
    '-i',
    image,
  ]
}
