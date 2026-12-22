import './foundations.ts'
import { units } from '../../../content/node-js/advanced/catalog.ts'
import { serviceLessons } from '../serviceLessons.ts'
import './suites.ts'

export const { solutions, scenarios, lessons } = serviceLessons(units)
