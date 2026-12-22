import { exercise } from './driver.mjs'
let input = ''
for await (const chunk of process.stdin) input += chunk
const result = await exercise(JSON.parse(input), '/work')
process.stdout.write(JSON.stringify(result), () => process.exit(0))
