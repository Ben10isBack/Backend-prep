import './database.ts'
import { units } from '../../../content/node-js/intermediate/catalog.ts'
import { serviceLessons } from '../serviceLessons.ts'
import './data.ts'
import './auth.ts'
import './access.ts'
import './jobs.ts'
import './delivery.ts'

export const { solutions, scenarios, lessons } = serviceLessons(units)
