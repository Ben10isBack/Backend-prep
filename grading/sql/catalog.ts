import { interviews } from '../../content/sql/interviews.ts'
import { systems } from '../../content/sql/systems.ts'
import { relational } from '../../content/sql/relational.ts'
import { filters } from '../../content/sql/filters.ts'
import { path } from '../../content/sql/course.ts'
import { foundations } from '../../content/sql/foundations.ts'
import { advanced } from '../../content/sql/advanced.ts'
import { beginner } from '../../content/sql/beginner.ts'
import { intermediate } from '../../content/sql/intermediate.ts'
const items = [
  ...interviews,
  ...systems,
  ...relational,
  ...filters,
  ...beginner,
  ...intermediate,
  ...advanced,
  ...foundations,
]
export const catalog = path.flatMap((u) => items.filter((l) => l.unit === u))
