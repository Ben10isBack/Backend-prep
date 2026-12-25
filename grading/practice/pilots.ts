import { define, type Definition } from './define.ts'
const content: Definition[] = [
  {
    id: '007',
    instructions:
      'Implement a pool for an array of asynchronous functions. Return a promise for one result per input, using {value} on success and {error} with the message on failure. Fixture arguments are [k, tasks]. Each task is [delay in microtasks, value, optional failure type]. A failure rejects or throws with the given message.',
    constraints: [
      'k is an integer from 1 to 32. Start tasks in input order and call each once.',
      'A rejection or synchronous throw frees a slot. A slow task must not block other free slots.',
      'Examples show the fixture arguments as a JSON list.',
    ],
    files: {
      'pool.js':
        'export async function pool(tasks, k) {\n  // This version starts every task at once.\n  return Promise.all(tasks.map((task) => task()))\n}\n',
    },
    reference: {
      'pool.js':
        'export async function pool(tasks, k) {\n  let cursor = 0\n  const out = []\n  async function worker() {\n    while (cursor < tasks.length) {\n      const i = cursor++\n      try {\n        out[i] = { value: await tasks[i]() }\n      } catch (e) {\n        out[i] = { error: e.message }\n      }\n    }\n  }\n  await Promise.all(Array.from({ length: Math.min(k, tasks.length) }, worker))\n  return out\n}\n',
    },
    harness:
      "import { pool } from './pool.js'\nexport default async function ({ args: [k, rows] }) {\n  let active = 0,\n    cursor = 0,\n    bad = false,\n    done = false\n  const tasks = rows.map(([delay, v, kind], i) => () => {\n    if (cursor++ !== i) bad = true\n    if (kind === 'throw') throw Error(v)\n    if (++active > k) bad = true\n    return (async () => {\n      for (let j = 0; j < delay; j++) await Promise.resolve()\n      if (delay >= 18 && k > 1 && cursor < rows.length) bad = true\n      active--\n      if (kind) throw Error(v)\n      return v\n    })()\n  })\n  const result = await pool(tasks, k)\n  if (bad || active || cursor !== rows.length)\n    throw Error('Check task order, slot usage and refilling.')\n  return { status: 200, body: result }\n}\n",
    rows: [
      [
        [
          2,
          [
            [18, 4],
            [1, 'busy', 'reject'],
            [2, 7],
          ],
        ],
        [{ value: 4 }, { error: 'busy' }, { value: 7 }],
      ],
      [[3, []], []],
      [
        [
          1,
          [
            [0, 'oops', 'throw'],
            [1, 0],
          ],
        ],
        [{ error: 'oops' }, { value: 0 }],
      ],
      [
        [
          2,
          [
            [2, 1],
            [0, 2],
            [3, 3],
            [1, 4],
          ],
        ],
        [{ value: 1 }, { value: 2 }, { value: 3 }, { value: 4 }],
      ],
      [[32, [[0, false]]], [{ value: false }]],
      [
        [
          1,
          [
            [1, null],
            [1, null],
          ],
        ],
        [{ value: null }, { value: null }],
      ],
      [
        [
          3,
          [
            [3, 'x', 'reject'],
            [1, 3],
            [5, 1],
            [0, 0],
          ],
        ],
        [{ error: 'x' }, { value: 3 }, { value: 1 }, { value: 0 }],
      ],
      [
        [
          2,
          [
            [0, 'bad', 'throw'],
            [0, 'err', 'reject'],
            [1, 2],
          ],
        ],
        [{ error: 'bad' }, { error: 'err' }, { value: 2 }],
      ],
      [
        [
          1,
          [
            [0, 1],
            [3, 2],
            [1, 3],
          ],
        ],
        [{ value: 1 }, { value: 2 }, { value: 3 }],
      ],
      [
        [
          2,
          [
            [20, 2],
            [1, 4],
            [0, 3],
            [0, 6],
          ],
        ],
        [{ value: 2 }, { value: 4 }, { value: 3 }, { value: 6 }],
      ],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Let each worker claim the next index after its current promise settles.',
    reason:
      'Use a shared cursor and k worker loops. Write each outcome at the index claimed before awaiting. This needs O(n) output and O(k) active workers.',
    follow: 'How would cancellation affect queued tasks?',
  },
  {
    id: '008',
    instructions:
      'The supplied Express router has a routing bug. GET /featured must return the highlighted article. GET /:slug looks up a single article. Both handlers should return JSON. The runner simulates Express GET routes in registration order. Each input is a list of paths. Return status and body through res.status and res.json.',
    constraints: [
      'Keep both routes and the existing article IDs.',
      'Use 404 with {"error":"Not found"} for an unknown slug.',
      'Examples show the fixture arguments as a JSON list.',
    ],
    files: {
      'router.js':
        "import { articles } from './articles.js'\n\nexport function register(router) {\n  router.get('/:slug', (req, res) => {\n    const item = articles.find((a) => a.slug === req.params.slug)\n    if (!item) {\n      return res.status(404).json({\n        error: 'Not found',\n      })\n    }\n    res.json(item)\n  })\n\n  router.get('/featured', (req, res) => {\n    res.json(articles.find((a) => a.featured))\n  })\n}\n",
      'articles.js':
        "export const articles = [\n  { id: 1, slug: 'http', featured: false },\n  { id: 2, slug: 'node', featured: true },\n]\n",
    },
    reference: {
      'router.js':
        "import { articles } from './articles.js'\n\nexport function register(router) {\n  router.get('/featured', (req, res) => {\n    res.json(articles.find((a) => a.featured))\n  })\n  router.get('/:slug', (req, res) => {\n    const item = articles.find((a) => a.slug === req.params.slug)\n    if (!item) {\n      return res.status(404).json({\n        error: 'Not found',\n      })\n    }\n    res.json(item)\n  })\n}\n",
      'articles.js':
        "export const articles = [\n  { id: 1, slug: 'http', featured: false },\n  { id: 2, slug: 'node', featured: true },\n]\n",
    },
    harness:
      "import { register } from './router.js'\nexport default async function ({ args: [paths] }) {\n  const routes = []\n  register({ get: (path, fn) => routes.push([path, fn]) })\n  return {\n    status: 200,\n    body: await Promise.all(\n      paths.map(async (path) => {\n        let status = 200,\n          body\n        let [, fn] = routes.find(([r]) => r === path || r === '/:slug')\n        await fn(\n          { params: { slug: path.slice(1) } },\n          {\n            status(n) {\n              status = n\n              return this\n            },\n            json(data) {\n              body = data\n            },\n          },\n        )\n        return [status, body]\n      }),\n    ),\n  }\n}\n",
    rows: [
      [[['/featured']], [[200, { id: 2, slug: 'node', featured: true }]]],
      [[['/other']], [[404, { error: 'Not found' }]]],
      [[['/http']], [[200, { id: 1, slug: 'http', featured: false }]]],
      [[['/node']], [[200, { id: 2, slug: 'node', featured: true }]]],
      [
        [['/node', '/featured']],
        [
          [200, { id: 2, slug: 'node', featured: true }],
          [200, { id: 2, slug: 'node', featured: true }],
        ],
      ],
      [
        [['/featured', '/other']],
        [
          [200, { id: 2, slug: 'node', featured: true }],
          [404, { error: 'Not found' }],
        ],
      ],
      [
        [['/featured', '/featured', '/http']],
        [
          [200, { id: 2, slug: 'node', featured: true }],
          [200, { id: 2, slug: 'node', featured: true }],
          [200, { id: 1, slug: 'http', featured: false }],
        ],
      ],
      [
        [['/missing', '/node', '/other']],
        [
          [404, { error: 'Not found' }],
          [200, { id: 2, slug: 'node', featured: true }],
          [404, { error: 'Not found' }],
        ],
      ],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Which registered route matches a literal word first?',
    reason:
      'A parameter matches every one-segment path. Register the literal first so routing stops before the general matcher. Lookup is linear in the article count.',
    follow: 'How would you reserve several literal slugs?',
  },
  {
    id: '025',
    instructions:
      'Write tests for an atomic roster import. makeRoster(seed) creates a fresh roster. Its synchronous addMany(ids) returns true on success or false on conflict. list() returns IDs in insertion order. Run the exported test function against the supplied service. The fixture names a service variant. Your tests must finish on correct implementations and throw on faulty ones.',
    constraints: [
      'IDs are positive integers. Each ID may appear only once.',
      'Throw on any unexpected result. Test both successful and rejected imports.',
    ],
    files: {
      'tests.js':
        "import { check } from './check.js'\n\nexport function testRoster(makeRoster) {\n  const roster = makeRoster([1])\n  // Add independent tests here.\n}\n",
      'check.js':
        "export function check(condition) {\n  if (!condition) throw Error('Check failed')\n}\n",
    },
    reference: {
      'tests.js':
        "import { check } from './check.js'\nexport function testRoster(makeRoster) {\n  for (const [ids, ok] of [\n    [[2, 2], false],\n    [[2, 1], false],\n    [[1], false],\n    [[3, 2], true],\n  ]) {\n    const r = makeRoster([1])\n    check(r.addMany(ids) === ok)\n    check(JSON.stringify(r.list()) === JSON.stringify(ok ? [1, ...ids] : [1]))\n  }\n}\n",
      'check.js':
        "export function check(condition) {\n  if (!condition) throw Error('Check failed')\n}\n",
    },
    harness:
      "import { testRoster } from './tests.js'\nexport default async function ({ args: [fault] }) {\n  function service(seed) {\n    let data = [...seed]\n    return {\n      list: () => [...data],\n      addMany(ids) {\n        const clash = ids.some((i) => data.includes(i)),\n          dup = new Set(ids).size !== ids.length\n        if (clash || dup) {\n          if (fault === 'partial' && ids.length > 1) data.push(ids[0])\n          if (fault === 'erase') data = []\n          return (fault === 'duplicates' && dup) || (fault === 'existing' && clash)\n        }\n        if (fault === 'reject') return false\n        if (fault !== 'skip') data.push(...ids)\n        if (fault === 'sort') data.sort()\n        return true\n      },\n    }\n  }\n  let body = 'passed'\n  try {\n    await testRoster(service)\n  } catch {\n    body = 'caught'\n  }\n  return { status: 200, body }\n}\n",
    rows: [
      [['correct'], 'passed'],
      [['partial'], 'caught'],
      [['duplicates'], 'caught'],
      [['existing'], 'caught'],
      [['erase'], 'caught'],
      [['reject'], 'caught'],
      [['skip'], 'caught'],
      [['sort'], 'caught'],
      [['correct clone'], 'passed'],
      [['correct snapshot'], 'passed'],
    ],
    labels: ['Correct service', 'Faulty service', 'Regression'],
    hint: 'Inspect the list after a rejected batch.',
    reason:
      'Use a fresh roster for each scenario. Check both the return value and the entire final sequence, including the preexisting member. A full comparison costs O(n).',
    follow: 'How would you detect a write that is later compensated?',
  },
  {
    id: '034',
    instructions:
      'Implement POST /orders for a single product. db.transaction(fn) runs the callback with exclusive access to persistent state and rolls back on throw. State contains stock and an orders array. Return the original order ID on replay. Fixtures are [initial stock, simultaneous requests as [buyer,key,quantity], optional index to reload state before]. Use one synchronous transaction callback per request. Store {buyer,key,quantity,id} in creation order. Conflicts return {error:"Conflict"}. The grader also checks final stock and orders.',
    constraints: [
      'Requests include buyer, key and a positive integer quantity. Use the next 1-based order number as the ID.',
      'Return 201 on creation, 200 on replay and 409 for a changed quantity or insufficient stock. Failed requests must not reserve keys.',
    ],
    files: {
      'orders.js':
        "import { lookup } from './lookup.js'\n\nexport async function createOrder(db, request) {\n  return db.transaction((state) => {\n    // Return { status, body }.\n  })\n}\n",
      'lookup.js':
        'export function lookup(orders, buyer, key) {\n  // Find an existing order for this buyer.\n}\n',
    },
    reference: {
      'orders.js':
        "import { lookup } from './lookup.js'\nexport async function createOrder(db, request) {\n  return db.transaction((s) => {\n    const { buyer, key, quantity } = request,\n      old = lookup(s.orders, buyer, key)\n    if (old?.quantity === quantity) return { status: 200, body: { id: old.id } }\n    if (old || quantity > s.stock)\n      return { status: 409, body: { error: 'Conflict' } }\n    const id = s.orders.length + 1\n    s.orders.push({ ...request, id })\n    s.stock -= quantity\n    return { status: 201, body: { id } }\n  })\n}\n",
      'lookup.js':
        'export function lookup(orders, buyer, key) {\n  return orders.find((o) => o.buyer === buyer && o.key === key)\n}\n',
    },
    harness:
      "import { createOrder } from './orders.js'\nexport default async function ({ args: [stock, requests, restart] }) {\n  let stored = JSON.stringify({ stock, orders: [] }),\n    queue = Promise.resolve(),\n    writes = 0\n  const db = {\n    transaction(fn) {\n      const run = queue.then(() => {\n        let state = JSON.parse(stored)\n        let response = fn(state)\n        if (response?.then) throw Error('Use a synchronous callback')\n        stored = JSON.stringify(state)\n        writes++\n        return response\n      })\n      queue = run.catch(() => {})\n      return run\n    },\n  }\n  const send = ([buyer, key, quantity]) => createOrder(db, { buyer, key, quantity })\n  const index = restart ?? 0\n  const results = await Promise.all(requests.slice(0, index).map(send))\n  results.push(...(await Promise.all(requests.slice(index).map(send))))\n  if (writes !== requests.length) throw Error('Use one transaction per request.')\n  return { status: 200, body: { results, ...JSON.parse(stored) } }\n}\n",
    rows: [
      [
        [
          3,
          [
            [7, 'K', 2],
            [7, 'K', 2],
          ],
          1,
        ],
        {
          results: [
            { status: 201, body: { id: 1 } },
            { status: 200, body: { id: 1 } },
          ],
          stock: 1,
          orders: [{ id: 1, buyer: 7, key: 'K', quantity: 2 }],
        },
      ],
      [
        [
          3,
          [
            [7, 'K', 2],
            [7, 'K', 1],
          ],
        ],
        {
          results: [
            { status: 201, body: { id: 1 } },
            { status: 409, body: { error: 'Conflict' } },
          ],
          stock: 1,
          orders: [{ id: 1, buyer: 7, key: 'K', quantity: 2 }],
        },
      ],
      [
        [
          1,
          [
            [1, 'a', 1],
            [2, 'a', 1],
          ],
        ],
        {
          results: [
            { status: 201, body: { id: 1 } },
            { status: 409, body: { error: 'Conflict' } },
          ],
          stock: 0,
          orders: [{ id: 1, buyer: 1, key: 'a', quantity: 1 }],
        },
      ],
      [
        [
          1,
          [
            [1, 'a', 2],
            [1, 'a', 2],
            [2, 'a', 1],
            [1, 'b', 1],
            [1, 'b', 1],
            [1, 'a', 3],
            [2, 'a', 1],
          ],
          1,
        ],
        {
          results: [
            { status: 409, body: { error: 'Conflict' } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 201, body: { id: 1 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 200, body: { id: 1 } },
          ],
          stock: 0,
          orders: [{ id: 1, buyer: 2, key: 'a', quantity: 1 }],
        },
      ],
      [
        [
          2,
          [
            [1, 'a', 2],
            [1, 'a', 2],
            [2, 'a', 1],
            [1, 'b', 2],
            [1, 'b', 1],
            [1, 'a', 3],
            [2, 'a', 1],
          ],
          2,
        ],
        {
          results: [
            { status: 201, body: { id: 1 } },
            { status: 200, body: { id: 1 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 409, body: { error: 'Conflict' } },
          ],
          stock: 0,
          orders: [{ id: 1, buyer: 1, key: 'a', quantity: 2 }],
        },
      ],
      [
        [
          3,
          [
            [1, 'a', 2],
            [1, 'a', 2],
            [2, 'a', 1],
            [1, 'b', 3],
            [1, 'b', 1],
            [1, 'a', 3],
            [2, 'a', 1],
          ],
          3,
        ],
        {
          results: [
            { status: 201, body: { id: 1 } },
            { status: 200, body: { id: 1 } },
            { status: 201, body: { id: 2 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 200, body: { id: 2 } },
          ],
          stock: 0,
          orders: [
            { id: 1, buyer: 1, key: 'a', quantity: 2 },
            { id: 2, buyer: 2, key: 'a', quantity: 1 },
          ],
        },
      ],
      [
        [
          4,
          [
            [1, 'a', 2],
            [1, 'a', 2],
            [2, 'a', 1],
            [1, 'b', 4],
            [1, 'b', 1],
            [1, 'a', 3],
            [2, 'a', 1],
          ],
          4,
        ],
        {
          results: [
            { status: 201, body: { id: 1 } },
            { status: 200, body: { id: 1 } },
            { status: 201, body: { id: 2 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 201, body: { id: 3 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 200, body: { id: 2 } },
          ],
          stock: 0,
          orders: [
            { id: 1, buyer: 1, key: 'a', quantity: 2 },
            { id: 2, buyer: 2, key: 'a', quantity: 1 },
            { id: 3, buyer: 1, key: 'b', quantity: 1 },
          ],
        },
      ],
      [
        [
          5,
          [
            [1, 'a', 2],
            [1, 'a', 2],
            [2, 'a', 1],
            [1, 'b', 5],
            [1, 'b', 1],
            [1, 'a', 3],
            [2, 'a', 1],
          ],
          5,
        ],
        {
          results: [
            { status: 201, body: { id: 1 } },
            { status: 200, body: { id: 1 } },
            { status: 201, body: { id: 2 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 201, body: { id: 3 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 200, body: { id: 2 } },
          ],
          stock: 1,
          orders: [
            { id: 1, buyer: 1, key: 'a', quantity: 2 },
            { id: 2, buyer: 2, key: 'a', quantity: 1 },
            { id: 3, buyer: 1, key: 'b', quantity: 1 },
          ],
        },
      ],
      [
        [
          6,
          [
            [1, 'a', 2],
            [1, 'a', 2],
            [2, 'a', 1],
            [1, 'b', 6],
            [1, 'b', 1],
            [1, 'a', 3],
            [2, 'a', 1],
          ],
          0,
        ],
        {
          results: [
            { status: 201, body: { id: 1 } },
            { status: 200, body: { id: 1 } },
            { status: 201, body: { id: 2 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 201, body: { id: 3 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 200, body: { id: 2 } },
          ],
          stock: 2,
          orders: [
            { id: 1, buyer: 1, key: 'a', quantity: 2 },
            { id: 2, buyer: 2, key: 'a', quantity: 1 },
            { id: 3, buyer: 1, key: 'b', quantity: 1 },
          ],
        },
      ],
      [
        [
          7,
          [
            [1, 'a', 2],
            [1, 'a', 2],
            [2, 'a', 1],
            [1, 'b', 7],
            [1, 'b', 1],
            [1, 'a', 3],
            [2, 'a', 1],
          ],
          1,
        ],
        {
          results: [
            { status: 201, body: { id: 1 } },
            { status: 200, body: { id: 1 } },
            { status: 201, body: { id: 2 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 201, body: { id: 3 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 200, body: { id: 2 } },
          ],
          stock: 3,
          orders: [
            { id: 1, buyer: 1, key: 'a', quantity: 2 },
            { id: 2, buyer: 2, key: 'a', quantity: 1 },
            { id: 3, buyer: 1, key: 'b', quantity: 1 },
          ],
        },
      ],
      [
        [
          8,
          [
            [1, 'a', 2],
            [1, 'a', 2],
            [2, 'a', 1],
            [1, 'b', 8],
            [1, 'b', 1],
            [1, 'a', 3],
            [2, 'a', 1],
          ],
          2,
        ],
        {
          results: [
            { status: 201, body: { id: 1 } },
            { status: 200, body: { id: 1 } },
            { status: 201, body: { id: 2 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 201, body: { id: 3 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 200, body: { id: 2 } },
          ],
          stock: 4,
          orders: [
            { id: 1, buyer: 1, key: 'a', quantity: 2 },
            { id: 2, buyer: 2, key: 'a', quantity: 1 },
            { id: 3, buyer: 1, key: 'b', quantity: 1 },
          ],
        },
      ],
      [
        [
          9,
          [
            [1, 'a', 2],
            [1, 'a', 2],
            [2, 'a', 1],
            [1, 'b', 9],
            [1, 'b', 1],
            [1, 'a', 3],
            [2, 'a', 1],
          ],
          3,
        ],
        {
          results: [
            { status: 201, body: { id: 1 } },
            { status: 200, body: { id: 1 } },
            { status: 201, body: { id: 2 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 201, body: { id: 3 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 200, body: { id: 2 } },
          ],
          stock: 5,
          orders: [
            { id: 1, buyer: 1, key: 'a', quantity: 2 },
            { id: 2, buyer: 2, key: 'a', quantity: 1 },
            { id: 3, buyer: 1, key: 'b', quantity: 1 },
          ],
        },
      ],
      [
        [
          10,
          [
            [1, 'a', 2],
            [1, 'a', 2],
            [2, 'a', 1],
            [1, 'b', 10],
            [1, 'b', 1],
            [1, 'a', 3],
            [2, 'a', 1],
          ],
          4,
        ],
        {
          results: [
            { status: 201, body: { id: 1 } },
            { status: 200, body: { id: 1 } },
            { status: 201, body: { id: 2 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 201, body: { id: 3 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 200, body: { id: 2 } },
          ],
          stock: 6,
          orders: [
            { id: 1, buyer: 1, key: 'a', quantity: 2 },
            { id: 2, buyer: 2, key: 'a', quantity: 1 },
            { id: 3, buyer: 1, key: 'b', quantity: 1 },
          ],
        },
      ],
      [
        [
          11,
          [
            [1, 'a', 2],
            [1, 'a', 2],
            [2, 'a', 1],
            [1, 'b', 11],
            [1, 'b', 1],
            [1, 'a', 3],
            [2, 'a', 1],
          ],
          5,
        ],
        {
          results: [
            { status: 201, body: { id: 1 } },
            { status: 200, body: { id: 1 } },
            { status: 201, body: { id: 2 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 201, body: { id: 3 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 200, body: { id: 2 } },
          ],
          stock: 7,
          orders: [
            { id: 1, buyer: 1, key: 'a', quantity: 2 },
            { id: 2, buyer: 2, key: 'a', quantity: 1 },
            { id: 3, buyer: 1, key: 'b', quantity: 1 },
          ],
        },
      ],
      [
        [
          12,
          [
            [1, 'a', 2],
            [1, 'a', 2],
            [2, 'a', 1],
            [1, 'b', 12],
            [1, 'b', 1],
            [1, 'a', 3],
            [2, 'a', 1],
          ],
          0,
        ],
        {
          results: [
            { status: 201, body: { id: 1 } },
            { status: 200, body: { id: 1 } },
            { status: 201, body: { id: 2 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 201, body: { id: 3 } },
            { status: 409, body: { error: 'Conflict' } },
            { status: 200, body: { id: 2 } },
          ],
          stock: 8,
          orders: [
            { id: 1, buyer: 1, key: 'a', quantity: 2 },
            { id: 2, buyer: 2, key: 'a', quantity: 1 },
            { id: 3, buyer: 1, key: 'b', quantity: 1 },
          ],
        },
      ],
    ],
    labels: ['Typical input', 'Boundary case', 'Another example'],
    hint: 'Check for a prior order before checking remaining stock.',
    reason:
      'Keep lookup, quantity comparison, stock decrement and insertion in one exclusive transaction. A replay may arrive after the last item sold. Linear lookup can be replaced by a unique buyer/key index.',
    follow: 'What happens when a client times out just after commit?',
  },
]
export const pilots = content.map(define)
