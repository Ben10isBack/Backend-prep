import type { Listing, Problem } from '../../packages/contracts/practice.ts'
export function preview(entry: Listing): Problem {
  const files: Record<string, string> = { 'solution.js': '// ' + entry.title + '\n' }
  if (entry.layout === 'Multiple') files['helpers.js'] = ''
  return {
    ...entry,
    instructions: 'Use this space for an ungraded draft.',
    files,
    examples: [],
    constraints: [],
    hints: [],
  }
}
