import { groups } from '../../content/practice/groups.ts'
import { check, request } from '../node-js/intermediate/spec.ts'
import type { Suite } from './registry.ts'

function lookup(partySize: string | undefined, rows: [string, number][], names?: string[]) {
  const query = partySize === undefined ? {} : { partySize }
  const groups = rows.map(([name, freeSeats]) => ({ name, freeSeats }))
  return request({ query, groups }, names ? 200 : 400, names ?? { error: 'Invalid party size' })
}
function sample(i: number, rule: string, item: ReturnType<typeof lookup>) {
  return { ...check(groups.examples[i].label, rule, item), sample: true }
}
export const groupsSuite: Suite = {
  id: '001',
  revision: 1,
  starter: groups,
  adapt: (files) => ({
    'submission.js': files['handler.js'],
    'handler.js': `import {listGroups} from './submission.js'
 export default async function({query,groups}){
 const snapshot=JSON.stringify(groups)
 const response=await listGroups(query,groups)
 if(snapshot!==JSON.stringify(groups))throw Error('Leave the original group list unchanged.')
 return response
 }`,
  }),
  reference: {
    'handler.js': `export function listGroups(query, groups) {
 const size = query.partySize === undefined ? '1' : query.partySize
 if (!/^(?:[1-9][0-9]?|100)$/.test(size)) return {status:400,body:{error:'Invalid party size'}}
 return {status:200, body:groups.filter(g=>g.freeSeats>=Number(size)).map(g=>g.name).sort()}
 }`,
  },
  cases: [
    sample(
      0,
      'Include exact fits and sort the names.',
      lookup(
        '2',
        [
          ['Web', 2],
          ['API', 3],
          ['Go', 1],
        ],
        ['API', 'Web'],
      ),
    ),
    sample(1, 'Zero is invalid.', lookup('0', [])),
    sample(2, 'Default to one seat.', lookup(undefined, [['Web', 0]], [])),
    check(
      'Omitted size',
      'Use one seat when the parameter is absent.',
      lookup(
        undefined,
        [
          ['Ruby', 0],
          ['Rust', 1],
          ['JS', 8],
        ],
        ['JS', 'Rust'],
      ),
    ),
    check(
      'Upper boundary',
      'Check the inclusive upper limit.',
      lookup(
        '100',
        [
          ['Node', 100],
          ['Net', 99],
        ],
        ['Node'],
      ),
      lookup('101', []),
    ),
    check(
      'No results',
      'Return an empty list for no matches.',
      lookup('1', [], []),
      lookup('8', [['Logic', 7]], []),
    ),
    check(
      'Strict decimals',
      'Reject noncanonical numbers and partial parses.',
      ...['', '02', '-1', '3px', '1.5', ' 2', '1e1'].map((s) => lookup(s, [['A', 20]])),
    ),
    check(
      'Preserve order of input',
      'Sort the result without changing the input list.',
      lookup(
        '1',
        [
          ['Zulu', 5],
          ['Go', 1],
          ['Beta', 2],
        ],
        ['Beta', 'Go', 'Zulu'],
      ),
    ),
    check(
      'Fresh query',
      'Treat each request independently.',
      lookup('9', [['Swift', 2]], []),
      lookup('2', [['Swift', 2]], ['Swift']),
    ),
  ],
}
