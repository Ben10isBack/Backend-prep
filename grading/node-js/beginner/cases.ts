const fan = { id: 1, title: 'Fan', status: 'open' },
  lamp = { id: 2, title: 'Lamp', status: 'closed' },
  iron = { id: 3, title: 'Iron', status: 'open' }
const rows = [fan, lamp, iron]
export type Step = { url: string; method: string; body?: unknown; restart?: boolean; type?: string }
export type Scenario = { label: string; steps: Step[]; expected: unknown[]; option?: string }
const step = (
  url: string,
  method = 'GET',
  body?: unknown,
  restart = false,
  type?: string,
): Step => ({ url, method, body, restart, type })
const c = (label: string, steps: Step[], expected: unknown[], option?: string): Scenario => ({
  label,
  steps,
  expected,
  option,
})
const get = (url: string, status: number, body?: unknown, option?: string) =>
  c('GET ' + url, [step(url)], [body === undefined ? { status } : { status, body }], option)
const single = (label: string, expected: unknown, option?: string) =>
  c(label, [], [expected], option)
const t = '/tickets',
  one = t + '/1',
  miss = t + '/83',
  h = '/health'
const created = { id: 4, title: 'Drill', status: 'open' }
const post = step(t, 'POST', { title: 'Drill', id: 99 })
const badPatch = step(one, 'PATCH', { id: 3, title: 'Lost' })
const change = step(one, 'PATCH', { title: 'Fixed' })
const del = step(one, 'DELETE')
const badBody = (body: string, status: number, type = 'application/json') =>
  c(
    'POST /tickets · ' + status,
    [step(t, 'POST', body, false, type), step(t)],
    [{ status }, { body: rows }],
  )
const regression = [
  single('Healthy service', { passed: true }, 'good'),
  single('Faulty service', { passed: false, assertion: true }, 'bad'),
]
const close = (resolution: string, id = 1, restart = false) =>
  step(t + '/' + id + '/close', 'POST', { resolution }, restart)
const closed = { ...fan, status: 'closed', resolution: 'Belt' }
const logs = (id: string) =>
  c(
    'POST /tickets · ' + id,
    [post],
    [{ status: 500, body: { error: 'internal', requestId: id }, log: id + ' POST /tickets 500' }],
    id,
  )
