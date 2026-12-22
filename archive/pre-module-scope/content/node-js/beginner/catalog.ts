import type { Files, Lesson } from '../../../packages/contracts/index.ts'
export const modules = [
  'HTTP fundamentals',
  'Inside a Node.js service',
  'Routing with Express',
  'Building a CRUD API',
  'Errors and automated tests',
  'Persistent data with SQLite',
  'Running a service',
  'Capstone · Close a repair',
]
type Unit = Omit<Lesson, 'samples' | 'requests'> & { reference: Files }
export const units: Unit[] = []
// Paired fragments keep the starter and the verified checkpoint in sync.
// Only the public projection is served to the browser.
function add(
  title: string,
  minutes: number,
  intro: string,
  task: string,
  hint: string,
  next: string,
  insight: string,
  source: string,
  context?: string,
  other: Files = {},
) {
  const i = units.length
  const id = '0' + (1 + Math.floor(i / 3)) + '.' + (1 + (i % 3))
  const files = {
    ...(i === 14 || i === 23 ? { 'service.test.js': source } : { 'handler.js': source }),
    ...other,
  }
  const edition = (fixed: boolean) =>
    Object.fromEntries(
      Object.entries(files).map(([name, s]) => [
        name,
        s.replace(/«([^»]*?)⇒([^»]*?)»/g, (_, a, b) => (fixed ? b : a)).trim() + '\n',
      ]),
    )
  units.push({
    id,
    revision: 1,
    title,
    minutes,
    intro,
    task,
    hints: [hint, next],
    insight,
    files: edition(false),
    reference: edition(true),
    context,
  })
}
add(
  'Your first HTTP response',
  5,
  'The workshop checks its repair service before opening. A client sends GET /health to a host and port. Node calls your handler with the incoming request and a response you can fill in.',
  'Change the status to 200 and the JSON state to "ready". Keep the application/json header and end the response exactly once.',
  'A status in the 200 range signals success. The header tells the client how to read the body.',
  'Set res.statusCode to 200. Inside JSON.stringify, replace "starting" with "ready".',
  'The status lets a monitor check success quickly. The body tells a human which state the service reached. end() sends the final bytes.',
  `export default function handler(req, res) {
  res.statusCode = «503⇒200»;
  res.setHeader("Content-Type", "application/json");

  const body = { state: "«starting⇒ready»" };
  res.end(JSON.stringify(body));
}`,
  'GET http://localhost:3000/health\nClient → Node handler → HTTP response',
)
add(
  'Methods, paths and status codes',
  7,
  'A health check only supports GET. A client posting to a real path deserves a different answer from a client asking for a path that does not exist.',
  'Return 404 for other paths. For a different method on /health, set Allow to GET and return 405. Keep a valid GET working.',
  'Check the path first. Return after ending each early response.',
  'Use 404 in the first branch. In the second use res.setHeader("Allow", "GET") before res.writeHead(405).',
  'The Allow header gives the caller a concrete way to retry a known endpoint.',
  `export default function handler(req, res) {
  const path = new URL(req.url, "http://localhost").pathname;
  if (path !== "/health") return res.writeHead(«400⇒404»).end();
  if (req.method !== "GET") {
    «// Tell the client what is allowed.⇒res.setHeader("Allow", "GET");»
    return res.writeHead(«400⇒405»).end();
  }
  res.end("ready");
}`,
)
add(
  'Reading query parameters',
  6,
  'A technician can filter the queue by equipment. Query strings encode characters like spaces, so splitting raw text can change what the user typed.',
  'Read the item parameter through URL.searchParams. Return its decoded text, or "all" when it is absent. Preserve an explicitly empty value.',
  'URLSearchParams.get returns null for a missing key.',
  'Use url.searchParams.get("item") ?? "all" in the assignment.',
  'The nullish fallback preserves an empty string while providing a default for a missing parameter.',
  `export default function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  const item = «"all"⇒url.searchParams.get("item") ?? "all"»;
  res.end(item);
}`,
)
add(
  'Trace a broken import',
  7,
  'npm start follows the start script to the entry file. Node resolves a relative ES module from the importing file. The workshop renamed its lookup module and changed its export style.',
  'Use the named lookup export from tickets.js. Open the second file to check the export and return the matching ticket title or "missing".',
  'A named export uses braces in the import. Local ES module imports include the extension.',
  'Use import { lookup } from "./tickets.js" and send lookup(id)?.title ?? "missing".',
  'package.json names scripts and dependencies. The lockfile pins installed versions. A renamed local module needs a path change even when packages stay the same.',
  `import «lookup from "./store.js"⇒{ lookup } from "./tickets.js"»;

export default function handler(req, res) {
  const id = Number(req.url.split("/").pop());
  res.end(«"missing"⇒lookup(id)?.title ?? "missing"»);
}`,
  'npm start → node server.js → handler.js\nGit rename   store.js → tickets.js\nERR_MODULE_NOT_FOUND  ./store.js',
  {
    'tickets.js': `const tickets = [{ id: 1, title: "Fan" }, { id: 2, title: "Lamp" }];

export function lookup(id) {
  return tickets.find(t => t.id === id);
}`,
  },
)
add(
  'Wait for a file without blocking',
  8,
  'A synchronous file read holds up other work on the event loop. The supplied readFile uses promises and has a small delay so you can see when the data becomes available.',
  'Replace the synchronous read with an awaited call to readFile(file, "utf8"). Send the file contents only after the read resolves.',
  'An async handler can pause while Node services other work.',
  'Remove the readFileSync import and set text to await readFile(file, "utf8").',
  'Await suspends this handler while I/O is pending. The response still needs the resolved text.',
  `«import { readFileSync } from "node:fs";

⇒»export default async function handler(req, res, { readFile, file }) {
  const text = «readFileSync(file, "utf8")⇒await readFile(file, "utf8")»;
  res.end(text);
}`,
)
add(
  'Recover from a failed lookup',
  8,
  'The parts system may be reachable with no matching ticket, or it may be offline. These outcomes call for different recovery steps.',
  'Return 404 for a missing ticket and 503 for a rejected lookup. End both failures with an empty body and keep returning the title on success.',
  'Handle an empty return in the try branch. Handle a rejected promise in catch.',
  'Use res.writeHead(404).end() for a missing row and res.writeHead(503).end() in catch.',
  'A temporary service outage can be retried. Reporting it as a missing ticket would hide the real problem.',
  `export default async function handler(req, res, { lookup }) {
  try {
    const row = await lookup(req.url);
    if (!row) return res.writeHead(«500⇒404»).end();
    res.end(row.title);
  } catch {
    res.writeHead(«500⇒503»).end();
  }
}`,
)
add(
  'Register a collection route',
  6,
  'Express matches the method and path before calling a handler. The supplied app mounts your routes and provides a fresh array of tickets.',
  'Register GET /tickets and respond with the tickets array as JSON. An empty collection should still be an array.',
  'The framework serializes a value passed to res.json.',
  'Change app.post to app.get and replace the object inside res.json with tickets.',
  'A consistent response shape lets a caller iterate over zero or many results without a special case.',
  `export default function routes(app, tickets) {
  app.«post⇒get»("/tickets", (req, res) => {
    res.json(«{ tickets }⇒tickets»);
  });
}`,
)
add(
  'Find a ticket by ID',
  8,
  'A volunteer sees an empty page for ticket 83. Express provides path parameters as text. First decide whether the ID is valid, then decide whether the resource exists.',
  'At GET /tickets/:id, reject non-positive or non-integer numbers with 400. Return 404 for an absent row and the JSON ticket on success.',
  'Convert the parameter before comparing it to a numeric key.',
  'Use !Number.isInteger(id) || id < 1 as the guard. Change the missing-row status to 404.',
  '400 asks the client to correct its input. A 404 means a valid ID has no matching ticket.',
  `export default function find(req, res, tickets) {
  const id = Number(req.params.id);
  if («false⇒!Number.isInteger(id) || id < 1») return res.sendStatus(400);
  const row = tickets.find(t => t.id === id);
  if (!row) return res.sendStatus(«200⇒404»);
  res.json(row);
}`,
)
add(
  'Filter and limit a queue',
  10,
  'The repair bench displays a short queue. Limiting before filtering could leave a technician looking at an empty list even when open tickets are waiting.',
  'Allow only open or closed when status is supplied. Reject invalid filters with 400. Filter first and return the first limit rows in their original order.',
  'Filter the original array when status is present. An omitted filter keeps all rows.',
  'Use ["open", "closed"].includes(status), then tickets.filter(t => t.status === status) and rows.slice(0, limit).',
  'Filtering defines which records qualify. Slicing defines how many qualifying records fit on the screen.',
  `export default function list(req, res, tickets) {
  const { status } = req.query;
  const limit = Number(req.query.limit ?? 10);
  if (!Number.isInteger(limit) || limit < 1 || limit > 10)
    return res.sendStatus(400);
  if (status !== undefined && !«true⇒["open", "closed"].includes(status)»)
    return res.sendStatus(400);
  const rows = status ? «tickets⇒tickets.filter(t => t.status === status)» : tickets;
  res.json(«rows⇒rows.slice(0, limit)»);
}`,
)
add(
  'Create a repair ticket',
  9,
  'A client supplies a title. The server assigns an ID so clients cannot collide with another ticket. Location tells the caller where to read the created resource.',
  'Limit JSON to 1kb. Append the new row, set Location to /tickets/ followed by its ID and send the row with 201.',
  'The nextId helper belongs to the supplied store. Use the row it created for both the response and its location.',
  'Use tickets.push(row) and res.location("/tickets/" + row.id).status(201).json(row).',
  'A later GET proves the write took effect. Returning a success body alone cannot demonstrate persistence.',
  `export default function routes(app, tickets, { json, nextId }) {
  app.use(json({ limit: "«1mb⇒1kb»" }));
  app.post("/tickets", (req, res) => {
    const row = { id: nextId(), title: req.body.title, status: "open" };
    «// Store the ticket.⇒tickets.push(row);»
    res.«status(200)⇒location("/tickets/" + row.id).status(201)».json(row);
  });
}`,
)
add(
  'Validate a partial update',
  10,
  'PATCH changes selected fields. Copying every property from a request would let a caller replace the primary key or introduce fields the service never intended to store.',
  'Allow only title. Reject extra keys and blank titles with 400 before mutation. Change just the title and preserve the ID and status.',
  'Check every key before writing. A request can mix a legitimate change with a forbidden one.',
  'Replace false with keys.some(k => k !== "title"). Assign row.title = req.body.title.',
  'Validating the entire change first prevents a rejected edit from leaving partial state behind.',
  `export default function patch(req, res, tickets) {
  const row = tickets.find(t => t.id === Number(req.params.id));
  if (!row) return res.sendStatus(404);
  const keys = Object.keys(req.body);
  if («false⇒keys.some(k => k !== "title")» || typeof req.body.title !== "string" || !req.body.title.trim())
    return res.sendStatus(400);
  «Object.assign(row, req.body);⇒row.title = req.body.title;»
  res.json(row);
}`,
)
add(
  'Delete without losing neighbors',
  7,
  'A retry may arrive after a delete has already succeeded. The final collection should be the same after either one or two requests.',
  'Return 404 for a missing ID. Remove exactly one matching row and return 204 without a body.',
  'findIndex returns -1 on a miss. Passing that to splice would remove the last ticket.',
  'Use index < 0 as the guard and tickets.splice(index, 1) before res.status(204).end().',
  'Idempotence describes the effect on state. A retry can legitimately return a different status.',
  `export default function remove(req, res, tickets) {
  const index = tickets.findIndex(t => t.id === Number(req.params.id));
  if («false⇒index < 0») return res.sendStatus(404);
  tickets.splice(index, «2⇒1»);
  res.status(«200⇒204»).end();
}`,
)
add(
  'Guard the request body',
  9,
  'A repair form might send plain text, malformed JSON or an enormous payload. Middleware runs in registration order. Reject unusable input before it reaches the write handler.',
  'On POST /tickets, allow application/json only. Reject other formats with 415 and set the parser limit to 1kb. The supplied error handler maps parse failures to 400 or 413.',
  'req.is checks the incoming media type. End the request instead of calling next on failure.',
  'Use !req.is("application/json") for the guard and "1kb" for limit.',
  'Checking the media type and parsing before a write keeps the queue unchanged on invalid input.',
  `export default function configure(app, json) {
  app.post("/tickets", (req, res, next) => {
    if («false⇒!req.is("application/json")») return res.sendStatus(415);
    next();
  }, json({ limit: "«1mb⇒1kb»" }));
}`,
)
add(
  'Trace an unexpected failure',
  8,
  'A storage exception may contain confidential details. A request ID lets staff find a failure without showing the internal message or recording the request body.',
  'Log the request ID, method, path and 500 as separate arguments. Respond with status 500 and JSON containing error "internal" and requestId.',
  'The supplied logger accepts four arguments. Express recognizes error handlers by their four parameters.',
  'Call console.log(req.id, req.method, req.path, 500) and use "internal" as the error value.',
  'The client and the log share an identifier. This is enough to connect them while keeping private details out of both.',
  `export default function failure(err, req, res, next) {
  console.log(«err.message⇒req.id, req.method, req.path, 500»);
  res.status(500).json({
    error: «err.message⇒"internal"»,
    requestId: req.id
  });
}`,
)
add(
  'Catch a silent mutation',
  12,
  'An API can reject an edit and still change a ticket. This Node test runs against a good implementation and one that mutates a title before returning 400.',
  'Read ticket 1 after the rejected PATCH. Assert that its body is deeply equal to the original. Your test must pass on the good service and fail on the broken one.',
  'The helper returns a status and parsed body. Read the same URL twice.',
  'After the status assertion, write const after = await request("GET", "/tickets/1") and assert.deepEqual(after.body, before.body).',
  'A second request reveals externally observable state. A check on the status alone misses the bug.',
  `import test from "node:test";
import assert from "node:assert/strict";
import { request } from "./client.js";

test("reject an ID change without side effects", async () => {
  const before = await request("GET", "/tickets/1");
  const edit = await request("PATCH", "/tickets/1", {
    id: 77, title: "Lost"
  });
  assert.equal(edit.status, 400);
  «// Check the stored ticket.⇒const after = await request("GET", "/tickets/1");
  assert.deepEqual(after.body, before.body);»
});`,
)
add(
  'Query the repair database',
  10,
  'Restarting the in-memory service clears its array. SQLite stores records in a file. A prepared statement separates the SQL structure from a title supplied by the caller.',
  'Find every matching title and order by id. Use a single ? placeholder and pass the title to all(). Include all columns.',
  'Use WHERE title = ? before ORDER BY id. Leave the placeholder unquoted.',
  'Use SELECT * FROM tickets WHERE title = ? ORDER BY id and call statement.all(title).',
  'Binding passes the value separately. A title such as Sam’s fan can contain punctuation without changing the query.',
  `export default function search(db, title) {
  const statement = db.prepare(
    "SELECT * FROM tickets«⇒ WHERE title = ? ORDER BY id»"
  );
  return statement.all(«⇒title»);
}`,
  'tickets   id INTEGER · title TEXT · status TEXT\nThe exercise uses node:sqlite with a small local fixture.',
)
add(
  'Connect tickets to equipment',
  12,
  'One machine can have multiple tickets. Store its ID on each ticket and join to retrieve the machine name. SQLite enforces foreign keys in this exercise.',
  'Require a reference to equipment(id) and constrain status to open or closed. Join on equipment.id = tickets.equipment_id to return the matching name.',
  'Use REFERENCES for the identifier and CHECK for the finite list of states.',
  "Add REFERENCES equipment(id) and CHECK(status IN ('open', 'closed')). Replace the join condition 1=1 with e.id = t.equipment_id.",
  'A foreign key protects the relationship even when another part of the service writes a row.',
  `export default function setup(db) {
  db.exec("CREATE TABLE tickets (" +
    "id INTEGER PRIMARY KEY, " +
    "equipment_id INTEGER NOT NULL«⇒ REFERENCES equipment(id)», " +
    "status TEXT NOT NULL«⇒ CHECK(status IN ('open', 'closed'))»)");
  return db.prepare(
    "SELECT t.id, e.name FROM tickets t " +
    "JOIN equipment e ON «1=1⇒e.id = t.equipment_id» ORDER BY t.id"
  );
}`,
  'equipment   id INTEGER PRIMARY KEY · name TEXT',
)
add(
  'Persist changes across a restart',
  14,
  'The HTTP layer delegates writes to a repository. The test closes the database and reopens its file between requests, as a fresh service instance would.',
  'Complete the INSERT, UPDATE and DELETE statements by binding each value in placeholder order. Keep writes scoped to the requested row.',
  'Count the placeholders from left to right. The update takes the title before the ID.',
  'Bind title to INSERT, title and id to UPDATE, and id to DELETE.',
  'Reopening a file exposes a write that only changed an array. Each new exercise run still starts with fresh data.',
  `export default function repository(db) {
  return {
    create(title) {
      return db.prepare("INSERT INTO tickets(title, status) VALUES (?, 'open')")
        .run(«"unknown"⇒title»);
    },
    edit(id, title) {
      db.prepare("UPDATE tickets SET title = ? WHERE id = ?")
        .run(«id, title⇒title, id»);
    },
    remove(id) {
      db.prepare("DELETE FROM tickets WHERE id = ?").run(«0⇒id»);
    }
  };
}`,
)
add(
  'Validate startup configuration',
  8,
  'Environment settings arrive as strings. A bad page limit should produce a useful startup error before the service begins taking requests.',
  'Read PAGE_LIMIT, default to 10 only when missing and convert the value to a number. Throw Error("Invalid PAGE_LIMIT") unless it is an integer from 1 to 100.',
  'Use a nullish default before Number. Reject fractions and both out-of-range boundaries.',
  'Use Number(env.PAGE_LIMIT ?? 10) and !Number.isInteger(limit) || limit < 1 || limit > 100.',
  'Early validation makes a configuration mistake visible at startup instead of turning it into unpredictable query results.',
  `export default function config(env) {
  const limit = «10⇒Number(env.PAGE_LIMIT ?? 10)»;
  if («false⇒!Number.isInteger(limit) || limit < 1 || limit > 100»)
    throw new Error("Invalid PAGE_LIMIT");
  return limit;
}`,
)
add(
  'Liveness and readiness',
  8,
  'A process can answer HTTP while its storage is unavailable. A liveness probe asks if it is running. A readiness probe asks if it can serve useful traffic.',
  'Keep /health at 200. On /ready await ping(), returning 200 when it resolves and 503 when it rejects.',
  'Only the readiness route needs to access the dependency.',
  'Add await ping() inside try and change the catch status to 503.',
  'Splitting the signals lets a platform stop routing traffic without repeatedly restarting a healthy process.',
  `export default function probes(app, ping) {
  app.get("/health", (req, res) => res.sendStatus(200));
  app.get("/ready", async (req, res) => {
    try {
      «// Check storage.⇒await ping();»
      res.sendStatus(200);
    } catch {
      res.sendStatus(«200⇒503»);
    }
  });
}`,
)
add(
  'Diagnose a release regression',
  9,
  'After a simulated deployment the health check is green, but volunteers report missing tickets. Compare the change with the smoke-test log below.',
  'Restore the original public route and use the same parameter name as the lookup. Verify health and ticket retrieval after a restart.',
  'Read the path in the failed request. The client uses a plural noun.',
  'Register /tickets/:id. The supplied handler reads req.params.id.',
  'A smoke test should exercise a small business operation alongside the health endpoint.',
  `export default function routes(app, lookup) {
  app.get("/health", (req, res) => res.sendStatus(200));
  app.get("«/ticket/:key⇒/tickets/:id»", (req, res) => {
    const row = lookup(Number(req.params.id));
    if (!row) return res.sendStatus(404);
    res.json(row);
  });
}`,
  '- GET /tickets/:id\n+ GET /ticket/:key\n\nGET /health      200\nGET /tickets/1   404   expected 200',
)
add(
  'Close a repair ticket',
  12,
  'The workshop needs a permanent resolution for every completed repair. A close request can fail because of its body, the ticket ID or the current ticket state.',
  'Require nonblank resolution text. Return 400 for invalid input, 404 for a missing ticket and 409 for a closed one. Otherwise store the trimmed resolution and mark it closed.',
  'Validate before writing. A closed ticket already has a resolution.',
  'Check row.status === "closed" after the missing-row guard. Set row.status = "closed" before returning JSON.',
  'The state check prevents a valid-looking request from replacing earlier work.',
  `export default function close(req, res, tickets) {
  const text = req.body.resolution;
  if («!text⇒typeof text !== "string" || !text.trim()») return res.sendStatus(400);
  const row = tickets.find(t => t.id === Number(req.params.id));
  if (!row) return res.sendStatus(«400⇒404»);
  «// Protect the original resolution.⇒if (row.status === "closed") return res.sendStatus(409);»
  row.resolution = text.trim();
  row.status = "«open⇒closed»";
  res.json(row);
}`,
  'POST /tickets/:id/close',
)
add(
  'Make closing atomic',
  14,
  'Two volunteers might close the same ticket almost together. A separate read and write could let both see an open row. A conditional update checks and changes it in one statement.',
  'In one UPDATE set status to closed and store the resolution only where the ID matches and status is open. Bind the resolution then the ID. Return the affected row count.',
  'A second attempt should affect zero rows. Keep the condition in WHERE.',
  "Use SET status = 'closed', resolution = ? WHERE id = ? AND status = 'open' and run(resolution, id).",
  'Zero changed rows signals that the close did not apply. The route can inspect the ticket to distinguish missing from already closed.',
  `export default function close(db, id, resolution) {
  const update = db.prepare(
    "UPDATE tickets SET «⇒status = 'closed', »resolution = ? " +
    "WHERE id = ?«⇒ AND status = 'open'»"
  );
  return update.run(«id, resolution⇒resolution, id»).changes;
}`,
)
add(
  'Prove a retry is safe',
  15,
  'A volunteer closes a repair, loses the response and retries after a restart. The second request must preserve the original resolution. Prove it with a test that catches an overwrite.',
  'Finish the test after the 409 check. Read the ticket again and assert that its resolution is still "Belt". The test must fail on a faulty service that overwrites on retry.',
  'Use the ticket URL without /close for the final read.',
  'Call const saved = await request("GET", path) and assert.equal(saved.body.resolution, "Belt").',
  'You tested a full workflow across a restart. Why does observing a 409 alone fail to guarantee the first resolution survived?',
  `import test from "node:test";
import assert from "node:assert/strict";
import { request, restart } from "./client.js";

test("a retry preserves the first repair", async () => {
  const created = await request("POST", "/tickets", { title: "Motor" });
  const path = "/tickets/" + created.body.id;
  assert.equal((await request("GET", path)).status, 200);
  const close = resolution => request("POST", path + "/close", { resolution });
  assert.equal((await close("Belt")).status, 200);
  await restart();
  assert.equal((await request("GET", path)).body.status, "closed");
  assert.equal((await close("Wire")).status, 409);
  «// Verify the resolution after the retry.⇒const saved = await request("GET", path);
  assert.equal(saved.body.resolution, "Belt");»
});`,
)
