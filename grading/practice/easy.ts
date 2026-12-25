import { define, type Definition } from './define.ts'
const content: Definition[] = [
  {
    id: '003',
    instructions:
      'Process a batch of POST bodies. Each is a nonempty array of positive integer book IDs. Return one response per body. Invalid or repeated IDs within one body yield {status:400}. On success assign consecutive IDs from 1, set location to /lists/{id}, and include books in original order.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(bodies) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        "export default async function solve(bodies) {\n  let id = 0\n  return bodies.map((books) =>\n    Array.isArray(books) &&\n    books.length &&\n    books.every((x) => Number.isInteger(x) && x > 0) &&\n    new Set(books).size === books.length\n      ? { status: 201, location: '/lists/' + ++id, books }\n      : { status: 400 },\n  )\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [[[2, 1], [2, 2], [3]]],
        [
          { status: 201, location: '/lists/1', books: [2, 1] },
          { status: 400 },
          { status: 201, location: '/lists/2', books: [3] },
        ],
      ],
      [[[[]]], [{ status: 400 }]],
      [[[[0], [1]]], [{ status: 400 }, { status: 201, location: '/lists/1', books: [1] }]],
      [
        [[[1.1], ['1'], [1]]],
        [{ status: 400 }, { status: 400 }, { status: 201, location: '/lists/1', books: [1] }],
      ],
      [[[]], []],
      [[[null, [4]]], [{ status: 400 }, { status: 201, location: '/lists/1', books: [4] }]],
      [
        [[[2], [2]]],
        [
          { status: 201, location: '/lists/1', books: [2] },
          { status: 201, location: '/lists/2', books: [2] },
        ],
      ],
      [[[[3, 4, 3]]], [{ status: 400 }]],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Validate the entire body before allocating an ID.',
    reason:
      'A set catches repeated IDs in linear time. Only the successful branch increments the sequence, so rejected requests leave no gaps.',
    follow: 'Where would the ID come from with multiple servers?',
  },
  {
    id: '006',
    instructions:
      'Return an array of invalid field names in order start, end, capacity. Times are nonnegative integer minutes. End must exceed a valid start. Capacity must be an integer from 1 through 50.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(invite) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        "export default async function solve(invite) {\n  let { start, end, capacity } = invite\n  let valid = (x) => Number.isInteger(x) && x >= 0\n  let errors = []\n  if (!valid(start)) errors.push('start')\n  if (!valid(end) || (valid(start) && end <= start)) errors.push('end')\n  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 50)\n    errors.push('capacity')\n  return errors\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [[{ start: 0, end: 1, capacity: 50 }], []],
      [[{ start: 2, end: 2, capacity: 1 }], ['end']],
      [[{ start: -1, end: -1, capacity: 0 }], ['start', 'end', 'capacity']],
      [[{ start: 1, end: 0, capacity: 2 }], ['end']],
      [[{ start: '2', end: 3, capacity: 4 }], ['start']],
      [[{ start: 2, end: 4, capacity: 51 }], ['capacity']],
      [[{ start: 0, end: 3, capacity: 1.5 }], ['capacity']],
      [[{}], ['start', 'end', 'capacity']],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Check the two times individually before comparing them.',
    reason:
      'Accumulate errors in contract order. Independent checks report every bad field in constant time.',
    follow: 'How should a client map errors to form controls?',
  },
  {
    id: '011',
    instructions:
      'api(method) returns {status,length,body} for a three-byte file abc. GET returns abc. HEAD returns an empty string. Both return 200 and length 3. Run the exported test function against the supplied service. The fixture names a service variant. Your tests must finish on correct implementations and throw on faulty ones.',
    constraints: [
      'Use check(condition) to assert results. All calls are synchronous.',
      'Use fresh inputs for each check.',
    ],
    files: {
      'tests.js':
        "function check(ok) {\n  if (!ok) throw Error('Failed check')\n}\nexport function testDownload(api) {\n  // Exercise api and call check(condition).\n}\n",
    },
    reference: {
      'tests.js':
        "function check(ok) {\n  if (!ok) throw Error('Failed check')\n}\nexport function testDownload(api) {\n  for (const m of ['GET', 'HEAD']) {\n    const r = api(m)\n    check(r.status === 200)\n    check(r.length === 3)\n    check(r.body === (m === 'GET' ? 'abc' : ''))\n  }\n}\n",
    },
    harness:
      "import { testDownload } from './tests.js'\nexport default async function ({ args: [fault] }) {\n  function service(m) {\n    const head = m === 'HEAD'\n    return {\n      status: fault === m + ' status' ? 404 : 200,\n      length: fault === m + ' length' ? undefined : 3,\n      body: fault === m + ' bytes' ? (head ? 'abc' : '') : head ? '' : 'abc',\n    }\n  }\n  let body = 'passed'\n  try {\n    await testDownload(service)\n  } catch {\n    body = 'caught'\n  }\n  return { status: 200, body }\n}\n",
    rows: [
      [['correct'], 'passed'],
      [['HEAD bytes'], 'caught'],
      [['GET length'], 'caught'],
      [['HEAD length'], 'caught'],
      [['GET bytes'], 'caught'],
      [['HEAD status'], 'caught'],
      [['GET status'], 'caught'],
    ],
    labels: ['Correct service', 'Faulty service', 'Regression'],
    hint: 'Compare metadata separately from bytes.',
    reason:
      'Loop over both methods. Assert the common status and length, then check the method-specific body. Six assertions cover this fixed fixture.',
    follow: 'What would change for an empty file?',
  },
  {
    id: '013',
    instructions:
      'Call lookup(id) once per input. Return an ordered array of {value} or {error:message}. Examples supply only ids. The lookup returns the uppercase ID or rejects for x with Error("missing").',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(ids, lookup) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        'export default async function solve(ids, lookup) {\n  return Promise.all(\n    ids.map(async (id) => {\n      try {\n        return { value: await lookup(id) }\n      } catch (e) {\n        return { error: e.message }\n      }\n    }),\n  )\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  const [keys] = args\n  let calls = []\n  const fetch = async (k) => {\n    calls.push(k)\n    if (k === 'a') await Promise.resolve()\n    if (k === 'x') throw Error('missing')\n    return k.toUpperCase()\n  }\n  const body = await solve(keys, fetch)\n  if (calls.sort().join() != [...keys].sort().join())\n    throw Error('Call each occurrence once')\n  return { status: 200, body }\n}\n",
    rows: [
      [[['a', 'x', 'a']], [{ value: 'A' }, { error: 'missing' }, { value: 'A' }]],
      [[[]], []],
      [[['x']], [{ error: 'missing' }]],
      [[['a', 'b', 'c']], [{ value: 'A' }, { value: 'B' }, { value: 'C' }]],
      [[['x', 'b', 'x']], [{ error: 'missing' }, { value: 'B' }, { error: 'missing' }]],
      [[['z', 'z']], [{ value: 'Z' }, { value: 'Z' }]],
      [[['a']], [{ value: 'A' }]],
      [[['b', 'x', 'a']], [{ value: 'B' }, { error: 'missing' }, { value: 'A' }]],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Catch failures inside the mapped task.',
    reason:
      'Promise.all preserves input positions. Converting each error into a value prevents an early rejection. Space is linear.',
    follow: 'How could you cap outstanding calls?',
  },
  {
    id: '016',
    instructions:
      'Return avatar strings in author order. Call fetchAvatar(id) once per distinct author. The fixture returns uppercase IDs and rejects for x. Use "default" on failure. Examples supply the author list.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        "export default async function solve(authors, fetchAvatar) {\n  return Promise.all(authors.map((id) => fetchAvatar(id).catch(() => 'default')))\n}\n",
    },
    reference: {
      'solution.js':
        "export default async function solve(authors, fetchAvatar) {\n  const seen = new Map()\n  for (const id of authors)\n    if (!seen.has(id))\n      seen.set(\n        id,\n        fetchAvatar(id).catch(() => 'default'),\n      )\n  return Promise.all(authors.map((id) => seen.get(id)))\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  const [keys] = args\n  let calls = []\n  const fetch = async (k) => {\n    calls.push(k)\n    if (k === 'a') await Promise.resolve()\n    if (k === 'x') throw Error('missing')\n    return k.toUpperCase()\n  }\n  const body = await solve(keys, fetch)\n  if (calls.sort().join() != [...new Set(keys)].sort().join())\n    throw Error('Fetch each distinct ID once')\n  return { status: 200, body }\n}\n",
    rows: [
      [[['a', 'x', 'a']], ['A', 'default', 'A']],
      [[[]], []],
      [[['x']], ['default']],
      [[['a', 'b', 'c']], ['A', 'B', 'C']],
      [[['x', 'b', 'x']], ['default', 'B', 'default']],
      [[['z', 'z']], ['Z', 'Z']],
      [[['a']], ['A']],
      [[['b', 'x', 'a']], ['B', 'default', 'A']],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Cache the pending promise, including the fallback.',
    reason:
      'A per-request map shares one lookup per author. Reconstruct the sequence from the original IDs in linear time.',
    follow: 'Should failures be cached across requests?',
  },
  {
    id: '018',
    instructions:
      'Await save(row) for every row. Return {saved,failed}. Fixture rows are strings. x rejects and a finishes late. Examples provide rows only.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(rows, save) {\n  let saved = 0,\n    failed = 0\n  rows.forEach(async (row) => {\n    try {\n      await save(row)\n      saved++\n    } catch {\n      failed++\n    }\n  })\n  return { saved, failed }\n}\n',
    },
    reference: {
      'solution.js':
        "export default async function solve(rows, save) {\n  const results = await Promise.allSettled(rows.map(save))\n  const saved = results.filter((r) => r.status === 'fulfilled').length\n  return { saved, failed: rows.length - saved }\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  const [keys] = args\n  let calls = []\n  const fetch = async (k) => {\n    calls.push(k)\n    if (k === 'a') await Promise.resolve()\n    if (k === 'x') throw Error('missing')\n    return k.toUpperCase()\n  }\n  const body = await solve(keys, fetch)\n  if (calls.sort().join() != [...keys].sort().join())\n    throw Error('Save each row once')\n  return { status: 200, body }\n}\n",
    rows: [
      [[['a', 'x', 'a']], { saved: 2, failed: 1 }],
      [[[]], { saved: 0, failed: 0 }],
      [[['x']], { saved: 0, failed: 1 }],
      [[['a', 'b', 'c']], { saved: 3, failed: 0 }],
      [[['x', 'b', 'x']], { saved: 1, failed: 2 }],
      [[['z', 'z']], { saved: 2, failed: 0 }],
      [[['a']], { saved: 1, failed: 0 }],
      [[['b', 'x', 'a']], { saved: 2, failed: 1 }],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Does forEach wait for its callback?',
    reason:
      'Wait for all settlements before counting. A rejection contributes to failed without discarding later successes. Storage is O(n).',
    follow: 'How would you process a million rows?',
  },
  {
    id: '021',
    instructions:
      'For each request [method,maintenance], append 503 for blocked writes or 200 otherwise. Return {statuses,writes}, with writes listing only methods reaching storage. GET and HEAD are reads.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(requests) {\n  const statuses = [],\n    writes = []\n  for (const [method, offline] of requests) {\n    if (offline && !helper(method)) statuses.push(503)\n    if (!helper(method)) writes.push(method)\n    statuses.push(200)\n  }\n  return { statuses, writes }\n}\n",
      'helpers.js':
        "export function helper(method) {\n  return method === 'GET' || method === 'HEAD'\n}\n",
    },
    reference: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(requests) {\n  const statuses = [],\n    writes = []\n  for (const [method, offline] of requests) {\n    if (helper(method)) {\n      statuses.push(200)\n      continue\n    }\n    if (offline) {\n      statuses.push(503)\n      continue\n    }\n    writes.push(method)\n    statuses.push(200)\n  }\n  return { statuses, writes }\n}\n",
      'helpers.js':
        "export function helper(method) {\n  return method === 'GET' || method === 'HEAD'\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [
          [
            ['GET', true],
            ['POST', true],
          ],
        ],
        { statuses: [200, 503], writes: [] },
      ],
      [[[['POST', true]]], { statuses: [503], writes: [] }],
      [
        [
          [
            ['HEAD', true],
            ['DELETE', true],
          ],
        ],
        { statuses: [200, 503], writes: [] },
      ],
      [
        [
          [
            ['PATCH', true],
            ['PUT', true],
          ],
        ],
        { statuses: [503, 503], writes: [] },
      ],
      [
        [
          [
            ['GET', true],
            ['HEAD', true],
          ],
        ],
        { statuses: [200, 200], writes: [] },
      ],
      [
        [
          [
            ['PUT', false],
            ['DELETE', false],
          ],
        ],
        { statuses: [200, 200], writes: ['PUT', 'DELETE'] },
      ],
      [
        [
          [
            ['POST', false],
            ['POST', true],
          ],
        ],
        { statuses: [200, 503], writes: ['POST'] },
      ],
      [
        [
          [
            ['DELETE', true],
            ['GET', true],
            ['POST', true],
          ],
        ],
        { statuses: [503, 200, 503], writes: [] },
      ],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'A response does not stop subsequent statements.',
    reason:
      'Continue immediately after a rejection. An early exit prevents both an extra status and a write. Work is linear in requests.',
    follow: 'How would this look with Express next()?',
  },
  {
    id: '023',
    instructions:
      'Return {header,log} with the same ID in both. Reuse 1–12 ASCII letters, digits or hyphens. Otherwise call generate() once. It returns "new-1". Only the incoming value appears in examples.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(incoming, generate) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        "export default async function solve(incoming, generate) {\n  const id =\n    typeof incoming === 'string' && /^[a-zA-Z0-9-]{1,12}$/.test(incoming)\n      ? incoming\n      : generate()\n  return { header: id, log: id }\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  let n = 0\n  let body = await solve(args[0], () => {\n    n++\n    return 'new-1'\n  })\n  if (\n    n !==\n    Number(!(typeof args[0] === 'string' && /^[a-zA-Z0-9-]{1,12}$/.test(args[0])))\n  )\n    throw Error('Unexpected generator count')\n  return { status: 200, body }\n}\n",
    rows: [
      [['abc-1'], { header: 'abc-1', log: 'abc-1' }],
      [[null], { header: 'new-1', log: 'new-1' }],
      [[''], { header: 'new-1', log: 'new-1' }],
      [['bad id'], { header: 'new-1', log: 'new-1' }],
      [['123456789012'], { header: '123456789012', log: '123456789012' }],
      [['1234567890123'], { header: 'new-1', log: 'new-1' }],
      [[42], { header: 'new-1', log: 'new-1' }],
      [['A'], { header: 'A', log: 'A' }],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Validate type before matching the allowed characters.',
    reason:
      'Select the ID once and reuse it in both fields. The bounded pattern checks at most thirteen positions.',
    follow: 'Should IDs be unique across services?',
  },
  {
    id: '026',
    instructions:
      'Call json() for application/json, text() for text/plain or neither for unsupported media. Return the parser result or 415. Ignore case, surrounding spaces and semicolon parameters. Fixture parsers return their names.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(type, json, text) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        "export default async function solve(type, json, text) {\n  const mime = (type || '').split(';')[0].trim().toLowerCase()\n  if (mime === 'application/json') return json()\n  if (mime === 'text/plain') return text()\n  return 415\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  let calls = []\n  const use = (k) => () => {\n    calls.push(k)\n    return k\n  }\n  let body = await solve(args[0], use('json'), use('text'))\n  if (calls.join() !== (body === 415 ? '' : body) || calls.length > 1)\n    throw Error('Check parser calls')\n  return { status: 200, body }\n}\n",
    rows: [
      [['text/plain; charset=utf-8'], 'text'],
      [[null], 415],
      [['application/json'], 'json'],
      [['Text/Plain '], 'text'],
      [[' application/json ;x=y'], 'json'],
      [['text/json'], 415],
      [[''], 415],
      [['application/jsonp'], 415],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Separate the media type from its parameters.',
    reason:
      'Normalize the segment before the first semicolon. Exact comparisons avoid prefix matches and dispatch at most once. Work scales with header length.',
    follow: 'What status fits invalid JSON with a valid type?',
  },
  {
    id: '028',
    instructions:
      'Process [user,article] pairs in order. Assign IDs from 1 and return one ID per pair. A null event simulates a restart. Keep existing records. IDs in the input are positive integers.',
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
        "export default async function solve(events) {\n  const ids = new Map(),\n    result = []\n  for (const pair of events) {\n    if (pair === null) continue\n    let k = pair.join(':')\n    if (!ids.has(k)) ids.set(k, ids.size + 1)\n    result.push(ids.get(k))\n  }\n  return result\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [[[[1, 2], null, [1, 2]]], [1, 1]],
      [[[]], []],
      [
        [
          [
            [1, 1],
            [2, 1],
          ],
        ],
        [1, 2],
      ],
      [
        [
          [
            [1, 23],
            [12, 3],
          ],
        ],
        [1, 2],
      ],
      [
        [
          [
            [1, 2],
            [1, 3],
          ],
        ],
        [1, 2],
      ],
      [
        [
          [
            [1, 1],
            [1, 1],
            [2, 2],
          ],
        ],
        [1, 1, 2],
      ],
      [[[null]], []],
      [[[[2, 1], null, null, [1, 2], [2, 1]]], [1, 2, 1]],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Both parts identify a favorite.',
    reason:
      'A map keyed by a delimiter-separated pair represents the durable table. Look up before allocating a new ID. Expected work is O(n).',
    follow: 'Which unique constraint handles concurrent inserts?',
  },
  {
    id: '031',
    instructions:
      'Given notebooks [id,pageCount] and archive events [id,time], return {active,archived,pages}. Preserve input order, list active IDs, list archived [id,firstTime] and sum all pages. Ignore unknown IDs.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(books, events) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        'export default async function solve(books, events) {\n  let active = [],\n    archived = [],\n    pages = 0\n  const at = new Map()\n  for (const [id, t] of events) if (!at.has(id)) at.set(id, t)\n  for (const [id, n] of books) {\n    pages += n\n    if (at.has(id)) archived.push([id, at.get(id)])\n    else active.push(id)\n  }\n  return { active, archived, pages }\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [
          [
            [1, 0],
            [2, 3],
          ],
          [],
        ],
        { active: [1, 2], archived: [], pages: 3 },
      ],
      [
        [
          [
            [1, 1],
            [2, 3],
          ],
          [
            [1, 0],
            [1, 5],
          ],
        ],
        { active: [2], archived: [[1, 0]], pages: 4 },
      ],
      [
        [
          [
            [1, 2],
            [2, 3],
          ],
          [[3, 9]],
        ],
        { active: [1, 2], archived: [], pages: 5 },
      ],
      [
        [
          [
            [1, 3],
            [2, 3],
          ],
          [
            [2, 1],
            [1, 2],
          ],
        ],
        {
          active: [],
          archived: [
            [1, 2],
            [2, 1],
          ],
          pages: 6,
        },
      ],
      [
        [
          [
            [1, 4],
            [2, 3],
          ],
          [[1, 3]],
        ],
        { active: [2], archived: [[1, 3]], pages: 7 },
      ],
      [
        [
          [
            [1, 5],
            [2, 3],
          ],
          [[2, 0]],
        ],
        { active: [1], archived: [[2, 0]], pages: 8 },
      ],
      [
        [
          [
            [1, 6],
            [2, 3],
          ],
          [
            [2, 9],
            [2, 10],
          ],
        ],
        { active: [1], archived: [[2, 9]], pages: 9 },
      ],
      [[[], [[1, 1]]], { active: [], archived: [], pages: 0 }],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Treat zero as a valid archive time.',
    reason:
      'Index the first timestamp per ID, then partition notebooks in their original order. Page counts remain independent of archive state. Time is linear.',
    follow: 'How would you support restoration?',
  },
  {
    id: '033',
    instructions:
      'Given reader IDs and messages [reader,thread,unread], return distinct unread thread counts in reader order. Ignore unknown readers. Read each array element of messages at most once.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(readers, messages) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        'export default async function solve(readers, messages) {\n  const sets = new Map(readers.map((r) => [r, new Set()]))\n  for (const [r, t, u] of messages) if (u) sets.get(r)?.add(t)\n  return readers.map((r) => sets.get(r).size)\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  let seen = new Set()\n  args[1] = new Proxy(args[1], {\n    get(t, k) {\n      if (typeof k === 'string' && /^\\d+$/.test(k)) {\n        if (seen.has(k)) throw Error('Repeated read')\n        seen.add(k)\n      }\n      return t[k]\n    },\n  })\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [
          [2, 1],
          [
            [1, 2, true],
            [1, 2, true],
          ],
        ],
        [0, 1],
      ],
      [
        [[2, 1], []],
        [0, 0],
      ],
      [
        [[2, 1], [[2, 1, false]]],
        [0, 0],
      ],
      [
        [
          [2, 1],
          [
            [1, 2, true],
            [2, 2, true],
          ],
        ],
        [1, 1],
      ],
      [
        [[2, 1], [[3, 1, true]]],
        [0, 0],
      ],
      [
        [
          [2, 1],
          [
            [2, 1, true],
            [2, 2, true],
          ],
        ],
        [2, 0],
      ],
      [
        [
          [2, 1],
          [
            [1, 1, false],
            [1, 1, true],
          ],
        ],
        [0, 1],
      ],
      [[[], [[2, 2, true]]], []],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Give each reader an independent set.',
    reason:
      'Index sets by reader. Insert only unread thread IDs and project sizes in reader order. Expected time is linear in readers plus messages.',
    follow: 'What if the feed is paginated?',
  },
  {
    id: '036',
    instructions:
      'Given a viewer ID, requested ID and drafts [id,owner,text], return {status:200,body:text} for an owned draft or {status:404,body:null}. IDs are positive integers.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(viewer, id, drafts) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        'export default async function solve(viewer, id, drafts) {\n  const row = drafts.find(([key, owner]) => key === id && owner === viewer)\n  return row ? { status: 200, body: row[2] } : { status: 404, body: null }\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [
          1,
          2,
          [
            [2, 1, ''],
            [4, 2, 'memo'],
          ],
        ],
        { status: 200, body: '' },
      ],
      [
        [
          2,
          2,
          [
            [2, 1, ''],
            [4, 2, 'memo'],
          ],
        ],
        { status: 404, body: null },
      ],
      [
        [
          1,
          3,
          [
            [2, 1, ''],
            [4, 2, 'memo'],
          ],
        ],
        { status: 404, body: null },
      ],
      [
        [
          1,
          4,
          [
            [2, 1, ''],
            [4, 2, 'memo'],
          ],
        ],
        { status: 404, body: null },
      ],
      [
        [
          2,
          4,
          [
            [2, 1, ''],
            [4, 2, 'memo'],
          ],
        ],
        { status: 200, body: 'memo' },
      ],
      [
        [
          3,
          2,
          [
            [2, 1, ''],
            [4, 2, 'memo'],
          ],
        ],
        { status: 404, body: null },
      ],
      [
        [
          2,
          1,
          [
            [2, 1, ''],
            [4, 2, 'memo'],
          ],
        ],
        { status: 404, body: null },
      ],
      [[1, 2, []], { status: 404, body: null }],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Match the owner and ID together.',
    reason:
      'A single scoped lookup handles absence and denial identically. Check for the row itself so empty text remains valid. The scan is O(n).',
    follow: 'How could you enforce this scope in the repository?',
  },
  {
    id: '038',
    instructions:
      'Sessions are [token,user] pairs. Logout events contain exact tokens. Return remaining pairs in original order. Ignore unknown tokens.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(sessions, events) {\n  const users = sessions.filter(([t]) => helper(events, t)).map((row) => row[1])\n  return sessions.filter((row) => !users.includes(row[1]))\n}\n",
      'helpers.js': 'export function helper(events, token) {\n  return events.includes(token)\n}\n',
    },
    reference: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(sessions, events) {\n  return sessions.filter(([token]) => !helper(events, token))\n}\n",
      'helpers.js': 'export function helper(events, token) {\n  return events.includes(token)\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [
        [
          [
            ['a', 1],
            ['b', 1],
            ['c', 2],
          ],
          ['a', 'a'],
        ],
        [
          ['b', 1],
          ['c', 2],
        ],
      ],
      [
        [
          [
            ['a', 1],
            ['b', 1],
            ['c', 2],
          ],
          [],
        ],
        [
          ['a', 1],
          ['b', 1],
          ['c', 2],
        ],
      ],
      [
        [
          [
            ['a', 1],
            ['b', 1],
            ['c', 2],
          ],
          ['x'],
        ],
        [
          ['a', 1],
          ['b', 1],
          ['c', 2],
        ],
      ],
      [
        [
          [
            ['a', 1],
            ['b', 1],
            ['c', 2],
          ],
          ['b'],
        ],
        [
          ['a', 1],
          ['c', 2],
        ],
      ],
      [
        [
          [
            ['a', 1],
            ['b', 1],
            ['c', 2],
          ],
          ['c'],
        ],
        [
          ['a', 1],
          ['b', 1],
        ],
      ],
      [
        [
          [
            ['a', 1],
            ['b', 1],
            ['c', 2],
          ],
          ['a', 'b'],
        ],
        [['c', 2]],
      ],
      [
        [
          [
            ['a', 1],
            ['b', 1],
            ['c', 2],
          ],
          ['a', 'c'],
        ],
        [['b', 1]],
      ],
      [[[], ['x', 'a']], []],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'A user may own multiple tokens.',
    reason:
      'Remove a session by its own token rather than its owner. Filtering preserves order. A set reduces repeated lookups to expected linear work.',
    follow: 'When should every session be revoked?',
  },
  {
    id: '041',
    instructions:
      'Return {hit:true,value} for a live entry or {hit:false}. An entry is null or [value,expiresAt]. All times are integers.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(entry, now) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        'export default async function solve(entry, now) {\n  return entry && now < entry[1] ? { hit: true, value: entry[0] } : { hit: false }\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [[[false, 4], 3], { hit: true, value: false }],
      [[[0, 3], 3], { hit: false }],
      [[null, 0], { hit: false }],
      [[['', 2], 1], { hit: true, value: '' }],
      [[[null, 3], 0], { hit: true, value: null }],
      [[[5, 1], 2], { hit: false }],
      [[[true, 0], 0], { hit: false }],
      [[[1, 10], 9], { hit: true, value: 1 }],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Check presence separately from the value.',
    reason:
      'Expiration is an exclusive boundary. Comparing timestamps works even for falsy payloads and costs constant time.',
    follow: 'When would lazy cleanup waste too much memory?',
  },
  {
    id: '043',
    instructions:
      'Storage and metrics are "up", "down" or "timeout". Return {status,ready,degraded}. Use 200 only with healthy storage. degraded is true whenever either service is unhealthy.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        'export default async function solve(storage, metrics) {\n  // Complete this function.\n}\n',
    },
    reference: {
      'solution.js':
        "export default async function solve(storage, metrics) {\n  let ready = storage === 'up'\n  return { status: ready ? 200 : 503, ready, degraded: !ready || metrics !== 'up' }\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [['up', 'up'], { status: 200, ready: true, degraded: false }],
      [['up', 'down'], { status: 200, ready: true, degraded: true }],
      [['up', 'timeout'], { status: 200, ready: true, degraded: true }],
      [['down', 'up'], { status: 503, ready: false, degraded: true }],
      [['down', 'down'], { status: 503, ready: false, degraded: true }],
      [['down', 'timeout'], { status: 503, ready: false, degraded: true }],
      [['timeout', 'up'], { status: 503, ready: false, degraded: true }],
      [['timeout', 'down'], { status: 503, ready: false, degraded: true }],
      [['timeout', 'timeout'], { status: 503, ready: false, degraded: true }],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Separate traffic eligibility from the warning flag.',
    reason:
      'Readiness depends on storage alone. The diagnostic flag covers both dependencies. The decision is constant time.',
    follow: 'Should this probe also decide when to restart?',
  },
  {
    id: '046',
    instructions:
      'Given {kind,detail}, return [200,detail] for found, [404,"Missing"] for miss and [503,"Unavailable"] for all other kinds. Never expose private error detail.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        "export default async function solve(reply) {\n  return reply.kind === 'found' ? [200, reply.detail] : [404, reply.detail]\n}\n",
    },
    reference: {
      'solution.js':
        "export default async function solve(reply) {\n  if (reply.kind === 'found') return [200, reply.detail]\n  return reply.kind === 'miss' ? [404, 'Missing'] : [503, 'Unavailable']\n}\n",
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  return { status: 200, body: await solve(...args) }\n}\n",
    rows: [
      [[{ kind: 'found', detail: 'value0' }], [200, 'value0']],
      [[{ kind: 'miss', detail: 'value1' }], [404, 'Missing']],
      [[{ kind: 'timeout', detail: 'value2' }], [503, 'Unavailable']],
      [[{ kind: 'down', detail: 'value3' }], [503, 'Unavailable']],
      [[{ kind: 'other', detail: 'value4' }], [503, 'Unavailable']],
      [[{ kind: 'miss', detail: 'value5' }], [404, 'Missing']],
      [[{ kind: 'found', detail: '' }], [200, '']],
      [[{ kind: 'error', detail: 'value7' }], [503, 'Unavailable']],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Branch on the result kind, not the truthiness of detail.',
    reason:
      'Use a fixed response for every failure branch. This preserves the difference between absence and outage in constant time.',
    follow: 'Which responses should clients retry?',
  },
  {
    id: '048',
    instructions:
      'Return two independent deep copies of the supplied JSON profile as a two-element array. Mutating any nested object or array in one copy must leave the other copy and input untouched.',
    constraints: [
      'Use the argument order shown in the starter. Examples show the arguments as a JSON list.',
      'Return the indicated value. Use only the supplied data and standard JavaScript.',
    ],
    files: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(profile) {\n  // Complete this function.\n}\n",
      'helpers.js': 'export function helper(p) {\n  return JSON.parse(JSON.stringify(p))\n}\n',
    },
    reference: {
      'solution.js':
        "import { helper } from './helpers.js'\nexport default async function solve(profile) {\n  return [helper(profile), helper(profile)]\n}\n",
      'helpers.js': 'export function helper(p) {\n  return JSON.parse(JSON.stringify(p))\n}\n',
    },
    harness:
      "import solve from './solution.js'\nexport default async function ({ args }) {\n  const body = await solve(...args)\n  const seen = new Set()\n  function walk(v) {\n    if (v && typeof v === 'object') {\n      if (seen.has(v)) throw Error('Shared reference')\n      seen.add(v)\n      Object.values(v).forEach(walk)\n    }\n  }\n  walk(args[0])\n  walk(body)\n  return { status: 200, body }\n}\n",
    rows: [
      [[{ a: { n: 1 } }], [{ a: { n: 1 } }, { a: { n: 1 } }]],
      [[{}], [{}, {}]],
      [[{ items: [1, 2] }], [{ items: [1, 2] }, { items: [1, 2] }]],
      [[{ names: [{ a: 1 }] }], [{ names: [{ a: 1 }] }, { names: [{ a: 1 }] }]],
      [[{ a: null }], [{ a: null }, { a: null }]],
      [[{ x: false }], [{ x: false }, { x: false }]],
      [[{ a: { b: {} } }], [{ a: { b: {} } }, { a: { b: {} } }]],
      [[{ list: [] }], [{ list: [] }, { list: [] }]],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Check identity at every nested level.',
    reason:
      'Serialize and parse each JSON-only fixture independently. This is linear in encoded size and loses non-JSON types.',
    follow: 'How would Date or Map change the approach?',
  },
]
export const easy = content.map(define)
