import init from '@sqlite.org/sqlite-wasm'

// One SQLite WebAssembly filesystem per disposable worker. No host paths or extensions.
export async function openEngine(id) {
  const { oo1, capi: c } = await init({ printErr: () => {} })
  return class Database {
    constructor(path) {
      const db = (this.db = new oo1.DB(
        path === ':memory:' ? path : '/' + path.replaceAll('\\', '-').replaceAll('/', '-'),
        'c',
      ))
      db.exec(
        'PRAGMA foreign_keys=ON; PRAGMA max_page_count=128; PRAGMA temp_store=MEMORY; PRAGMA hard_heap_limit=8388608',
      )
      for (const [key, n] of Object.entries({
        LENGTH: 32768,
        SQL_LENGTH: 4096,
        COLUMN: 32,
        EXPR_DEPTH: 32,
        COMPOUND_SELECT: 8,
        VARIABLE_NUMBER: 64,
        ATTACHED: 0,
        TRIGGER_DEPTH: 4,
        VDBE_OP: 5000,
      }))
        c.sqlite3_limit(db.pointer, c['SQLITE_LIMIT_' + key], n)
      let work = 0
      c.sqlite3_progress_handler(db.pointer, 1000, () => (++work > 500 ? 1 : 0), 0)
      const allowed = new Set([
        c.SQLITE_CREATE_TABLE,
        ...(id === 'I02.1' ? [c.SQLITE_ALTER_TABLE] : []),
        c.SQLITE_INSERT,
        c.SQLITE_UPDATE,
        c.SQLITE_DELETE,
        c.SQLITE_READ,
        c.SQLITE_SELECT,
        c.SQLITE_FUNCTION,
        c.SQLITE_TRANSACTION,
        c.SQLITE_RECURSIVE,
        c.SQLITE_CREATE_INDEX,
        ...(id === 'I02.2' ? [c.SQLITE_REINDEX] : []),
      ])
      const query = new Set([c.SQLITE_READ, c.SQLITE_SELECT, c.SQLITE_FUNCTION, c.SQLITE_RECURSIVE])
      if (id === 'sql-course')
        for (const op of [c.SQLITE_REINDEX, c.SQLITE_CREATE_VIEW, c.SQLITE_CREATE_TRIGGER])
          allowed.add(op)
      let actions = allowed
      this.inTransaction = () => !c.sqlite3_get_autocommit(db.pointer)
      this.readOnly = (on) => {
        actions = on ? query : allowed
      }
      c.sqlite3_set_authorizer(
        db.pointer,
        (_, action) => (actions.has(action) ? c.SQLITE_OK : c.SQLITE_DENY),
        0,
      )
    }
    exec(sql) {
      this.db.exec(sql)
    }
    prepare(sql) {
      const db = this.db
      function rows(one, args) {
        const stmt = db.prepare(sql)
        try {
          if (args.length) stmt.bind(args)
          const result = []
          let bytes = 0
          while (stmt.step()) {
            const row = stmt.get(Object.create(null))
            if ((bytes += JSON.stringify(row).length) > 16384 || result.length >= 128)
              throw Error('Too many rows. Add a filter.')
            if (one) return row
            result.push(row)
          }
          return one ? undefined : result
        } finally {
          stmt.finalize()
        }
      }
      return {
        get: (...args) => rows(true, args),
        all: (...args) => rows(false, args),
        run: (...args) => {
          rows(false, args)
          return {
            changes: db.changes(),
            lastInsertRowid: Number(db.selectValue('SELECT last_insert_rowid()')),
          }
        },
      }
    }
    close() {
      this.db.close()
    }
  }
}
