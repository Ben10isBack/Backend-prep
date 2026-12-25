import { sheetData, sheetSchema } from './sheetData.ts'
import { clue } from './diagnostics.ts'
import { openEngine } from '../../services/runner/sandbox/sqlite.mjs'
import { definitions, fixture } from './data.ts'
import type { Exercise, Grid, Preview, Result, Cell } from '../../content/sql/course.ts'
const empty = (): Grid => ({ columns: [], rows: [] })
export function difference(a: Grid, b: Grid, ordered: boolean) {
  const extra: number[] = [],
    missing: number[] = []
  const keys = b.rows.map((row) => JSON.stringify(row))
  const found = new Set<number>()
  a.rows.forEach((row, i) => {
    const k = JSON.stringify(row)
    const j = ordered
      ? keys[i] === k
        ? i
        : -1
      : keys.findIndex((v, n) => v === k && !found.has(n))
    if (j < 0) extra.push(i)
    else found.add(j)
  })
  keys.forEach((_, i) => {
    if (!found.has(i)) missing.push(i)
  })
  const cols = JSON.stringify(a.columns) === JSON.stringify(b.columns)
  return { missing, extra, ok: cols && !missing.length && !extra.length, cols }
}
export async function engine() {
  const DB = await openEngine('sql-course')
  function execute(l: Exercise, n: number, sql: string, inspect?: string) {
    const db = new DB(':memory:')
    try {
      const sheet = l.id.startsWith('Q')
      const data = sheet ? sheetData(n) : fixture(l.check ? [1, 0, 2, 3][n] : n)
      for (const name of l.unit.tables) {
        db.exec('CREATE TABLE ' + name + '(' + (sheet ? sheetSchema : definitions)[name] + ')')
        for (const row of data[name])
          db.prepare('INSERT INTO ' + name + ' VALUES(' + row.map(() => '?').join(',') + ')').run(
            ...row,
          )
      }
      let executed: string[] = []
      function run(text: string, read: boolean) {
        db.readOnly(read)
        const grid = empty(),
          saveSql: string[] = []
        let size = 0
        db.db.exec({
          sql: text,
          saveSql,
          columnNames: grid.columns,
          rowMode: 'array',
          callback: (raw: unknown) => {
            const row = raw as Cell[]
            if (
              row.some(
                (v) =>
                  v !== null &&
                  typeof v !== 'string' &&
                  (typeof v !== 'number' || !Number.isFinite(v)),
              )
            )
              throw Error('Use text or finite numeric values.')
            if (grid.rows.length >= 128 || (size += JSON.stringify(row).length) > 24000)
              throw Error('Result too large. Narrow the query.')
            grid.rows.push(row)
          },
        })
        executed = saveSql
        if (read && saveSql.length !== 1) throw Error('Run a single query.')
        return grid
      }
      if (inspect === 'trigger')
        db.exec('CREATE TABLE audit(sku TEXT,before_qty INTEGER,after_qty INTEGER)')
      const out = run(sql, !inspect)
      if (db.inTransaction()) throw Error('Finish the transaction before submitting.')
      if (!inspect) return out
      if (inspect === 'view' || inspect === 'trigger') {
        const name = inspect === 'view' ? 'available' : ''
        const obj = run(
          "SELECT name FROM sqlite_schema WHERE type='" +
            inspect +
            "'" +
            (name ? " AND name='available'" : ''),
          true,
        )
        if (!obj.rows.length) throw Error('Create the requested ' + inspect + ' first.')
        db.readOnly(false)
        if (inspect === 'trigger') {
          db.exec(
            "UPDATE stock SET qty=qty+2 WHERE sku='A'; UPDATE stock SET qty=qty-1 WHERE sku='B'; UPDATE stock SET qty=qty WHERE sku='C'",
          )
          return run('SELECT * FROM audit', true)
        }
        db.exec("UPDATE stock SET qty=qty+1 WHERE sku='C'")
        return run('SELECT * FROM available', true)
      }
      if (['required', 'unique', 'range', 'parent', 'pair', 'enroll'].includes(inspect)) {
        const label = inspect

        db.exec("INSERT INTO students VALUES(901,'Test','Art',70),(902,'New','Chess',81)")
        const cases: Record<string, [string[], string[]]> = {
          required: [["'X'", "'X'"], ['NULL']],
          unique: [
            ["'X'", "'Y'"],
            ['NULL', "'X'"],
          ],
          range: [
            ['0', '100', '37', '37'],
            ['NULL', '-1', '101'],
          ],
          parent: [
            ['901', '901', '902'],
            ['NULL', '903'],
          ],
          pair: [
            ["901,'A'", "902,'A'", "901,'B'", "903,'C'"],
            ["901,'A'", "NULL,'A'", '901,NULL'],
          ],
          enroll: [
            ["901,'A'", "902,'A'", "901,'B'"],
            ["901,'A'", "NULL,'A'", '901,NULL', "903,'A'"],
          ],
        }
        const [good, bad] = cases[label]
        const insert = (v: string) => db.exec('INSERT INTO enroll VALUES(' + v + ')')
        for (const v of good)
          try {
            insert(v)
          } catch {
            throw Error(
              'A valid enrollment was rejected. Check column order and which fields must be unique.',
            )
          }
        for (const v of bad) {
          let rejected = false
          try {
            insert(v)
          } catch (e) {
            if (!/constraint/i.test(String(e))) throw e
            rejected = true
          }
          if (!rejected)
            throw Error(
              'An invalid row was accepted. ' +
                (v.includes('NULL')
                  ? 'Check NOT NULL.'
                  : v.includes('903')
                    ? 'Check the reference to students.'
                    : label === 'range'
                      ? 'Check both score boundaries.'
                      : 'Check duplicate values.'),
            )
        }
        if (
          label === 'pair' &&
          !/PRIMARY KEY/i.test(
            String(run("SELECT sql FROM sqlite_schema WHERE name='enroll'", true).rows[0]?.[0]),
          )
        )
          throw Error('Use a composite PRIMARY KEY.')
        return run('SELECT * FROM enroll', true)
      }
      if (inspect === 'schema') {
        db.readOnly(false)
        db.exec("INSERT INTO bins(code,capacity) VALUES('X',5)")
        for (const values of ["'X',4", "'Y',-1", "'Z',NULL", 'NULL,1']) {
          let invalid = false
          try {
            db.exec('INSERT INTO bins(code,capacity) VALUES(' + values + ')')
          } catch {
            invalid = true
          }
          if (!invalid)
            throw Error('Check the primary key, required values and capacity constraint.')
        }
        return run('SELECT code,capacity FROM bins', true)
      }
      if (inspect === 'index') {
        const plan = run(
          "EXPLAIN QUERY PLAN SELECT id FROM orders WHERE status='paid' ORDER BY placed",
          true,
        )
        return {
          columns: ['indexed', 'sorted'],
          rows: [
            [
              Number(plan.rows.some((r) => /SEARCH .*INDEX/i.test(String(r[3])))),
              Number(!plan.rows.some((r) => /TEMP B-TREE/i.test(String(r[3])))),
            ],
          ],
        }
      }
      if (inspect === 'rollback' || inspect === 'commit') {
        const statements = executed.map((s) =>
          s
            .replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ' ')
            .trim()
            .toUpperCase(),
        )
        if (
          !/^BEGIN\b/.test(statements[0]) ||
          !(inspect === 'rollback' ? /^ROLLBACK\b/ : /^(COMMIT|END)\b/).test(statements.at(-1)!) ||
          statements.slice(1, -1).some((s) => /^(BEGIN|COMMIT|END|ROLLBACK)\b/.test(s))
        )
          throw Error('Wrap your changes in BEGIN and ' + inspect.toUpperCase() + '.')
        if (inspect === 'rollback') {
          const executedForCheck = executed
          const before = run('SELECT sku,qty FROM stock ORDER BY sku', true)
          run(executedForCheck.slice(0, -1).join('\n'), false)
          const during = run('SELECT sku,qty FROM stock ORDER BY sku', true)
          if (
            JSON.stringify(during.rows) !==
            JSON.stringify(data.stock.map(([sku, qty]) => [sku, Number(qty) + 1]))
          )
            throw Error('Increment every quantity inside the transaction before rollback.')
          return before
        }
      }
      return run('SELECT sku,qty FROM stock ORDER BY sku', true)
    } finally {
      db.close()
    }
  }
  function preview(l: Exercise): Preview {
    const tables: Record<string, Grid> = {}
    for (const name of l.unit.tables) tables[name] = execute(l, 0, 'SELECT * FROM ' + name)
    return {
      tables,
      expected: execute(l, 0, l.solution, l.inspect),
      steps: l.example
        .split('~')
        .map((sql, i) => ({ title: 'Step ' + (i + 1), sql, grid: execute(l, 0, sql) })),
    }
  }
  function grade(l: Exercise, sql: string, submit: boolean): Result {
    const total = submit ? 4 : 1
    const actual = execute(l, 0, sql, l.inspect)
    const expected = execute(l, 0, l.solution, l.inspect)
    const diff = difference(actual, expected, l.ordered)
    let count = Number(diff.ok)
    for (let n = 1; n < total; n++) {
      const want = execute(l, n, l.solution, l.inspect)
      try {
        if (difference(execute(l, n, sql, l.inspect), want, l.ordered).ok) count++
      } catch {}
    }
    const passed = count === total
    const reason = !diff.cols
      ? 'Check column names and order.'
      : !diff.ok && l.ordered && difference(actual, expected, false).ok
        ? 'The rows match but their order differs. Check tie-breakers.'
        : !diff.ok
          ? diff.missing.length + ' missing and ' + diff.extra.length + ' unexpected row positions.'
          : 'The example works. Another dataset differs.'
    const advice = clue(l, sql, actual, expected)
    return {
      actual,
      expected,
      missing: diff.missing,
      extra: diff.extra,
      count,
      total,
      passed,
      message: passed
        ? submit
          ? 'All datasets passed.'
          : 'Sample passed. Submit to check other datasets.'
        : reason + ' ' + advice,
    }
  }
  return { preview, grade, execute }
}
