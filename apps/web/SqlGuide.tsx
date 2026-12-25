import type { Exercise } from '../../content/sql/course.ts'
const dialects = [
  ['Date plus 3 days', "date(d,'+3 days')", 'd + 3 (DATE)', 'DATE_ADD(d, INTERVAL 3 DAY)'],
  ['Combine text', 'a || b', 'a || b', 'CONCAT(a,b)'],
  [
    'Case-insensitive text',
    'LIKE for ASCII by default',
    'ILIKE',
    'LIKE under a case-insensitive collation',
  ],
  ['Upsert', 'ON CONFLICT DO UPDATE', 'ON CONFLICT DO UPDATE', 'ON DUPLICATE KEY UPDATE'],
  [
    'Named procedures',
    'Use application code',
    'CREATE PROCEDURE and CALL',
    'CREATE PROCEDURE and CALL',
  ],
  [
    'Full outer join',
    'FULL JOIN in this version',
    'FULL JOIN',
    'Combine a left join with unmatched right rows',
  ],
  ['Plan', 'EXPLAIN QUERY PLAN', 'EXPLAIN', 'EXPLAIN'],
]
export function Dialects() {
  return (
    <details>
      <summary>Dialect notes · SQLite, PostgreSQL, MySQL</summary>
      <p>
        This editor runs SQLite. The other columns are comparison examples. Assume non-NULL text
        inputs and a date column d.
      </p>
      <div className="sqScroll">
        <table>
          <thead>
            <tr>
              {['Operation', 'SQLite', 'PostgreSQL', 'MySQL 8.4'].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dialects.map((r) => (
              <tr key={r[0]}>
                {r.map((v, i) => (
                  <td key={i}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        For ordinary reads, PostgreSQL defaults to Read Committed and MySQL InnoDB to Repeatable
        Read. SQLite normally isolates separate connections and permits one writer at a time.
        Session settings matter.
      </p>
      <p>
        <a href="https://sqlite.org/isolation.html" target="_blank" rel="noreferrer">
          SQLite isolation
        </a>{' '}
        ·{' '}
        <a
          href="https://www.postgresql.org/docs/current/transaction-iso.html"
          target="_blank"
          rel="noreferrer"
        >
          PostgreSQL isolation
        </a>{' '}
        ·{' '}
        <a
          href="https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html"
          target="_blank"
          rel="noreferrer"
        >
          InnoDB isolation
        </a>
      </p>
    </details>
  )
}
export function reasoning(l: Exercise) {
  const parts: [RegExp, string][] = [
    [
      /CREATE TRIGGER/i,
      'Choose the update event. OLD is the row before the change and NEW is the row afterwards.',
    ],
    [
      /CREATE VIEW/i,
      'Give the SELECT a reusable name. Verify the view again after the source changes.',
    ],
    [
      /CREATE TABLE/i,
      'List the columns and their types, then test missing values, duplicates and permitted inserts.',
    ],
    [
      /CREATE INDEX/i,
      'Use equality keys first, followed by the requested sort keys. Inspect the plan for an extra sort.',
    ],
    [/BEGIN/i, 'Keep changes together until the final commit or rollback.'],
    [
      /UPDATE|INSERT|DELETE/i,
      'Check both the rows affected and the rows that must stay untouched.',
    ],
    [
      /WITH RECURSIVE/i,
      'Separate the starting rows, the next step and the condition that stops growth.',
    ],
    [/\bWITH\b/i, 'Read each named result in order. At each step ask what one row now represents.'],
    [
      /JOIN/i,
      'Follow the matching columns. For an unmatched row check which side the join preserves.',
    ],
    [
      /EXISTS|\(SELECT/i,
      'Evaluate the inner question first and check which outer row it depends on.',
    ],
    [
      /\bWHERE\b/i,
      'Keep only rows for which the predicate is true. NULL can make a comparison unknown.',
    ],
    [/GROUP BY/i, 'Make one bucket per grouping key before applying the aggregate.'],
    [/HAVING/i, 'Test the group after computing its totals.'],
    [/\bOVER\s*\(/i, 'Check the partition boundaries and the ordering within each partition.'],
    [/\bORDER BY/i, 'Sort on the first key, then inspect ties using the remaining keys.'],
    [/\bLIMIT/i, 'Only after ordering, skip the offset and take the requested number of rows.'],
  ]
  const matches = parts.filter(([r]) => r.test(l.solution)).map(([, v]) => v)
  return matches.length ? matches : [l.concept, l.answer]
}
