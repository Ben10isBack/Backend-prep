import type { Grid, Exercise } from '../../content/sql/course.ts'
export function explainError(message: string, sql: string) {
  const detail = message.split('SQL =')[0].slice(0, 200)
  if (/not authorized/i.test(message))
    return 'This operation is unavailable here. Query lessons accept one read-only statement.'
  const why = /ambiguous column/i.test(message)
    ? 'Two tables share that name. Qualify the column with its table alias.'
    : /no such column/i.test(message)
      ? 'Check Tables for the spelling. A text value such as open needs single quotes.'
      : /no such table/i.test(message)
        ? 'Only tables in this exercise are available. Check the Tables tab.'
        : /no such function/i.test(message)
          ? 'This workspace runs SQLite. Check the function name or open Dialect notes.'
          : /misuse of aggregate/i.test(message)
            ? 'Filter grouped results in HAVING. For a second aggregation use a separate query block.'
            : /misuse of window/i.test(message)
              ? 'Calculate the window value in a CTE, then filter it in the outer query.'
              : /incomplete input|unrecognized token/i.test(message)
                ? 'Look for an unmatched quote, missing expression or unclosed parenthesis.'
                : /syntax error/i.test(message)
                  ? /,\s*FROM/i.test(sql)
                    ? 'Remove the comma before FROM. Commas separate columns.'
                    : 'Read from the token before the error. Check clause order and comma placement.'
                  : /constraint failed/i.test(message)
                    ? 'Compare the proposed row with the schema rules before changing it.'
                    : /interrupted/i.test(message)
                      ? 'Check the recursive stopping condition or reduce the number of matching pairs.'
                      : ''
  return [detail, why].filter(Boolean).join(' ')
}
export function clue(l: Exercise, sql: string, a: Grid, b: Grid) {
  if (/(?:=|<>)\s*NULL\b/i.test(sql))
    return 'Comparisons with NULL are unknown. Use IS NULL or IS NOT NULL.'
  if (/\bNOT IN\s*\([^)]*\bNULL\b/i.test(sql))
    return 'A missing entry in the exclusion list can make every non-match unknown.'
  if (a.columns.length !== b.columns.length)
    return (
      'Your output has ' +
      a.columns.length +
      ' columns. The exercise asks for ' +
      b.columns.length +
      '. Select only the requested fields.'
    )
  const j = b.columns.findIndex((v, i) => v !== a.columns[i])
  if (j !== -1)
    return (
      'Column ' + (j + 1) + ' should be “' + b.columns[j] + '”. Check the column order or use AS.'
    )
  if (l.id === 'S06.3' && a.rows.length < b.rows.length)
    return 'Keep technicians with no open tickets. A status filter after the join can remove their rows.'
  if (/COUNT\s*\(\s*\*\s*\)/i.test(sql) && /LEFT\s+(OUTER\s+)?JOIN/i.test(sql))
    return 'COUNT(*) includes unmatched parent rows. Try counting the child key.'
  if (/\bOR\b/i.test(sql) && /\bAND\b/i.test(sql) && !sql.includes('('))
    return 'AND binds before OR. Put alternatives that share a condition in parentheses.'
  if (/\bLIMIT\b/i.test(sql) && !/ORDER BY/i.test(sql) && l.ordered)
    return 'Sort the rows before taking the page. Choose a stable tie-breaker.'
  if (l.id === 'S15.check' && /LIMIT\s+2/i.test(sql))
    return 'Two revenue levels may contain more than two riders. Check boundary ties.'
  if (l.id.startsWith('B05') && /\/\s*100\b(?!\.)/.test(sql))
    return 'Two integer operands can lose fractional units. Use a decimal divisor.'
  if (l.unit.id === 'S07' && /sum\s*\(distinct/i.test(sql))
    return 'Distinct amounts can hide separate equal-cost items. Group each child relation before joining.'
  if (l.id === 'S12.3' && !/distinct/i.test(sql))
    return 'Test two visits by one user on the same date. Collapse dates before numbering.'
  if (
    a.rows.length > b.rows.length &&
    new Set(a.rows.map((r) => JSON.stringify(r))).size < a.rows.length
  )
    return (
      'Repeated output rows may come from multiple matches. Check what one row represents. ' +
      l.hint
    )
  return l.hint
}
