import { parentPort, workerData } from 'node:worker_threads'
import { run } from 'node:test'
let passed = 0,
  failed = 0,
  assertion = false
for await (const { type, data } of run({ files: [workerData], isolation: 'none' })) {
  if (type === 'test:pass' && !data.skip && !data.todo) passed++
  if (type === 'test:fail') {
    failed++
    if (data.details?.error?.cause?.code === 'ERR_ASSERTION') assertion = true
  }
}
parentPort.postMessage({ passed: passed > 0 && !failed, assertion })
