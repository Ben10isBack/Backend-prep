// Each entry connects the mental model, a concrete experiment and a common mistake.
export const notes: Record<string, [string, string, string]> = {
  '01.1': [
    'A client connects to a host and port. A path tells the service what it wants. Node calls your handler with req and res. The status reports success or failure, Content-Type describes the bytes, and res.end sends the final bytes. JSON.stringify converts an object to text.',
    'Run GET /health. Change only 503 to 200 and run again. Compare the status with the JSON body.',
    'Sending an object directly to res.end or changing only the status leaves a broken response.',
  ],
  '01.2': [
    'A route combines a method with a path. GET reads a resource. POST usually sends new data. A URL can include a query after ?. Use pathname to identify the route before checking the method.',
    'Try POST /health, then GET /missing. Which caller can fix the request just by changing the method?',
    'Sending a response does not exit a JavaScript function. Return after an early response to avoid sending twice.',
  ],
  '01.3': [
    'The path picks the endpoint. Query parameters change how it responds. URL.searchParams decodes values. A missing key yields null while an explicit empty value yields an empty string.',
    'Run the three sample URLs. Compare the output for ?item= with the output when item is absent.',
    'A logical OR fallback replaces an empty string too. Decoding a second time can corrupt literal plus signs.',
  ],
  '02.1': [
    'A process is a running copy of the program. Here npm start launches server.js, which imports your handler. Each file is a module. A named export uses braces when imported, while a default export uses a single local name.',
    'Switch to tickets.js and inspect its exports. Fix the import first, then compare requests for ticket 1 and 83.',
    'A relative path starts at the importing file. Include ./ and the extension. An installed package uses its package name.',
  ],
  '02.2': [
    'The event loop lets Node resume handlers when work is ready. A synchronous read makes other requests wait. The supplied file reader returns a promise. Await pauses just this handler until it has text to send.',
    'Run the synchronous starter, then try an awaited read of the supplied file. Compare the response and the asynchronous read check.',
    'Sending a promise before it resolves gives the response the wrong value. The file here is a controlled fixture.',
  ],
  '02.3': [
    'A lookup promise may resolve to a row, resolve with no row, or reject. A try block with await routes a rejection to catch. Only the unavailable dependency should produce 503.',
    'Run the outage sequence. Its second request looks up ticket 1 so you can check recovery.',
    'Using one status for every failure makes a temporary outage look like a permanently missing ticket.',
  ],
  '03.1': [
    'Express is a routing layer over Node HTTP. app.get registers a method, path and callback. Express supplies req and res later when a request matches. res.json encodes the value and sets its media type.',
    'Try GET /tickets with a populated store and then an empty one. A list client should be able to iterate over both.',
    'Wrapping the array in an object changes the public contract. Registering POST leaves GET unmatched.',
  ],
  '03.2': [
    'In /tickets/:id the colon marks a path parameter. Express extracts the segment into req.params.id as text. Convert and validate it before comparing it with numeric IDs.',
    'Compare /tickets/1 with /tickets/83 and /tickets/abc. A missing row and an invalid ID need different replies.',
    'Number("1.5") is numeric but is not an integer. parseInt can silently discard part of a malformed value.',
  ],
  '03.3': [
    'Query options arrive in req.query as strings. A filter narrows the set of matches. A limit caps its length. Applying these operations in the right order matters for a busy dashboard.',
    'Run the closed queue with limit=1. The first ticket is open, so the answer should be Lamp.',
    'Validate supplied values before filtering. An unknown status should produce a client error, not an empty success.',
  ],
  '03.4': [
    'A request body carries data for the operation. Content-Type tells the server how to read it. Here express.json has already parsed the bytes into req.body. Validate types and ranges before using that object.',
    'Compare Ada’s delivery with the blank-name form. Try returning the untrimmed value and inspect the difference.',
    'Number("2") silently accepts a string. A numeric field must already be a number.',
  ],
  '04.1': [
    'CRUD means create, read, update and delete. POST creates a resource in a collection. The server chooses its ID. A 201 response can include a Location header pointing to the new resource.',
    'Follow POST with GET /tickets/4. The caller supplied id 99. Which ID did the server actually assign?',
    'Returning a new object without pushing it into tickets makes it disappear on the next request.',
  ],
  '04.2': [
    'PATCH changes selected properties on an existing record. First check that the ticket exists and validate the entire set of requested keys. Only then mutate the row.',
    'Send the protected-ID request. Check the follow-up GET to see whether the title changed even though the server rejected the edit.',
    'Object.assign copies every supplied key. Copying before validation can leave a rejected change in memory.',
  ],
  '04.3': [
    'DELETE removes a resource. An idempotent operation has the same lasting effect if repeated. The first delete can return 204 and a retry 404 while the stored result stays the same.',
    'Delete the first ticket twice. The final GET should still contain Lamp and Iron.',
    'findIndex returns -1 for a missing row. splice(-1, 1) would remove an unrelated ticket.',
  ],
  '05.1': [
    'Middleware runs in registration order. Each function either finishes the response or calls next. A media-type check can reject the wrong format before the JSON parser enforces syntax and size.',
    'Send plain text and then malformed JSON. The first should stop at the media-type guard. The parser handles the second.',
    'Calling next after sending 415 allows later middleware to write anyway.',
  ],
  '05.2': [
    'Express passes errors to a four-argument middleware function. A correlation ID ties the public failure to an internal log entry. Keep the client message predictable even when the dependency error changes.',
    'Compare two request IDs. Look for the same ID in the log and JSON response.',
    'Omitting the fourth parameter makes Express treat the function as ordinary middleware. Logging the full error can expose private details.',
  ],
  '05.3': [
    'A regression test catches an old failure if it returns. Arrange a known starting row, act by sending a rejected change and assert the stored state. The client helper returns { status, body }.',
    'Run the test against the healthy and faulty services. Both return 400, yet only one preserves the original title.',
    'Checking status alone misses a write. Compare objects structurally, since two separate requests produce different object references.',
  ],
  '06.1': [
    'A table stores rows with named columns. SELECT chooses columns, FROM chooses a table and WHERE filters rows. ORDER BY makes results predictable. A ? is a slot for a bound value. all returns every matching row.',
    'Search for Fan, then try the title containing an apostrophe. Check that both Fan records are returned in ID order.',
    'Quoting the placeholder turns it into literal text. Building the SQL by joining strings also breaks names containing punctuation.',
  ],
  '06.2': [
    'A primary key uniquely identifies a row. A foreign key links a ticket to an existing machine. CHECK restricts the allowed states. JOIN combines matching rows from the two tables.',
    'Run the equipment lookup. A ticket for machine 2 should yield Lathe once. Then check whether a missing machine ID is rejected.',
    'A join on a condition that is always true pairs each ticket with every machine.',
  ],
  '06.3': [
    'A repository groups database operations behind named methods. INSERT creates, UPDATE edits and DELETE removes. run executes a write and returns metadata. Closing and reopening the database tests whether changes survived.',
    'Try the update and reopen sequence. Read the ticket after the connection has been replaced.',
    'Binding the ID before the title changes which rows match. An omitted WHERE risks updating the whole table.',
  ],
  '07.1': [
    'Configuration lets the same service run with different settings. The supplied env object contains text values. Check the configuration once at startup before requests rely on it.',
    'Test 25, a missing value and zero. Only the missing value gets the default.',
    'A truthy fallback can silently accept invalid inputs. Validate the converted integer and both boundaries.',
  ],
  '07.2': [
    'A platform checks liveness to decide whether a process is responding. Readiness helps it decide whether to route traffic. Await the supplied dependency probe so its failure changes only readiness.',
    'Run the storage outage and compare /health with /ready in the same sequence.',
    'Forgetting await lets the response finish before a rejected promise can be handled.',
  ],
  '07.3': [
    'A deployment replaces running code. A smoke test is a short check of a critical user path after that change. Read the diff with the old line marked minus and the new line marked plus.',
    'Run the restart sequence. A green health check can coexist with a broken ticket lookup.',
    'Fixing the plural path alone leaves the callback reading the wrong parameter name.',
  ],
  '08.1': [
    'A state transition changes a resource only when its current state permits the operation. An already closed repair is a conflict, so return 409 and keep the original work intact.',
    'Send Belt, then Wire for the same ticket. The final GET should show only the first repair.',
    'Changing the resolution before checking the current state overwrites earlier work even when the retry receives 409.',
  ],
  '08.2': [
    'A conditional UPDATE evaluates its condition and changes the matching row in one statement. The affected row count distinguishes success from a missing or already closed ticket.',
    'Try closing, reopening the database and closing again. The second statement should change zero rows.',
    'Filtering by ID alone allows a retry to overwrite the first resolution. Bind values in SQL placeholder order.',
  ],
  '08.3': [
    'A client can lose a response after a successful write. A workflow test repeats the operation after a restart and reads the stored value. The faulty fixture returns the right status while changing that value.',
    'Run both service versions. Use request(method, path, data) and await restart() before retrying the close.',
    'A 409 assertion alone misses corrupted data. Read the ticket resource itself after the retry.',
  ],
}
