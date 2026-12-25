import { upgrade } from './services.ts'
import { feedback } from './feedback.ts'
import { describe } from './guides.ts'
import { guidance } from './define.ts'
import { hard } from './hard.ts'
import { medium } from './medium.ts'
import { easy } from './easy.ts'
import { pilots } from './pilots.ts'
import { groupsSuite } from './groups.ts'
import { practiceEntries } from '../../content/practice/catalog.ts'
import { courses } from '../node-js/catalog.ts'
import { createRegistry } from './registry.ts'

const modules = new Set(courses(false).flatMap((course) => course.modules.map((m) => m.id)))
export const suites = [groupsSuite, ...hard, ...medium, ...easy, ...pilots]
guidance.set('001', {
  hint: 'Check the raw partySize string before converting to a number.',
  reason:
    'Validate the decimal representation first. Then filter by capacity and sort the projected names. Mapping before sorting protects the original array. For n groups and m matches this costs O(n + m log m).',
  follow: 'How would you paginate a list that changes while the client is reading it?',
})
guidance.get('028')!.reason =
  'A unique pair constraint prevents duplicates. Insert or ignore, then read back the stored ID using both keys. SQLite can use the unique index for that lookup.'
guidance.get('039')!.reason =
  'Mutate the checkpoint object for each entity. Store gaps as plain properties and drain them as preceding versions arrive. Only serialized data survives the next request.'
const deeper: Record<string, string> = {
  '004':
    'A min-heap of stream heads can select the next item in logarithmic time. Include the tie-breaker in the comparison.',
  '009':
    'Trace a late completion from before the breaker opened. Which outstanding IDs should still be eligible after cooldown?',
  '014':
    'Stage the moves on a copy. Sort intervals by start time within each resource and check neighboring endpoints before committing.',
  '019':
    'Capture the expected visible IDs and total separately. Would the test fail if only the count leaked another workspace’s data?',
  '024':
    'Track total bytes alongside recency. When replacing a value, decide whether it fits before removing the old entry.',
  '029':
    'Trace a worker that resumes after the job has been reassigned. Compare the completion against the current claim and its deadline.',
  '034':
    'Use buyer and key together for lookup. Trace a replay after stock reaches zero, then repeat with a different quantity.',
  '039':
    'After the next missing version arrives, look for consecutive buffered versions until the first gap. Save what remains before returning.',
  '044':
    'Keep timestamps in arrival order for each quota. Move a head index past expired entries so each timestamp is discarded once.',
  '049':
    'Write a transition table with a pending action for each state. What should a retry emit immediately after restoring that state?',
}
for (const suite of suites) {
  describe(suite)
  const tip = guidance.get(suite.id)!
  suite.starter.hints = [tip.hint]
  feedback(suite)
  upgrade(suite)
  if (deeper[suite.id]) suite.starter.hints.push(deeper[suite.id])
}
export function editorial(id: string) {
  const suite = suites.find((s) => s.id === id)
  const guide = guidance.get(id)
  if (!suite || !guide) return
  return { reason: guide.reason, follow: guide.follow, files: suite.reference }
}
export const practice = createRegistry(practiceEntries, modules, suites)
