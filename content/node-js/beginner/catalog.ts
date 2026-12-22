import type { Module, Files } from '../../../packages/contracts/index.ts'
import { http } from './http.ts'
import { workshop, modules as names } from './workshop.ts'
import { notes } from './teaching.ts'

const descriptions = [
  [http.module.intro, http.module.outcome],
  [
    'Trace the service from startup to a response. Repair a broken import, read data asynchronously and handle an outage.',
    'Explain where the handler comes from and how a rejected promise affects the client.',
  ],
  [
    'Map requests to handlers, select tickets and validate a delivery form.',
    'Choose between path parameters, query options and a JSON body.',
  ],
  [
    'Build the write side of the ticket API. Check each change by reading the queue again.',
    'Create, read, update and delete records without changing unrelated data.',
  ],
  [
    'Follow a bad request through middleware, logs and a regression test.',
    'Protect the queue from invalid input and prove a rejected request has no side effects.',
  ],
  [
    'Replace process memory with structured records. Query rows, enforce relationships and preserve changes across restarts.',
    'Bind SQL parameters, join related tables and verify durable writes.',
  ],
  [
    'Prepare for deployment with configuration checks, probes and a smoke test.',
    'Tell an invalid setting, a failed dependency and a broken route apart.',
  ],
  [
    'Close a ticket safely, then prove a retry cannot overwrite the original repair.',
    'Implement a guarded state transition and test the stored result after a restart.',
  ],
]
export const modules: Module[] = names.map((title, i) => ({
  id: String(i + 1).padStart(2, '0'),
  title,
  intro: descriptions[i][0],
  outcome: descriptions[i][1],
}))
const delivery = {
  id: '03.4',
  revision: 1,
  title: 'Read a JSON delivery form',
  minutes: 9,
  intro:
    'A courier submits a recipient and a box count. A valid JSON document can still be an invalid delivery. Check what each value means before storing anything.',
  task: 'POST /deliveries receives a parsed object. Require a nonblank string name and a positive integer boxes. Return 400 on failure. Otherwise send 200 with JSON containing recipient (the trimmed name) and boxes.',
  hints: [
    'Read both fields from req.body. Check the string type before trimming.',
    'Guard with typeof name !== "string" || !name.trim() || !Number.isInteger(boxes) || boxes < 1. Then call res.json.',
  ],
  context: 'POST /deliveries\nContent-Type: application/json\n\n{"name":"  Ada  ","boxes":2}',
  insight:
    'The parser handles JSON syntax. Your checks enforce the delivery rules. Returning a new object controls which fields the client receives.',
  files: {
    'handler.js': `export default function delivery(req, res) {
  const { name, boxes } = req.body;
  // Validate both fields before accepting the form.
  res.json({ recipient: name, boxes });
}
`,
  },
}
const independent: Record<string, string> = {
  '04.3': `export default function remove(req, res, tickets) {
  const id = Number(req.params.id);
  // Remove just the matching record and handle a retry.
  res.sendStatus(501);
}`,
  '07.1': `export default function config(env) {
  // Return a valid page size or throw a useful startup error.
  return 10;
}`,
  '08.1': `export default function close(req, res, tickets) {
  // Validate, find the ticket and apply the transition.
  res.sendStatus(501);
}`,
  '08.2': `export default function close(db, id, resolution) {
  // Use one conditional UPDATE and return the affected row count.
  return 0;
}`,
  '08.3': `import test from "node:test";
import assert from "node:assert/strict";
import { request, restart } from "./client.js";

test("a retry preserves the first repair", async () => {
  const created = await request("POST", "/tickets", { title: "Motor" });
  const path = "/tickets/" + created.body.id;
  // Close with Belt, restart, retry with Wire, then read back.
  assert.equal(created.status, 201);
});`,
}
const changes: Record<string, string> = {
  '04.3':
    'DELETE /tickets/:id provides req.params.id as text. Return 404 for an absent row. Otherwise remove only that row from tickets and end with 204 and an empty body. A retry must leave the collection unchanged.',
  '08.1':
    'POST /tickets/:id/close supplies req.params.id and req.body.resolution. Reject non-text or blank resolutions with 400. Return 404 if missing or 409 if closed. Otherwise store the trimmed resolution, mark the ticket closed and return it as JSON with 200.',
  '08.3':
    'POST to path + "/close" with { resolution: "Belt" } and assert 200. Await restart(), check GET path still says closed, retry with "Wire" and expect 409. Read path again and assert the resolution is still "Belt". The test must catch a faulty service.',
}
// The scratchpad opens with a runnable experiment even when the task starts from a blank handler.
const experiments: Record<string, string> = {
  '02.1': `import { lookup } from "./tickets.js";

export default function handler(req, res) {
  console.log(req.url);
  res.end(lookup(1).title);
}`,
  '02.2': `export default async function handler(req, res, { file, readFile }) {
  const task = readFile(file, "utf8");
  console.log("Waiting for the file");
  const text = await task;
  res.end("Read " + text.length + " characters");
}`,
  '04.3': `export default function remove(req, res, tickets) {
  const index = tickets.findIndex(t => t.id === Number(req.params.id));
  console.log("Found at index", index);
  res.json(tickets);
}`,
  '07.1': `export default function config(env) {
  return typeof env.PAGE_LIMIT;
}`,
  '08.1': `export default function close(req, res, tickets) {
  const row = tickets.find(t => t.id === Number(req.params.id));
  if (!row) return res.sendStatus(404);
  console.log("Current state", row.status);
  res.json(row);
}`,
  '08.2': `export default function close(db, id, resolution) {
  const row = db.prepare("SELECT status FROM tickets WHERE id = ?").get(id);
  console.log(row?.status ?? "missing");
  return 0;
}`,
}
const initial = http.lessons.map(({ starter, ...l }) => ({
  ...l,
  revision: 1,
  files: { 'handler.js': starter },
}))
const rest = workshop.map(({ reference: _reference, ...l }) => l)
export const units = [...initial, ...rest.slice(0, 6), delivery, ...rest.slice(6)].map((unit) => {
  const { id } = unit
  const [concept, example, mistake] = notes[id]
  const files: Files = independent[id]
    ? { [Object.keys(unit.files)[0]]: independent[id] + '\n' }
    : unit.files
  const demo = experiments[id] ? { ...unit.files, 'handler.js': experiments[id] } : unit.files
  return {
    ...unit,
    files,
    demo,
    moduleId: id.split('.')[0],
    task: changes[id] ?? unit.task,
    concept,
    example,
    mistake,
  }
})
