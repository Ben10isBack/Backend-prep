import type { Suite } from './registry.ts'
const guide: Record<string, string[]> = {
  '001': [
    'Exact fits',
    'Invalid size',
    'Default size',
    'Filter before sorting. A 4xx response must contain the specified error body.',
  ],
  '002': [
    'First page',
    'Resume inside a tie',
    'End of feed',
    'Compare both timestamp and ID. Exclude the cursor itself and newer inserts.',
  ],
  '003': [
    'Mixed requests',
    'Empty list',
    'Invalid book ID',
    'Do not consume an ID or write a record for any rejected request.',
  ],
  '004': [
    'Tied timestamps',
    'No sources',
    'Empty source',
    'Use O(number of sources) buffered values. The consumer can stop after any yield.',
  ],
  '005': [
    'Delete nested field',
    'Replace root',
    'Replace array',
    'Preserve unrelated keys. Use recursion only for object patches.',
  ],
  '006': [
    'Valid interval',
    'Equal endpoints',
    'Several invalid fields',
    'Do not coerce strings to numbers. Report all invalid fields once.',
  ],
  '007': [
    'Slow task and rejection',
    'No tasks',
    'Synchronous exception',
    'Pass functions to pool in the order shown by the starter. Do not process in fixed batches.',
  ],
  '008': [
    'Named route',
    'Unknown slug',
    'Article by slug',
    'Handle each path independently. Route matching stops on the first matching handler.',
  ],
  '009': [
    'Immediate probe',
    'Cooldown blocks traffic',
    'Concurrent probe requests',
    'Use the supplied timestamps. A completion only counts for an admitted request in the current generation.',
  ],
  '010': [
    'Split CRLF',
    'No chunks',
    'Malformed second line',
    'Do not parse partial chunks as records. A blank line still advances the line counter.',
  ],
  '011': [
    'Healthy download',
    'Unexpected HEAD bytes',
    'Missing GET length',
    'Throw if a required field is absent, even when the other fields are correct.',
  ],
  '012': [
    'Success',
    'Headers committed',
    'Missing resource',
    'Forward a rejected call once even if the response has already started.',
  ],
  '013': [
    'Out of order',
    'Empty batch',
    'One rejection',
    'Start each occurrence exactly once. Output length must equal input length.',
  ],
  '014': [
    'Swap intervals',
    'Overlap untouched booking',
    'No changes',
    'A rejected batch must preserve the full original order and every original time.',
  ],
  '015': [
    'Healthy policy',
    'Lookalike host',
    'Preflight calls handler',
    'Test both status and side effects, including requests without an origin.',
  ],
  '016': [
    'Repeated author',
    'No comments',
    'Missing avatar',
    'The lookup budget equals the distinct author count, including failed lookups.',
  ],
  '017': [
    'Move under sibling',
    'Cycle through descendant',
    'Move to root',
    'Validate before changing state. A failed audit must leave the tree unchanged.',
  ],
  '018': [
    'Late success',
    'Empty receipt',
    'Failed save',
    'Wait for every save, including failures. Count each row once.',
  ],
  '019': [
    'Healthy service',
    'Incorrect total',
    'Foreign nested record',
    'Check list metadata, detail contents and exports both before and after revocation.',
  ],
  '020': [
    'Competing edits',
    'No writes',
    'Older version',
    'A rejected write must not increment the version or change the name.',
  ],
  '021': [
    'Read and write',
    'Blocked POST',
    'HEAD and DELETE',
    'Report one status per request. Never append a rejected method to writes.',
  ],
  '022': [
    'Repeated author',
    'Empty page',
    'Deleted author',
    'Perform one post read. Skip the author call on an empty page.',
  ],
  '023': [
    'Reuse valid ID',
    'Missing ID',
    'Empty ID',
    'Do not normalize, trim or coerce invalid IDs. Generate the replacement once.',
  ],
  '024': [
    'Tight budget',
    'Expiry and eviction',
    'Replacements',
    'Times and TTL use the same unit. Reads update recency but never extend TTL.',
  ],
  '025': [
    'Healthy roster',
    'Partial commit',
    'Duplicate in batch',
    'Use independent seeded rosters. Assert the stored sequence even after failure.',
  ],
  '026': [
    'Media parameters',
    'Missing header',
    'JSON',
    'Call at most one parser. A missing type invokes neither.',
  ],
  '027': [
    'Grant expires',
    'Wrong issuer',
    'Different workspace',
    'Track grants separately by user. A denied grant cannot replace an existing one.',
  ],
  '028': [
    'Restart and replay',
    'No operations',
    'Different owners',
    'Treat the pair as the identity. Reopening storage must retain the original ID.',
  ],
  '029': [
    'One-unit lease',
    'Two-unit lease',
    'Three-unit lease',
    'At exact expiry an old worker loses its claim. Never publish twice.',
  ],
  '030': [
    'Nearest deny',
    'Inherited allow',
    'Nearest allow',
    'Resolve conflicts only within the nearest nonempty level.',
  ],
  '031': [
    'Active notebooks',
    'Repeated archive',
    'Unknown ID',
    'A timestamp of zero is valid. Count pages even when the notebook is hidden.',
  ],
  '032': [
    'Simultaneous reads',
    'No keys',
    'Retry after failure',
    'Use a fresh promise once the previous call settles. Unrelated keys can load together.',
  ],
  '033': [
    'Repeated thread',
    'Empty feed',
    'Already read',
    'Read the feed once. A thread with any unread message contributes exactly one.',
  ],
  '034': [
    'Replay after restart',
    'Changed quantity',
    'Last unit',
    'Check buyer, key and quantity before stock. A failed order cannot leave a stored key.',
  ],
  '035': [
    'Two translations',
    'Product edit',
    'Workspace isolation',
    'A product edit must preserve unrelated products and other workspaces.',
  ],
  '036': [
    'Empty draft text',
    'Different owner',
    'Unknown draft',
    'Preserve empty text for the owner. Missing and inaccessible drafts have the same public response.',
  ],
  '037': [
    'Cancel before due',
    'Empty queue',
    'Repeated tick',
    'Each scheduled job has one stable ID. A sent job cannot be cancelled.',
  ],
  '038': [
    'Repeated logout',
    'No logout',
    'Unknown session',
    'Tokens are opaque strings. Keep every other session for the same account.',
  ],
  '039': [
    'Zero delta',
    'Out-of-order deltas',
    'Duplicate version',
    'Pending versions belong in the durable checkpoint. Apply each delta once.',
  ],
  '040': [
    'Two tenants',
    'No work',
    'Tenant rejoins',
    'Preserve insertion order within each tenant. Dispatch exactly one job per poll.',
  ],
  '041': [
    'Cached false',
    'At expiry',
    'No entry',
    'Evaluate expiry before returning the value. A present null can be a hit.',
  ],
  '042': [
    'Optional timeout',
    'At deadline',
    'Required timeout',
    'Use one shared deadline. Preserve the input positions of optional panels.',
  ],
  '043': [
    'Ready',
    'Metrics down',
    'Metrics timeout',
    'The readiness status depends on storage while degradation reflects both services.',
  ],
  '044': [
    'User limit first',
    'Tenant saturation',
    'Overlapping limits',
    'Check both limits before recording a request. Rejecting a request consumes no quota.',
  ],
  '045': [
    'Deadline boundary',
    'No time left',
    'Permanent error',
    'Do not start an attempt at the deadline. Never retry a permanent failure.',
  ],
  '046': ['Found', 'Missing', 'Timeout', 'Only a successful lookup may expose provider detail.'],
  '047': [
    'Weighted load',
    'No nodes',
    'Tie by ID',
    'Filter unavailable replicas first. Compare unrounded ratios.',
  ],
  '048': [
    'Nested object',
    'Empty object',
    'Nested array',
    'Keep both copies independent from one another and the source at every level.',
  ],
  '049': [
    'Compensate',
    'Successful enrollment',
    'Retry during enrollment',
    'Use the same key for a retried operation. Ignore callbacks for a completed step.',
  ],
  '050': [
    'Ignore volatile field',
    'Missing versus null',
    'Array order',
    'Compare exact paths. For arrays, index 2 precedes index 10.',
  ],
}
export function describe(s: Suite) {
  const text = guide[s.id]
  if (!text) return
  const p = s.starter
  p.constraints = p.constraints.filter(
    (c) => !c.startsWith('Use the argument order') && !c.startsWith('Return the indicated value'),
  )
  p.constraints.push(text[3])
  const match = Object.values(p.files)[0].match(
    /export (?:default )?(?:async )?function (\w+\([^)]*\))/,
  )
  if (match) p.constraints.unshift('Keep the exported signature ' + match[1] + '.')
  const samples = s.cases.filter((c) => c.sample)
  p.examples.forEach((ex, i) => {
    if (s.id !== '001') ex.input = 'Fixture arguments · ' + ex.input
    ex.label = samples[i].label = text[i]
  })
}
