export const observations: Record<string, string> = {
  'I01.1':
    'The demo sends just the ID. Compare both versions and identify which fields remain private.',
  'I01.2':
    'Inspect the numeric sort before pagination. Which entries are strictly beyond the cursor?',
  'I01.3':
    'Read the quoted ETag for the current version. What value would a successful edit advertise?',
  'I01D.1': 'The demo lists linking rows. Which column connects those rows to the part name?',
  'I01D.2':
    'Inspect the joined rows before grouping. Find the null job ID and predict which count will include it.',
  'I01D.3':
    'These are individual open job costs. Combine matching IDs by hand before applying the minimum.',
  'I01D.4':
    'The demo compares related lookup counts only. Add the original page query to each number for total round trips.',
  'I02.6':
    'The demo performs reads only. Compare the submitted version with the stored one. Predict how each successful write would change the next response.',
  'I02.1': 'Inspect the original columns and rows. What default should each old job receive?',
  'I02.2':
    'Compare before with siteOnly. A site index can narrow the search while still requiring a temporary sort. Add the sort keys to the index and run again.',
  'I02.3':
    'The demo only reads stock. Compare the initial quantity with what a duplicate movement should leave.',
  'I02.4': 'Observe the lease ID, including zero. Where would you release it if a query failed?',
  'I02.5':
    'Compare the received and declared counts. What other checks must happen before replacement?',
  'I02A.1':
    'This preview constructs the enrollment message without calling the identity service. Compare it with the provider reply in the input.',
  'I02A.2':
    'Watch the verification flag and the provider call list. The demo stops before issuing a session.',
  'I02A.3':
    'A present cookie only tells you that a value arrived. Compare the clock with the expiry in the simulated reply.',
  'I02A.4':
    'Follow the device labels and step numbers. Predict which session IDs remain after each request.',
  'I03.1':
    'Compare the trusted actor scope with the requested site. Which value should constrain reads?',
  'I03.2': 'The demo checks assignment only. Find a case where the site or role also matters.',
  'I03.3':
    'Inspect the two identifiers. What minimal fields would let you reconstruct the decision?',
  'I04.1': 'Check the Vary header. Which origins should also receive the credentials header?',
  'I04.2': 'The flag checks for a string. Would an empty string pass that test?',
  'I04.3':
    'This counter combines every site and window. Which requests should start a separate count?',
  'I04.4':
    'Matching types are only one condition. Would two identical unsupported types pass this comparison?',
  'I05.1':
    'The demo makes one call and maps rejection to null. Count the remaining retry opportunities.',
  'I05.2':
    'Check whether the receipt exists. The demo never saves one, so repeated lookups still miss.',
  'I05.3':
    'Look at the previous version. Which update would you save to prevent an older event replacing it?',
  'I06.1': 'This is the expiry time for a fresh fetch. Compare it with expiry after a cache hit.',
  'I06.2':
    'Inspect the attempt and clock. Calculate the next due time before changing the handler.',
  'I06.3':
    'Compare the unique IDs with their original positions. Where must duplicate values reappear?',
  'I07.1': 'These are raw durations. Sort them numerically and locate the nearest rank.',
  'I07.2':
    'Inspect sample volume first. Is there enough evidence to evaluate the other thresholds?',
  'I07.3': 'Find the incoming trace. Where should it appear when the dependency fails?',
  'I08.1': 'The demo reads the stock table. Which new outbox record should accompany a deduction?',
  'I08.2': 'Read the outbox flags. Identify which key still requires a provider call.',
  'I08.3':
    'The demo only reads inventory. No delivery is attempted. Trace how much stock should remain after a timeout and retry.',
  'A00.1':
    'The demo lists eligible IDs once. Compare that list with the number of incoming requests.',
  'A00.2': 'The preview uses every budgeted server. Can you meet the target with fewer?',
  'A00.3': 'Compare the cold-cache and perfect-hit bounds. The answer must stay within them.',
  'A00.4':
    'The output contains primary slot numbers. Translate each to a machine, then find the next machine.',
  'A00.5':
    'The demo shows total arrivals and one second of capacity. What does it miss about the timing of a burst?',
  'A00.6':
    'Negative headroom indicates insufficient capacity. Negative slack indicates a missed deadline. Which other constraints remain?',
  'A01.1':
    'Each value estimates busy slots for one traffic class. Sum them before applying headroom.',
  'A01.2':
    'Inspect the first chunk. The demo has made no writes yet. What should follow a false write reply?',
  'A01.3': 'These jobs exceed one turn. Which smaller neighbors can share a turn?',
  'A02.1': 'Compare the input field names between versions. Which value needs a unit conversion?',
  'A02.2': 'This number includes serialization time. Subtract the reserve before choosing a route.',
  'A02.3': 'The sequence difference measures distance. Is every required event still retained?',
  'A03.1':
    'A positive lag means the replica is behind the minimum. Check health before comparing latency.',
  'A03.2':
    'The numbers are clockwise distances in input order. Locate the nearest token and identify its zone.',
  'A03.3': 'Only the starting quote is read. Compare its token with each incoming writer.',
  'A04.1': 'The demo reads the initial balance. Which event IDs should contribute exactly once?',
  'A04.2':
    'Read each site and sequence in arrival order. Which entries must wait for a gap to close?',
  'A04.3': 'This demo stops after reservation. Compare a definite refusal with an uncertain reply.',
  'A05.1': 'Compare the initial capacity with cost. Which later requests should share a balance?',
  'A05.2':
    'Follow each carrier’s clock. Identify the earliest possible probe after consecutive timeouts.',
  'A05.3': 'This is the time left for restoration. Which backups also meet the history limit?',
  'A06.1':
    'This fraction covers the short window alone. Compare with the long window before paging.',
  'A06.2': 'Count running pods. Which replacements could start without violating the budget?',
  'A06.3':
    'The demo counts raw logs. How many remain after filtering and deduplicating per service?',
  'A07.1': 'This query shows the last stored sequence per region. Which new commands could append?',
  'A07.2': 'Inspect regional rows in order. Exclude sent rows before applying the batch limit.',
  'A07.3':
    'This read-only view shows both regional queues. Follow one region and identify its oldest pending entry.',
}