export const archivedCases: Scenario[][] = [
  [
    c('GET /health', [step(h)], [{ status: 200, json: true, body: { state: 'ready' } }]),
    c(
      'GET /health · repeat',
      [step(h), step(h)],
      [{ status: 200 }, { status: 200, json: true, body: { state: 'ready' } }],
    ),
  ],
  [
    get('/missing', 404),
    c('POST /health', [step(h, 'POST')], [{ status: 405, allow: 'GET' }]),
    get(h, 200, 'ready'),
    get(h + '?check=1', 200, 'ready'),
  ],
  [
    get(t + '?item=Desk%20fan', 200, 'Desk fan'),
    get(t, 200, 'all'),
    get(t + '?item=', 200, ''),
    get(t + '?item=A%2BB', 200, 'A+B'),
  ],
  [get(one, 200, 'Fan'), get(miss, 200, 'missing'), get(t + '/2', 200, 'Lamp')],
  ['Fan', 'Lamp'].map((title) =>
    c('GET /file · ' + title, [step('/file')], [{ body: title, asyncRead: true }], title),
  ),
  [
    c(
      'Outage → retry',
      [step('/offline'), step(one)],
      [
        { status: 503, body: '' },
        { status: 200, body: 'Fan' },
      ],
    ),
    get(miss, 404, ''),
    get(t + '/2', 200, 'Lamp'),
  ],
  [
    get(t, 200, rows),
    get(t + '?empty', 200, [], 'empty'),
    c('POST /tickets', [post], [{ status: 404 }]),
  ],
  [
    get(miss, 404),
    get(one, 200, fan),
    get(t + '/abc', 400),
    get(t + '/0', 400),
    get(t + '/1.5', 400),
    get(t + '/-1', 400),
  ],
  [
    get(t + '?status=closed&limit=1', 200, [lamp]),
    get(t + '?status=lost', 400),
    get(t + '?limit=2', 200, [fan, lamp]),
    get(t + '?limit=11', 400),
    get(t + '?status=open', 200, [fan, iron]),
    get(t + '?limit=0', 400),
    get(t + '?limit=1.2', 400),
    get(t, 200, rows),
  ],
  [
    c(
      'POST → GET',
      [post, step(t + '/4')],
      [{ status: 201, location: '/tickets/4', body: created }, { body: created }],
    ),
    badBody('x'.repeat(1100), 413),
    c('Two new tickets', [post, post], [{ status: 201 }, { body: { ...created, id: 5 } }]),
  ],
  [
    c(
      'PATCH · title',
      [change, step(one)],
      [{ status: 200, body: { ...fan, title: 'Fixed' } }, { body: { ...fan, title: 'Fixed' } }],
    ),
    c('PATCH · protected ID', [badPatch, step(one)], [{ status: 400 }, { body: fan }]),
    c('Missing record', [step(miss, 'PATCH', { title: 'OK' })], [{ status: 404 }]),
    c(
      'Non-text title',
      [step(one, 'PATCH', { title: 8 }), step(one)],
      [{ status: 400 }, { status: 200, body: fan }],
    ),
    c('PATCH · blank', [step(one, 'PATCH', { title: ' ' })], [{ status: 400 }]),
  ],
  [
    c(
      'DELETE → retry',
      [del, del, step(t)],
      [{ status: 204, body: '' }, { status: 404 }, { body: [lamp, iron] }],
    ),
    c('Missing ID', [step(miss, 'DELETE'), step(t)], [{ status: 404 }, { body: rows }]),
    c(
      'Remove the middle ticket',
      [step(t + '/2', 'DELETE'), step(t)],
      [
        { status: 204, body: '' },
        { status: 200, body: [fan, iron] },
      ],
    ),
  ],
  [
    badBody('plain', 415, 'text/plain'),
    badBody('{', 400),
    badBody('x'.repeat(1100), 413),
    c('POST · valid JSON', [post], [{ status: 201 }]),
  ],
  [logs('r-101'), logs('r-293')],
  regression,
  [
    single('Find Fan', [fan, { ...fan, id: 5 }], 'Fan'),
    single("Find Sam's fan", [{ id: 4, title: "Sam's fan", status: 'open' }], "Sam's fan"),
    single('Missing title', [], 'Lamp shade'),
    single('Another matching title', [lamp], 'Lamp'),
  ],
  [
    single('Equipment lookup', [{ id: 1, name: 'Lathe' }], 'join'),
    single('Reject missing reference', true, 'key'),
    single('Reject invalid status', true, 'state'),
  ],
  [
    c(
      'Create → reopen',
      [post, step(t + '/4', 'GET', undefined, true)],
      [{ status: 201 }, { body: created }],
    ),
    c(
      'Update → reopen',
      [change, step(one, 'GET', undefined, true)],
      [{ status: 200 }, { body: { ...fan, title: 'Fixed' } }],
    ),
    c(
      'Delete → reopen',
      [del, step(t, 'GET', undefined, true)],
      [{ status: 204 }, { body: [lamp, iron] }],
    ),
  ],
  ['25', '', '0', '101', '3.5', 'apple', '1', '100'].map((v, i) =>
    single(
      'PAGE_LIMIT ' + (v || 'unset'),
      i < 2 || i > 5 ? Number(v || 10) : { throws: 'Invalid PAGE_LIMIT' },
      v,
    ),
  ),
  [
    c('Storage offline', [step(h), step('/ready')], [{ status: 200 }, { status: 503 }], 'offline'),
    get('/ready', 200),
    get(h, 200),
  ],
  [
    c(
      'Restart → smoke test',
      [step(h), step(one, 'GET', undefined, true)],
      [{ status: 200 }, { status: 200, body: fan }],
    ),
    get(t + '/2', 200, lamp),
    get(miss, 404),
  ],
  [
    c(
      'Close → retry',
      [close(' Belt '), close('Wire'), step(one)],
      [{ status: 200, body: closed }, { status: 409 }, { body: closed }],
    ),
    c('Non-text resolution', [step(one + '/close', 'POST', { resolution: 1 })], [{ status: 400 }]),
    c('Blank resolution', [close(' ')], [{ status: 400 }]),
    c('Missing ticket', [close('Fix', 83)], [{ status: 404 }]),
    c('Already closed', [close('Fix', 2)], [{ status: 409 }]),
  ],
  [
    c(
      'Close → restart → retry',
      [close('Belt'), close('Wire', 1, true), step(one)],
      [{ status: 200, body: closed }, { status: 409 }, { body: closed }],
    ),
    c('Missing ticket', [close('Wire', 83)], [{ status: 404 }]),
    c('Closed ticket', [close('Wire', 2)], [{ status: 409 }]),
  ],
  regression,
  [
    c(
      'POST /deliveries',
      [step('/deliveries', 'POST', { name: '  Ada  ', boxes: 2 })],
      [{ status: 200, json: true, body: { recipient: 'Ada', boxes: 2 } }],
    ),
    c('Blank name', [step('/deliveries', 'POST', { name: ' ', boxes: 2 })], [{ status: 400 }]),
    c(
      'Fractional count',
      [step('/deliveries', 'POST', { name: 'Kai', boxes: 1.5 })],
      [{ status: 400 }],
    ),
    c('Missing field', [step('/deliveries', 'POST', { boxes: 3 })], [{ status: 400 }]),
    c('Zero boxes', [step('/deliveries', 'POST', { name: 'Sam', boxes: 0 })], [{ status: 400 }]),
    c(
      'String count',
      [step('/deliveries', 'POST', { name: 'Rin', boxes: '2' })],
      [{ status: 400 }],
    ),
    c(
      'Another recipient',
      [step('/deliveries', 'POST', { name: 'Lee', boxes: 4 })],
      [{ status: 200, json: true, body: { recipient: 'Lee', boxes: 4 } }],
    ),
  ],
]
