import { define, type Definition } from './define.ts'
const content: Definition[] = [
  {
    id: '002',
    instructions:
      'Events are [time,id] with unique numeric IDs. Return up to limit events strictly after the cursor in descending time then descending ID order. A null cursor means the first page. Return {items,next}, where next is the last returned pair only if more items remain. Limit is positive.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(events, cursor, limit) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        'export default async function solve(events, cursor, limit) {\n  const cmp = ([t, i], [u, j]) => u - t || j - i\n  const rows = events.filter((x) => !cursor || cmp(x, cursor) > 0).sort(cmp)\n  const items = rows.slice(0, limit)\n  return { items, next: rows.length > limit ? items.at(-1) : null }\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [
          [
            [3, 2],
            [1, 1],
            [3, 3],
            [4, 5],
          ],
          null,
          1,
        ],
        { items: [[4, 5]], next: [4, 5] },
      ],
      [
        [
          [
            [3, 2],
            [1, 1],
            [3, 3],
            [4, 5],
          ],
          [3, 2],
          2,
        ],
        { items: [[1, 1]], next: null },
      ],
      [
        [
          [
            [3, 2],
            [1, 1],
            [3, 3],
            [4, 5],
          ],
          [1, 1],
          3,
        ],
        { items: [], next: null },
      ],
      [
        [
          [
            [3, 2],
            [1, 1],
            [3, 3],
            [4, 5],
          ],
          [3, 3],
          1,
        ],
        { items: [[3, 2]], next: [3, 2] },
      ],
      [
        [
          [
            [3, 2],
            [1, 1],
            [3, 3],
            [4, 5],
          ],
          [4, 5],
          2,
        ],
        {
          items: [
            [3, 3],
            [3, 2],
          ],
          next: [3, 2],
        },
      ],
      [
        [
          [
            [3, 2],
            [1, 1],
            [3, 3],
            [4, 5],
          ],
          [9, 1],
          3,
        ],
        {
          items: [
            [4, 5],
            [3, 3],
            [3, 2],
          ],
          next: [3, 2],
        },
      ],
      [
        [
          [
            [3, 2],
            [1, 1],
            [3, 3],
            [4, 5],
          ],
          [0, 0],
          1,
        ],
        { items: [], next: null },
      ],
      [
        [
          [
            [3, 2],
            [1, 1],
            [3, 3],
            [4, 5],
          ],
          [3, 1],
          2,
        ],
        { items: [[1, 1]], next: null },
      ],
      [[[], null, 3], { items: [], next: null }],
      [
        [
          [
            [8, 9],
            [2, 4],
            [2, 5],
            [1, 1],
          ],
          [2, 5],
          2,
        ],
        {
          items: [
            [2, 4],
            [1, 1],
          ],
          next: null,
        },
      ],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Compare the entire cursor pair before slicing.',
    reason:
      'Apply the same ordering to sorting and cursor exclusion. Retain one extra record to decide if another page exists. Sorting costs O(n log n).',
    follow: 'Which compound index would support this cursor?',
  },
  {
    id: '005',
    instructions:
      'Return the patched JSON value. Object patches recursively merge keys and null fields delete keys. A non-object patch, including an array or top-level null, replaces its target. Do not mutate either argument.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(target, patch) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        "export default async function solve(target, patch) {\n  function merge(t, p) {\n    const obj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)\n    if (!obj(p)) return p\n    const dest = Object.assign(Object.create(null), obj(t) ? t : {})\n    for (const [k, v] of Object.entries(p))\n      if (v === null) delete dest[k]\n      else dest[k] = merge(dest[k], v)\n    return dest\n  }\n  return merge(target, patch)\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  const before = JSON.stringify(args),\n    body = await solve(...args)\n  if (before !== JSON.stringify(args)) throw Error('Do not mutate inputs')\n  return { status: 200, body }\n}\n",
    rows: [
      [[{ a: { b: 1, c: 2 } }, { a: { b: null } }], { a: { c: 2 } }],
      [[{}, null], null],
      [[{ x: [1] }, { x: [2] }], { x: [2] }],
      [[3, { x: 1 }], { x: 1 }],
      [[[1], {}], {}],
      [[{}, false], false],
      [[{ a: 1 }, { b: null }], { a: 1 }],
      [[{ a: 1 }, { a: 0 }], { a: 0 }],
      [[{}, [2]], [2]],
      [[{ x: 'a' }, { x: { p: 1 } }], { x: { p: 1 } }],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Decide whether the patch itself is a plain object before recursing.',
    reason:
      'Copy the target object at each visited level. Delete null properties and replace arrays as units. Time follows the copied keys and recursion depth follows nesting.',
    follow: 'What limits would you impose on deeply nested documents?',
  },
  {
    id: '010',
    instructions:
      'Decode a stream of text chunks containing newline-delimited JSON. Accept CRLF and a final line without a newline. Skip blank lines but count them. Return {records,errorLine} stopping just before the first malformed line. Use one-based numbers or null.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(chunks) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        "export default async function solve(chunks) {\n  const records = []\n  let line = 0\n  for (const s of chunks.join('').split('\\n')) {\n    line++\n    if (!s.trim()) continue\n    try {\n      records.push(JSON.parse(s))\n    } catch {\n      return { records, errorLine: line }\n    }\n  }\n  return { records, errorLine: null }\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [[['{"n":', '1}\r', '\n2']], { records: [{ n: 1 }, 2], errorLine: null }],
      [[[]], { records: [], errorLine: null }],
      [[['1\nbad\n2']], { records: [1], errorLine: 2 }],
      [[['\n', 'a']], { records: [], errorLine: 2 }],
      [[['true']], { records: [true], errorLine: null }],
      [[['1', '2\n']], { records: [12], errorLine: null }],
      [[['\n\n']], { records: [], errorLine: null }],
      [[['null\nfalse']], { records: [null, false], errorLine: null }],
      [[['"a', 'b"\n']], { records: ['ab'], errorLine: null }],
      [[['[]\r\n-2']], { records: [[], -2], errorLine: null }],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Transport chunks need not coincide with lines.',
    reason:
      'Reconstruct line boundaries before parsing and advance the line counter even on blanks. Joining takes linear space. A streaming version can keep only a partial line.',
    follow: 'What if a single record exceeds memory?',
  },
  {
    id: '012',
    instructions:
      'Wrap an asynchronous next() call. Given a failure kind ("ok", "missing", "invalid" or other) and headersSent flag, return {forwarded,status}. Success forwards zero errors and sends no new status. On rejection forward once and map missing to 404, invalid to 400 and others to 500. Suppress a new status after headers. Use null for none.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(kind, headersSent) {\n  try {\n    await helper(kind)\n    return { forwarded: 0, status: null }\n  } catch {\n    return { forwarded: 2, status: 500 }\n  }\n}\n",
      'helpers.js':
        "export function helper(kind) {\n  return kind === 'ok' ? Promise.resolve() : Promise.reject(Error(kind))\n}\n",
    },
    reference: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(kind, headersSent) {\n  try {\n    await helper(kind)\n    return { forwarded: 0, status: null }\n  } catch (e) {\n    return {\n      forwarded: 1,\n      status: headersSent\n        ? null\n        : e.message === 'missing'\n          ? 404\n          : e.message === 'invalid'\n            ? 400\n            : 500,\n    }\n  }\n}\n",
      'helpers.js':
        "export function helper(kind) {\n  return kind === 'ok' ? Promise.resolve() : Promise.reject(Error(kind))\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [['ok', false], { forwarded: 0, status: null }],
      [['ok', true], { forwarded: 0, status: null }],
      [['missing', false], { forwarded: 1, status: 404 }],
      [['missing', true], { forwarded: 1, status: null }],
      [['invalid', false], { forwarded: 1, status: 400 }],
      [['invalid', true], { forwarded: 1, status: null }],
      [['error', false], { forwarded: 1, status: 500 }],
      [['error', true], { forwarded: 1, status: null }],
      [['timeout', false], { forwarded: 1, status: 500 }],
      [['timeout', true], { forwarded: 1, status: null }],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Distinguish error forwarding from writing a response.',
    reason:
      'Await the handler in one try block. Map the exception once and gate the response on the committed flag. This adds constant work.',
    follow: 'What should happen to an already streaming response?',
  },
  {
    id: '015',
    instructions:
      'api(origin,method) accepts exactly https://app.test or null (absent). Denied requests return [403,0]. Accepted OPTIONS returns [204,0] and accepted GET returns [200,1]. The last number counts handler calls. Test allowed, absent, subdomain, suffix, wrong scheme and disallowed preflight cases. Run the exported test function against the supplied service. The fixture names a service variant. Your tests must finish on correct implementations and throw on faulty ones.',
    constraints: [
      'Use check(condition) to assert results. All calls are synchronous.',
      'Use fresh inputs for each check.',
    ],
    files: {
      'tests.js':
        "import { check } from './check.js'\nexport function testOrigin(api) {\n  // Exercise api and call check(condition).\n}\n",
      'check.js':
        "export function check(ok) {\n  if (!ok) throw Error('Failed check')\n}\n",
    },
    reference: {
      'tests.js':
        "import { check } from './check.js'\nexport function testOrigin(api) {\n  for (const o of [\n    'https://app.test',\n    null,\n    'http://app.test',\n    'https://app.test.evil',\n    'https://x.app.test',\n    'https://evil.test',\n  ])\n    for (const m of ['OPTIONS', 'GET']) {\n      const [s, n] = api(o, m)\n      const allowed = o === null || o === 'https://app.test'\n      check(s === (allowed ? (m === 'GET' ? 200 : 204) : 403))\n      check(n === Number(allowed && m === 'GET'))\n    }\n}\n",
      'check.js':
        "export function check(ok) {\n  if (!ok) throw Error('Failed check')\n}\n",
    },
    harness:
      "import { testOrigin } from './tests.js'\nexport default async function ({ args: [fault] }) {\n  function service(o, m) {\n    const allow = o === null || o === 'https://app.test'\n    const get = m === 'GET'\n    if (\n      (fault === 'absent' && o === null) ||\n      (fault === 'allow' && o === 'https://app.test')\n    )\n      return [403, 0]\n    if (!allow) {\n      if (\n        (fault === 'suffix' && o.startsWith('https://app.test.')) ||\n        (fault === 'subdomain' && o.endsWith('.app.test')) ||\n        (fault === 'scheme' && o.startsWith('http:')) ||\n        (fault === 'preflight' && !get)\n      )\n        return [204, 0]\n      return [403, Number(fault === 'denied runs')]\n    }\n    return get\n      ? [200, Number(fault !== 'get')]\n      : [fault === 'options status' ? 200 : 204, Number(fault === 'options runs')]\n  }\n  let body = 'passed'\n  try {\n    await testOrigin(service)\n  } catch {\n    body = 'caught'\n  }\n  return { status: 200, body }\n}\n",
    rows: [
      [['correct'], 'passed'],
      [['suffix'], 'caught'],
      [['options runs'], 'caught'],
      [['get'], 'caught'],
      [['subdomain'], 'caught'],
      [['scheme'], 'caught'],
      [['absent'], 'caught'],
      [['preflight'], 'caught'],
      [['denied runs'], 'caught'],
      [['options status'], 'caught'],
      [['allow'], 'caught'],
    ],
    labels: ['Correct service', 'Faulty service', 'Regression'],
    hint: 'Check both status and invocation count.',
    reason:
      'Combine origin categories with methods. Exact matches prevent lookalikes and counting calls detects side effects even on correct statuses. The test matrix grows as origins times methods.',
    follow: 'How should a reverse proxy affect these tests?',
  },
  {
    id: '017',
    instructions:
      'parents maps folder IDs (strings) to a parent ID or null. The starting tree is valid. Move id under parent or to root. Return [status,parents,auditCount]. Unknown folders give 404, cycles 409, audit failure 500 and success 200. Only success changes state and writes one audit.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(parents, id, parent, auditOK) {\n  // Complete this function.\n}\n",
      'helpers.js':
        'export function helper(parents, id, node) {\n  while (node !== null) {\n    if (node === id) return true\n    node = parents[node]\n  }\n  return false\n}\n',
    },
    reference: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(parents, id, parent, auditOK) {\n  if (!(id in parents) || (parent !== null && !(parent in parents)))\n    return [404, parents, 0]\n  if (helper(parents, id, parent)) return [409, parents, 0]\n  if (!auditOK) return [500, parents, 0]\n  return [200, { ...parents, [id]: parent }, 1]\n}\n",
      'helpers.js':
        'export function helper(parents, id, node) {\n  while (node !== null) {\n    if (node === id) return true\n    node = parents[node]\n  }\n  return false\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [{ a: null, b: 'a', c: 'b', d: null }, 'b', 'd', true],
        [200, { a: null, b: 'd', c: 'b', d: null }, 1],
      ],
      [
        [{ a: null, b: 'a', c: 'b', d: null }, 'a', 'c', true],
        [409, { a: null, b: 'a', c: 'b', d: null }, 0],
      ],
      [
        [{ a: null, b: 'a', c: 'b', d: null }, 'c', null, true],
        [200, { a: null, b: 'a', c: null, d: null }, 1],
      ],
      [
        [{ a: null, b: 'a', c: 'b', d: null }, 'b', 'b', true],
        [409, { a: null, b: 'a', c: 'b', d: null }, 0],
      ],
      [
        [{ a: null, b: 'a', c: 'b', d: null }, 'a', 'x', true],
        [404, { a: null, b: 'a', c: 'b', d: null }, 0],
      ],
      [
        [{ a: null, b: 'a', c: 'b', d: null }, 'e', null, true],
        [404, { a: null, b: 'a', c: 'b', d: null }, 0],
      ],
      [
        [{ a: null, b: 'a', c: 'b', d: null }, 'd', 'b', false],
        [500, { a: null, b: 'a', c: 'b', d: null }, 0],
      ],
      [
        [{ a: null, b: 'a', c: 'b', d: null }, 'd', 'c', true],
        [200, { a: null, b: 'a', c: 'b', d: 'c' }, 1],
      ],
      [
        [{ a: null, b: 'a', c: 'b', d: null }, 'b', null, false],
        [500, { a: null, b: 'a', c: 'b', d: null }, 0],
      ],
      [
        [{ a: null, b: 'a', c: 'b', d: null }, 'c', 'a', true],
        [200, { a: null, b: 'a', c: 'a', d: null }, 1],
      ],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Walk upward from the proposed new parent.',
    reason:
      'Reject if any ancestor is the moving folder. Model rollback by returning the original map on audit failure. Traversal costs O(height), copying costs O(n).',
    follow: 'How would you prevent two concurrent moves forming a cycle?',
  },
  {
    id: '020',
    instructions:
      'Starting profile is [version,name]. Apply writes [expectedVersion,newName] in order. Return {profile,statuses}. Matching writes increment version and return 200. Others return 409 without changing the profile.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(profile, writes) {\n  const statuses = writes.map(([v, name]) => {\n    profile = helper(v, name)\n    return 200\n  })\n  return { profile, statuses }\n}\n",
      'helpers.js': 'export function helper(v, name) {\n  return [v + 1, name]\n}\n',
    },
    reference: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(profile, writes) {\n  const statuses = []\n  for (const [v, name] of writes) {\n    if (profile[0] !== v) {\n      statuses.push(409)\n      continue\n    }\n    profile = helper(v, name)\n    statuses.push(200)\n  }\n  return { profile, statuses }\n}\n",
      'helpers.js': 'export function helper(v, name) {\n  return [v + 1, name]\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [
          [1, 'a'],
          [
            [1, 'user0'],
            [1, 'user1'],
          ],
        ],
        { profile: [2, 'user0'], statuses: [200, 409] },
      ],
      [[[1, 'a'], []], { profile: [1, 'a'], statuses: [] }],
      [[[1, 'a'], [[0, 'user0']]], { profile: [1, 'a'], statuses: [409] }],
      [[[1, 'a'], [[2, 'user0']]], { profile: [1, 'a'], statuses: [409] }],
      [
        [
          [1, 'a'],
          [
            [1, 'user0'],
            [2, 'user1'],
            [2, 'user2'],
          ],
        ],
        { profile: [3, 'user1'], statuses: [200, 200, 409] },
      ],
      [
        [
          [1, 'a'],
          [
            [1, 'user0'],
            [2, 'user1'],
            [3, 'user2'],
          ],
        ],
        { profile: [4, 'user2'], statuses: [200, 200, 200] },
      ],
      [
        [
          [1, 'a'],
          [
            [3, 'user0'],
            [1, 'user1'],
            [2, 'user2'],
          ],
        ],
        { profile: [3, 'user2'], statuses: [409, 200, 200] },
      ],
      [
        [
          [1, 'a'],
          [
            [1, 'user0'],
            [0, 'user1'],
          ],
        ],
        { profile: [2, 'user0'], statuses: [200, 409] },
      ],
      [
        [
          [0, 'a'],
          [
            [0, 'user0'],
            [0, 'user1'],
          ],
        ],
        { profile: [1, 'user0'], statuses: [200, 409] },
      ],
      [
        [
          [1, 'a'],
          [
            [2, 'user0'],
            [2, 'user1'],
          ],
        ],
        { profile: [1, 'a'], statuses: [409, 409] },
      ],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Compare every write with the current version.',
    reason:
      'A compare-and-set tests the version and updates only on success. Simulate it in order in O(n).',
    follow: 'What should the losing client fetch before retrying?',
  },
  {
    id: '022',
    instructions:
      'Call await posts() once to get author IDs. Call await authors(ids) once with distinct IDs in first-seen order for nonempty feeds. It returns a dictionary of uppercase names, missing x. Return names or null in post order. Examples show the feed.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(posts, authors) {\n  const out = []\n  for (const id of await posts()) out.push((await authors([id]))[id] ?? null)\n  return out\n}\n',
    },
    reference: {
      'solution.js':
        'export default async function solve(posts, authors) {\n  const ids = await posts()\n  if (!ids.length) return []\n  const byId = await authors([...new Set(ids)])\n  return ids.map((id) => byId[id] ?? null)\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  let n = 0,\n    b = 0\n  const ids = args[0],\n    batch = [...new Set(ids)]\n  const body = await solve(\n    async () => {\n      n++\n      return ids.slice()\n    },\n    async (xs) => {\n      b++\n      if (JSON.stringify(xs) !== JSON.stringify(batch)) throw Error('Check keys')\n      return Object.fromEntries(\n        xs.filter((x) => x !== 'x').map((x) => [x, x.toUpperCase()]),\n      )\n    },\n  )\n  if (n !== 1 || b !== Number(!!ids.length)) throw Error('Check read budget')\n  return { status: 200, body }\n}\n",
    rows: [
      [[['a', 'x', 'a']], ['A', null, 'A']],
      [[[]], []],
      [[['x']], [null]],
      [[['b', 'a']], ['B', 'A']],
      [[['b', 'b']], ['B', 'B']],
      [[['a']], ['A']],
      [[['a', 'x']], ['A', null]],
      [[['x', 'x']], [null, null]],
      [[['b', 'x', 'a']], ['B', null, 'A']],
      [[['a', 'b', 'a', 'b']], ['A', 'B', 'A', 'B']],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Deduplicate the read keys, not the feed.',
    reason:
      'Batch distinct keys then join in memory against the ordered feed. Two reads and linear memory replace per-row calls.',
    follow: 'What if the database limits batch size?',
  },
  {
    id: '027',
    instructions:
      'Document owner is 1 in workspace A. Each event is ["grant",actor,target,workspace,expiresAt] or ["read",user,time]. Return statuses. Only the owner grants in A (201). A read by the owner or an unexpired recipient returns 200. Otherwise return 403. A valid grant replaces any prior one.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(events) {\n  // Complete this function.\n}\n",
      'helpers.js':
        'export function helper(expires, time) {\n  return expires !== undefined && time < expires\n}\n',
    },
    reference: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(events) {\n  let grants = new Map()\n  return events.map(([op, a, b, w, t]) => {\n    if (op === 'read') return a === 1 || helper(grants.get(a), b) ? 200 : 403\n    if (a !== 1 || w !== 'A') return 403\n    grants.set(b, t)\n    return 201\n  })\n}\n",
      'helpers.js':
        'export function helper(expires, time) {\n  return expires !== undefined && time < expires\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [
          [
            ['grant', 1, 2, 'A', 5],
            ['read', 2, 5],
            ['read', 1, 6],
          ],
        ],
        [201, 403, 200],
      ],
      [
        [
          [
            ['grant', 2, 2, 'A', 5],
            ['read', 2, 1],
            ['read', 1, 6],
          ],
        ],
        [403, 403, 200],
      ],
      [
        [
          [
            ['grant', 1, 2, 'B', 5],
            ['read', 2, 2],
            ['read', 1, 6],
          ],
        ],
        [403, 403, 200],
      ],
      [
        [
          [
            ['grant', 1, 2, 'A', 5],
            ['read', 2, 1],
            ['read', 1, 6],
          ],
        ],
        [201, 200, 200],
      ],
      [
        [
          [
            ['grant', 2, 2, 'B', 5],
            ['read', 2, 3],
            ['read', 1, 6],
          ],
        ],
        [403, 403, 200],
      ],
      [
        [
          [
            ['grant', 1, 2, 'A', 5],
            ['read', 2, 0],
            ['read', 1, 6],
          ],
        ],
        [201, 200, 200],
      ],
      [
        [
          [
            ['grant', 1, 2, 'A', 5],
            ['read', 2, 20],
            ['read', 1, 6],
          ],
        ],
        [201, 403, 200],
      ],
      [
        [
          [
            ['grant', 1, 2, 'A', 5],
            ['read', 2, 2],
            ['read', 1, 6],
          ],
        ],
        [201, 200, 200],
      ],
      [
        [
          [
            ['grant', 3, 2, 'A', 5],
            ['read', 2, 0],
            ['read', 1, 6],
          ],
        ],
        [403, 403, 200],
      ],
      [
        [
          [
            ['grant', 1, 2, 'A', 5],
            ['read', 2, 7],
            ['read', 1, 6],
            ['grant', 1, 2, 'A', 8],
            ['read', 2, 7],
          ],
        ],
        [201, 403, 200, 201, 200],
      ],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Ownership is independent of delegated access.',
    reason:
      'Check the grant issuer and workspace first. Compare read time strictly against the latest expiration. Map lookups are constant on average.',
    follow: 'How would revocation invalidate a cached decision?',
  },
  {
    id: '030',
    instructions:
      'Input is a path from root to leaf. Each level contains a list of allow or deny rules for this user. Return "allow" or "deny" using the closest nonempty level, denying ties and missing rules.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(path) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        "export default async function solve(path) {\n  for (let i = path.length - 1; i >= 0; i--)\n    if (path[i].length) return path[i].includes('deny') ? 'deny' : 'allow'\n  return 'deny'\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [[[['allow'], ['deny']]], 'deny'],
      [[[['allow'], []]], 'allow'],
      [[[['deny'], ['allow']]], 'allow'],
      [[[['allow', 'deny']]], 'deny'],
      [[[[], []]], 'deny'],
      [[[['allow'], [], []]], 'allow'],
      [[[['deny'], ['allow', 'allow'], ['deny']]], 'deny'],
      [[[['allow'], ['allow', 'deny']]], 'deny'],
      [[[['deny', 'allow'], ['allow']]], 'allow'],
      [[[[]]], 'deny'],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Start where the requested resource lives.',
    reason:
      'Search outward until the first explicit level. A deny there takes precedence over every allow at that level. Worst-case work is linear.',
    follow: 'How would you explain the winning rule to an administrator?',
  },
  {
    id: '032',
    instructions:
      'Return a get(key) function from solve(load). Each fixture runs two waves of simultaneous reads, with load returning uppercase names except for x which rejects the first time. Reported outputs show both waves, with rejected reads represented by null. Do not cache settled values.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(load) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        'export default async function solve(load) {\n  const pending = new Map()\n  return (key) => {\n    if (!pending.has(key))\n      pending.set(\n        key,\n        load(key).finally(() => pending.delete(key)),\n      )\n    return pending.get(key)\n  }\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  const seen = new Map()\n  const get = await solve(async (k) => {\n    const n = seen.get(k) || 0\n    seen.set(k, n + 1)\n    if (k === 'x' && !n) throw Error('busy')\n    return k.toUpperCase()\n  })\n  const wave = () =>\n    Promise.all(\n      args[0].map(async (k) => {\n        try {\n          return await get(k)\n        } catch {\n          return null\n        }\n      }),\n    )\n  const body = [await wave(), await wave()]\n  for (const k of args[0])\n    if (seen.get(k) !== 2) throw Error('Expected one call per wave and key')\n  return { status: 200, body }\n}\n",
    rows: [
      [
        [['a', 'x', 'a']],
        [
          ['A', null, 'A'],
          ['A', 'X', 'A'],
        ],
      ],
      [[[]], [[], []]],
      [[['x']], [[null], ['X']]],
      [
        [['b', 'a']],
        [
          ['B', 'A'],
          ['B', 'A'],
        ],
      ],
      [
        [['b', 'b']],
        [
          ['B', 'B'],
          ['B', 'B'],
        ],
      ],
      [[['a']], [['A'], ['A']]],
      [
        [['a', 'x']],
        [
          ['A', null],
          ['A', 'X'],
        ],
      ],
      [
        [['x', 'x']],
        [
          [null, null],
          ['X', 'X'],
        ],
      ],
      [
        [['b', 'x', 'a']],
        [
          ['B', null, 'A'],
          ['B', 'X', 'A'],
        ],
      ],
      [
        [['a', 'b', 'a', 'b']],
        [
          ['A', 'B', 'A', 'B'],
          ['A', 'B', 'A', 'B'],
        ],
      ],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Save a pending promise before returning it.',
    reason:
      'A shared promise coalesces reads. Delete it in finally so errors and successes release the key. Space is bounded by active keys.',
    follow: 'What if a provider never settles?',
  },
  {
    id: '035',
    instructions:
      'Process [workspace,product,language] reads and [workspace,product] edits. Return a list of "hit" or "miss" for reads only. Reads populate the cache. Edits invalidate every translation for that workspace and product.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(events) {\n  const cache = new Set(),\n    out = []\n  for (const [w, p, l] of events) {\n    if (!l) cache.delete(p)\n    else {\n      out.push(cache.has(p) ? 'hit' : 'miss')\n      cache.add(p)\n    }\n  }\n  return out\n}\n",
      'helpers.js':
        'export function helper(w, p) {\n  return JSON.stringify([w, p])\n}\n',
    },
    reference: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(events) {\n  const cache = new Map(),\n    out = []\n  for (const [w, p, l] of events) {\n    let k = helper(w, p)\n    if (!l) {\n      cache.delete(k)\n      continue\n    }\n    if (!cache.has(k)) cache.set(k, new Set())\n    let s = cache.get(k)\n    out.push(s.has(l) ? 'hit' : 'miss')\n    s.add(l)\n  }\n  return out\n}\n",
      'helpers.js':
        'export function helper(w, p) {\n  return JSON.stringify([w, p])\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [
          [
            ['a', '1', 'e'],
            ['a', '1', 'f'],
            ['a', '1', 'e'],
          ],
        ],
        ['miss', 'miss', 'hit'],
      ],
      [
        [
          [
            ['a', '1', 'e'],
            ['a', '1'],
            ['a', '1', 'e'],
          ],
        ],
        ['miss', 'miss'],
      ],
      [
        [
          [
            ['a', '1', 'e'],
            ['b', '1', 'e'],
            ['a', '1'],
            ['b', '1', 'e'],
          ],
        ],
        ['miss', 'miss', 'hit'],
      ],
      [
        [
          [
            ['a', '1', 'e'],
            ['a', '2', 'e'],
            ['a', '1'],
            ['a', '2', 'e'],
          ],
        ],
        ['miss', 'miss', 'hit'],
      ],
      [
        [
          [
            ['a', '1'],
            ['a', '1', 'e'],
          ],
        ],
        ['miss'],
      ],
      [
        [
          [
            ['b', '2', 'e'],
            ['b', '2', 'f'],
            ['b', '2'],
            ['b', '2', 'f'],
            ['b', '2', 'e'],
          ],
        ],
        ['miss', 'miss', 'miss', 'miss'],
      ],
      [
        [
          [
            ['b', '1', 'e'],
            ['b', '1', 'e'],
          ],
        ],
        ['miss', 'hit'],
      ],
      [
        [
          [
            ['a', '1', 'e'],
            ['a', '1', 'e'],
            ['b', '1'],
            ['a', '1', 'e'],
          ],
        ],
        ['miss', 'hit', 'hit'],
      ],
      [
        [
          [
            ['a', '1', 'e'],
            ['a', '1', 'f'],
            ['a', '1', 'f'],
          ],
        ],
        ['miss', 'miss', 'hit'],
      ],
      [
        [
          [
            ['a', '1', 'e'],
            ['b', '1', 'f'],
            ['b', '1', 'e'],
          ],
        ],
        ['miss', 'miss', 'miss'],
      ],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Group translations by workspace and product.',
    reason:
      'Use a map of language sets. Deleting a group invalidates all variants in one operation. Expected processing time is linear.',
    follow: 'What if a read completes after an invalidation?',
  },
  {
    id: '037',
    instructions:
      'Events are ["add",due], ["cancel",id] and ["tick",now]. IDs start at 1. Return one value per event. Add returns an ID, cancel returns whether pending work was removed, tick returns newly sent IDs in creation order.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(events) {\n  // Complete this function.\n}\n",
      'helpers.js': 'export function helper(due, now) {\n  return due <= now\n}\n',
    },
    reference: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(events) {\n  const jobs = new Map()\n  let id = 0\n  return events.map(([op, n]) => {\n    if (op === 'add') {\n      jobs.set(++id, n)\n      return id\n    }\n    if (op === 'cancel') return jobs.delete(n)\n    let sent = []\n    for (const [key, due] of jobs)\n      if (helper(due, n)) {\n        sent.push(key)\n        jobs.delete(key)\n      }\n    return sent\n  })\n}\n",
      'helpers.js': 'export function helper(due, now) {\n  return due <= now\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [
          [
            ['add', 2],
            ['cancel', 1],
            ['tick', 2],
          ],
        ],
        [1, true, []],
      ],
      [[[['tick', 0]]], [[]]],
      [
        [
          [
            ['add', 1],
            ['tick', 1],
            ['tick', 1],
          ],
        ],
        [1, [1], []],
      ],
      [
        [
          [
            ['add', 2],
            ['add', 1],
            ['tick', 1],
            ['tick', 2],
          ],
        ],
        [1, 2, [2], [1]],
      ],
      [
        [
          [
            ['add', 1],
            ['cancel', 1],
            ['cancel', 1],
          ],
        ],
        [1, true, false],
      ],
      [
        [
          [
            ['add', 3],
            ['tick', 2],
            ['cancel', 1],
            ['tick', 3],
          ],
        ],
        [1, [], true, []],
      ],
      [
        [
          [
            ['add', 1],
            ['tick', 2],
            ['cancel', 1],
          ],
        ],
        [1, [1], false],
      ],
      [
        [
          [
            ['cancel', 2],
            ['add', 1],
            ['add', 0],
            ['tick', 2],
          ],
        ],
        [false, 1, 2, [1, 2]],
      ],
      [
        [
          [
            ['add', 2],
            ['add', 2],
            ['tick', 2],
          ],
        ],
        [1, 2, [1, 2]],
      ],
      [
        [
          [
            ['add', 0],
            ['tick', 0],
          ],
        ],
        [1, [1]],
      ],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Keep pending jobs separate from the next ID counter.',
    reason:
      'Use insertion order to break dispatch ties. Removing sent jobs makes repeated ticks harmless. Each tick scans outstanding jobs.',
    follow: 'How would you handle a crash during sending?',
  },
  {
    id: '040',
    instructions:
      'Accept [tenant,job] events. A null event requests one dispatch. Return the dispatched job names or null for each empty dispatch. New active tenants join the tail. Rotate after each dispatch.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(events) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        'export default async function solve(events) {\n  const queues = new Map(),\n    out = []\n  for (const item of events) {\n    if (item) {\n      let [t, j] = item\n      if (!queues.has(t)) queues.set(t, [])\n      queues.get(t).push(j)\n    } else if (!queues.size) out.push(null)\n    else {\n      let [t, q] = queues.entries().next().value\n      out.push(q.shift())\n      queues.delete(t)\n      if (q.length) queues.set(t, q)\n    }\n  }\n  return out\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [[['a', 'a0'], ['a', 'a1'], ['b', 'b2'], null, null, null]],
        ['a0', 'b2', 'a1'],
      ],
      [[[null, null]], [null, null]],
      [
        [[['a', 'a0'], ['b', 'b1'], null, ['a', 'a3'], null, null]],
        ['a0', 'b1', 'a3'],
      ],
      [
        [
          [
            ['a', 'a0'],
            ['a', 'a1'],
            ['a', 'a2'],
            ['b', 'b3'],
            ['b', 'b4'],
            null,
            null,
            null,
            null,
            null,
          ],
        ],
        ['a0', 'b3', 'a1', 'b4', 'a2'],
      ],
      [
        [[['a', 'a0'], null, ['a', 'a2'], null, ['b', 'b4'], null, null]],
        ['a0', 'a2', 'b4', null],
      ],
      [
        [[['a', 'a0'], ['b', 'b1'], ['c', 'c2'], null, null, null]],
        ['a0', 'b1', 'c2'],
      ],
      [[[['a', 'a0'], null, null]], ['a0', null]],
      [
        [[['a', 'a0'], ['a', 'a1'], null, ['b', 'b3'], null, null]],
        ['a0', 'a1', 'b3'],
      ],
      [
        [[['a', 'a0'], ['b', 'b1'], null, ['c', 'c3'], null, null, null]],
        ['a0', 'b1', 'c3', null],
      ],
      [
        [[['a', 'a0'], ['a', 'a1'], ['a', 'a2'], null, null, null]],
        ['a0', 'a1', 'a2'],
      ],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Rotate tenants rather than individual jobs.',
    reason:
      'Use insertion order for tenant rotation and a FIFO per tenant. Removing the head with shift is linear in queue length. A deque avoids that cost.',
    follow: 'How would weights affect fairness?',
  },
  {
    id: '042',
    instructions:
      'The deadline is inclusive. Each panel is [elapsed,value] where null means failure. First panel is mandatory. Return {status:503} on mandatory failure, otherwise {status:200,values,missing} with unavailable values null and missing zero-based indexes. All calls start at time zero.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(deadline, panels) {\n  // Complete this function.\n}\n",
      'helpers.js':
        'export function helper([elapsed, value], deadline) {\n  return elapsed <= deadline ? value : null\n}\n',
    },
    reference: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(deadline, panels) {\n  const values = panels.map((p) => helper(p, deadline))\n  if (values[0] === null) return { status: 503 }\n  return {\n    status: 200,\n    values,\n    missing: values.flatMap((v, i) => (v === null ? [i] : [])),\n  }\n}\n",
      'helpers.js':
        'export function helper([elapsed, value], deadline) {\n  return elapsed <= deadline ? value : null\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [
          5,
          [
            [2, 1],
            [6, 2],
          ],
        ],
        { status: 200, values: [1, null], missing: [1] },
      ],
      [[5, [[5, 0]]], { status: 200, values: [0], missing: [] }],
      [[5, [[6, 1]]], { status: 503 }],
      [[5, [[1, null]]], { status: 503 }],
      [
        [
          5,
          [
            [1, 'a'],
            [2, null],
          ],
        ],
        { status: 200, values: ['a', null], missing: [1] },
      ],
      [
        [
          5,
          [
            [1, false],
            [5, 1],
          ],
        ],
        { status: 200, values: [false, 1], missing: [] },
      ],
      [
        [
          5,
          [
            [2, 1],
            [8, 3],
            [9, 2],
          ],
        ],
        { status: 200, values: [1, null, null], missing: [1, 2] },
      ],
      [[5, [[0, 1]]], { status: 200, values: [1], missing: [] }],
      [
        [
          5,
          [
            [1, ''],
            [1, 0],
          ],
        ],
        { status: 200, values: ['', 0], missing: [] },
      ],
      [
        [
          5,
          [
            [5, 1],
            [5, 2],
          ],
        ],
        { status: 200, values: [1, 2], missing: [] },
      ],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Evaluate every panel against the same deadline.',
    reason:
      'Map elapsed times to values first. Check for null explicitly so zero survives. Gathering missing indices takes O(n).',
    follow: 'How would you cancel late calls?',
  },
  {
    id: '045',
    instructions:
      'Given deadline, base delay and immediate outcomes ("retry","ok","fatal"), return attempt start times from zero. Double the delay after every retry. Stop before the deadline, on success or fatal error, or when outcomes run out.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(deadline, base, outcomes) {\n  return outcomes.map((_, i) => i * base).filter((t) => t <= deadline)\n}\n',
    },
    reference: {
      'solution.js':
        "export default async function solve(deadline, base, outcomes) {\n  const times = []\n  let t = 0\n  for (const r of outcomes) {\n    if (t >= deadline) break\n    times.push(t)\n    if (r !== 'retry') break\n    t += base\n    base *= 2\n  }\n  return times\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [3, 1, ['retry', 'retry', 'retry']],
        [0, 1],
      ],
      [[0, 1, ['ok']], []],
      [
        [8, 1, ['retry', 'fatal', 'retry', 'ok']],
        [0, 1],
      ],
      [
        [10, 2, ['retry', 'retry', 'ok']],
        [0, 2, 6],
      ],
      [[1, 1, ['retry', 'retry']], [0]],
      [[12, 2, ['ok', 'retry', 'retry', 'ok']], [0]],
      [[2, 3, ['retry', 'ok']], [0]],
      [
        [8, 1, ['retry', 'retry', 'retry', 'retry', 'retry']],
        [0, 1, 3, 7],
      ],
      [[5, 1, []], []],
      [[3, 1, ['fatal']], [0]],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Check the proposed start before recording it.',
    reason:
      'Advance a virtual clock after retryable failures only. Exponential backoff bounds the attempt count logarithmically for a positive base.',
    follow: 'Why add jitter?',
  },
  {
    id: '047',
    instructions:
      'Nodes are [id,active,weight,capacity,draining]. Choose the non-draining node below capacity with the smallest active / weight, breaking ties by ascending string ID. Return null if none. All weights are positive.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(nodes) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        'export default async function solve(nodes) {\n  let best = null,\n    min = Infinity\n  for (const [id, n, w, cap, drain] of nodes) {\n    if (drain || n >= cap) continue\n    const score = n / w\n    if (score < min || (score === min && id < best)) {\n      min = score\n      best = id\n    }\n  }\n  return best\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [
          [
            ['z', 2, 4, 3, false],
            ['y', 1, 1, 3, false],
          ],
        ],
        'z',
      ],
      [[[]], null],
      [
        [
          [
            ['z', 1, 1, 3, false],
            ['y', 1, 1, 3, false],
          ],
        ],
        'y',
      ],
      [[[['z', 3, 1, 3, false]]], null],
      [[[['z', 0, 1, 3, true]]], null],
      [
        [
          [
            ['z', 1, 1, 3, true],
            ['y', 2, 3, 3, false],
          ],
        ],
        'y',
      ],
      [
        [
          [
            ['z', 0, 2, 3, false],
            ['y', 0, 3, 3, false],
          ],
        ],
        'y',
      ],
      [
        [
          [
            ['z', 2, 2, 3, false],
            ['y', 3, 9, 3, false],
          ],
        ],
        'z',
      ],
      [
        [
          [
            ['z', 1, 2, 3, false],
            ['y', 2, 4, 3, false],
          ],
        ],
        'y',
      ],
      [
        [
          [
            ['z', 1, 1, 3, false],
            ['y', 1, 2, 3, false],
            ['x', 0, 1, 3, false],
          ],
        ],
        'x',
      ],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Discard ineligible nodes before comparing load.',
    reason:
      'Keep a running best score and apply a deterministic secondary comparison. The scan is O(n) with constant extra space.',
    follow: 'What if the load report is stale?',
  },
  {
    id: '050',
    instructions:
      'Compare JSON values. Return the first mismatching path or null. Start at $, traverse object keys in ascending order and arrays numerically. Append .key for both. Keys have no dots. Ignore exact listed paths, including missing fields. Distinguish absence from null.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(left, right, ignore) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        "export default async function solve(left, right, ignore) {\n  const skip = new Set(ignore)\n  function diff(a, b, p) {\n    if (skip.has(p) || a === b) return null\n    if (\n      !a ||\n      !b ||\n      typeof a !== 'object' ||\n      typeof b !== 'object' ||\n      Array.isArray(a) !== Array.isArray(b)\n    )\n      return p\n    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])]\n    keys.sort(Array.isArray(a) ? (x, y) => x - y : undefined)\n    for (const k of keys) {\n      const r = diff(\n        Object.hasOwn(a, k) ? a[k] : undefined,\n        Object.hasOwn(b, k) ? b[k] : undefined,\n        p + '.' + k,\n      )\n      if (r) return r\n    }\n    return null\n  }\n  return diff(left, right, '$')\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [[{ t: 1, a: 2 }, { a: 2, t: 3 }, ['$.t']], null],
      [[{}, { x: null }, []], '$.x'],
      [[[1, 2], [2, 1], []], '$.0'],
      [[1, '1', []], '$'],
      [[null, false, []], '$'],
      [[{}, [], []], '$'],
      [[{ z: 1, a: 3 }, {}, []], '$.a'],
      [[[1], [1, 2], ['$.1']], null],
      [[{ r: [1] }, { r: [0] }, []], '$.r.0'],
      [[{}, {}, []], null],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Walk the union of keys in a deterministic order.',
    reason:
      'Stop at ignored paths before checking type and value. Missing properties map to undefined, distinct from JSON null. Sorting sibling keys adds O(k log k) per object.',
    follow: 'How would you limit work on deeply nested traces?',
  },
]
export const medium = content.map(define)
