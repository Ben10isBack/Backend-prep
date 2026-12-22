export type Frame = {
  ms: number
  stack: string
  io: string
  ready: string
  micro: string
  sent: string
  why: string
}
export function loopFrames(blocking: boolean, delay: number): Frame[] {
  const frames: Frame[] = []
  const frame = (
    ms: number,
    stack: string,
    io: string,
    ready: string,
    micro: string,
    sent: string,
    why: string,
  ) => frames.push({ ms, stack, io, ready, micro, sent, why })
  frame(0, 'Handler A', '', '', '', '', 'A requests a file. A second client will arrive at 5 ms.')
  if (blocking) {
    frame(
      0,
      'A → readFileSync',
      '',
      '',
      '',
      '',
      'The synchronous call occupies the JavaScript thread.',
    )
    frame(
      5,
      'A → readFileSync',
      '',
      'B waiting',
      '',
      '',
      'Client B is ready, but its handler cannot start.',
    )
    frame(
      delay,
      'Handler A',
      '',
      'B waiting',
      '',
      '',
      'The read returns. A can now send its response.',
    )
    frame(delay, '', '', 'B waiting', '', 'A', 'A returns control to the event loop.')
    frame(
      delay,
      'Handler B',
      '',
      '',
      '',
      'A',
      'B finally gets a turn. It waited ' + (delay - 5) + ' ms.',
    )
    frame(delay, '', '', '', '', 'A → B', 'A blocked unrelated work until its file arrived.')
  } else {
    frame(
      0,
      '',
      'File A',
      '',
      '',
      '',
      'A awaits the file promise and yields the JavaScript thread.',
    )
    frame(5, 'Handler B', 'File A', '', '', '', 'The event loop can run B while A waits for I/O.')
    frame(5, '', 'File A', '', '', 'B', 'B responds before the file is ready.')
    frame(
      delay,
      'I/O completion',
      '',
      '',
      'Resume A',
      'B',
      'Resolving the promise queues the continuation of A as a microtask.',
    )
    frame(
      delay,
      'Resume A',
      '',
      '',
      '',
      'B',
      'After the completion callback returns, A continues after await.',
    )
    frame(
      delay,
      '',
      '',
      '',
      '',
      'B → A',
      'Both requests finished. The file took just as long, but B avoided the wait.',
    )
  }
  return frames
}
export const requests = {
  'Valid JSON': { type: 'application/json', body: '{"title":"Pump"}' },
  'Wrong type': { type: 'text/plain', body: 'Pump' },
  'Broken JSON': { type: 'application/json', body: '{"title":' },
  'Too large': { type: 'application/json', body: JSON.stringify({ title: 'x'.repeat(1100) }) },
}
export type RequestName = keyof typeof requests
export function pipeline(name: RequestName, limit: number, stalled: boolean) {
  const req = requests[name]
  const bytes = new TextEncoder().encode(req.body).length
  const stages = ['Media type', 'JSON parser', 'Create ticket', 'Error handler']
  const path: { index: number; action: string; explain: string }[] = []
  const push = (index: number, action: string, explain: string) =>
    path.push({ index, action, explain })
  if (req.type !== 'application/json')
    push(0, 'HTTP 415', 'The type guard ends the request before parsing.')
  else if (stalled)
    push(
      0,
      'Waiting',
      'The guard returned without sending a response or calling next(). The request is still open.',
    )
  else {
    push(0, 'next()', 'The request declares JSON. Pass control to the parser.')
    let error = 0
    if (bytes > limit) error = 413
    else
      try {
        JSON.parse(req.body)
      } catch {
        error = 400
      }
    if (error) {
      push(
        1,
        'next(error)',
        error === 413
          ? 'The body exceeds the byte limit. Skip the route.'
          : 'The parser cannot decode this JSON. Skip the route.',
      )
      push(3, 'HTTP ' + error, 'The error handler sends the parser status. No ticket was stored.')
    } else {
      push(1, 'next()', 'The parser attached the object to req.body.')
      push(2, 'HTTP 201', 'The route stores one ticket and completes the response.')
    }
  }
  return { stages, path, bytes }
}
export const machines = ['Pump', 'Lathe', 'Drill']
export type Join = 'Inner join' | 'Left join' | 'ON 1=1'
export function joinRows(keys: number[], mode: Join) {
  return machines.flatMap((name, i) => {
    const tickets = keys.flatMap((key, j) => (key === i + 1 || mode === 'ON 1=1' ? [j + 1] : []))
    return (tickets.length || mode !== 'Left join' ? tickets : [null]).map((ticket) => ({
      machine: i + 1,
      name,
      ticket,
    }))
  })
}
export const products = ['Belt', 'Bolt'] as const
export type Product = (typeof products)[number]
export type Entry = { value: number; until: number }
export type Cache = {
  now: number
  stock: Record<Product, number>
  entries: Partial<Record<Product, Entry>>
  reads: number
  hits: number
  log: string[]
}
export const initialCache: Cache = {
  now: 0,
  stock: { Belt: 0, Bolt: 8 },
  entries: {},
  reads: 0,
  hits: 0,
  log: [],
}
export type Action = 'Read' | 'Invalidate' | 'Update stock' | number
export function cacheStep(s: Cache, key: Product, ttl: number, action: Action): Cache {
  const next = { ...s, entries: { ...s.entries }, stock: { ...s.stock } }
  const old = s.entries[key]
  let event = ''
  if (typeof action === 'number') {
    next.now += action
    event = 'Clock advanced ' + action + 's'
  } else if (action === 'Update stock') {
    next.stock[key]++
    event = key + ' stock → ' + next.stock[key] + ' · cache unchanged'
  } else if (action === 'Invalidate') {
    delete next.entries[key]
    event = key + ' evicted'
  } else if (old && s.now < old.until) {
    next.hits++
    event = key + ' hit → ' + old.value + (old.value !== s.stock[key] ? ' · stale' : '')
  } else {
    next.reads++
    next.entries[key] = { value: s.stock[key], until: s.now + ttl }
    event = key + (old ? ' expired' : ' miss') + ' → fetched ' + s.stock[key]
  }
  next.log = ['t=' + next.now + 's · ' + event, ...s.log].slice(0, 4)
  return next
}
