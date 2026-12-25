import type { Starter } from '../../packages/contracts/practice.ts'
const example = (label: string, input: string, output: string) => ({ label, input, output })
export const groups: Starter = {
  hints: [],
  instructions:
    'Implement GET /groups. The handler receives a query object and a list of groups. Export listGroups(query, groups). Return a status and a body containing the names of matching groups in ascending order.',
  constraints: [
    'Each group has a unique name in ASCII letters (sort by JavaScript string order) and a nonnegative integer freeSeats.',
    'partySize must be a decimal string from 1 to 100 with no leading zeros. Default to 1 only when omitted.',
    'Return 400 with {"error":"Invalid party size"} for invalid input. Leave the original list unchanged.',
  ],
  files: {
    'handler.js': `export function listGroups(query, groups) {
  // Each group has a name and freeSeats.
  // Return { status, body }.
}
`,
  },
  examples: [
    example(
      'Filter seats',
      'GET /groups?partySize=2\n[{"name":"Web","freeSeats":2},\n {"name":"API","freeSeats":3},\n {"name":"Go","freeSeats":1}]',
      '200  ["API", "Web"]',
    ),
    example('Invalid size', 'GET /groups?partySize=0', '400  {"error":"Invalid party size"}'),
    example('Default size', 'GET /groups\n[{"name":"Web","freeSeats":0}]', '200  []'),
  ],
}
