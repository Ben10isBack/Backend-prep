export const http = {
  module: {
    id: '01',
    title: 'HTTP fundamentals',
    intro:
      'A repair workshop needs to know when its ticket service is ready. Start with a health check, decide which requests to accept, then let technicians filter their queue.',
    outcome:
      'Trace a request from its method and URL to the status, headers and body your Node.js handler sends back.',
  },
  lessons: [
    {
      id: '01.1',
      title: 'Your first HTTP response',
      minutes: 5,
      intro:
        'Before a technician opens the repair queue, a monitor sends GET /health. Node calls your handler with the incoming request (req) and a response (res) for you to fill in.',
      concept:
        'The status code tells the monitor whether the service is available. The Content-Type header tells it how to read the body. JSON.stringify turns a JavaScript object into text. Send that text with res.end() to finish the response.',
      context: 'GET /health HTTP/1.1\nHost: localhost:3000',
      task: 'Run the starter and inspect the 503 response. Make the monitor report success by returning 200, setting Content-Type to application/json and sending {"state":"ready"}. End the response once.',
      example: 'Try sending 200 with the old body. Which part of the response still fails?',
      hints: [
        'The status and the JSON state describe two different parts of the response. Both need to change.',
        'Set res.statusCode to 200 and change the state value from "starting" to "ready". Keep the header and JSON.stringify call.',
      ],
      insight:
        'The monitor now sees both a successful status and a machine-readable ready state. A successful status alone would have hidden a service that was still starting.',
      starter: `export default function handler(req, res) {
  res.statusCode = 503;
  res.setHeader("Content-Type", "application/json");

  const body = { state: "starting" };
  res.end(JSON.stringify(body));
}
`,
    },
    {
      id: '01.2',
      title: 'Methods, paths and status codes',
      minutes: 7,
      intro:
        'A technician mistypes the health URL. Another tool tries to POST an update to the correct URL. These mistakes need different responses so each caller can fix its request.',
      concept:
        'A route matches a path and a method. Use the pathname to ignore query strings. A 404 means the path is unknown. A 405 means the path exists but the method is unsupported. The Allow header lists the methods the caller can try.',
      context:
        'GET /health      → 200 ready\nPOST /health     → 405 · Allow: GET\nGET /missing     → 404',
      task: 'Fix both error branches. Return 404 for any other path. On /health allow only GET. Return 405 and the Allow: GET header for other methods. Keep the successful response working.',
      example:
        'Run both the missing-path and unsupported-method samples. Then try GET /health to check the success path.',
      hints: [
        'Check the path before the method. A return after res.end() stops a second branch from sending another response.',
        'Change the first writeHead to 404. Set res.setHeader("Allow", "GET") before calling writeHead(405) in the method branch.',
      ],
      insight:
        'Choosing the path first means even a POST to an unknown address gets 404. For a known path, the client can use Allow to retry with the right method.',
      starter: `export default function handler(req, res) {
  const path = new URL(req.url, "http://localhost").pathname;

  if (path !== "/health") return res.writeHead(400).end();

  if (req.method !== "GET") {
    // Tell the client which method is allowed.
    return res.writeHead(400).end();
  }

  res.end("ready");
}
`,
    },
    {
      id: '01.3',
      title: 'Reading query parameters',
      minutes: 6,
      intro:
        'The workshop wants to display a different queue for each type of equipment. A technician can ask for Desk fan by adding ?item=Desk%20fan to the tickets URL.',
      concept:
        'The path selects the endpoint. The query string carries options. URL.searchParams.get("item") decodes the value and returns null if the key is absent. A key with nothing after the equals sign has a real value, the empty string.',
      context:
        'GET /tickets?item=Desk%20fan → Desk fan\nGET /tickets                 → all\nGET /tickets?item=           → ""',
      task: 'Read item from the parsed URL. Return its decoded value as text with status 200. Use "all" only when the key is missing. Preserve an explicitly empty value.',
      example:
        'Compare a request without item to one ending in ?item=. Try the || fallback and see which check fails.',
      hints: [
        'Read the value with url.searchParams.get("item"). A logical OR also replaces empty strings.',
        'Use const item = url.searchParams.get("item") ?? "all". The nullish fallback keeps an empty string intact.',
      ],
      insight:
        'Parsing once preserves encoded characters and keeps absent and empty filters distinct. You have now handled the request method, path, query, response status, headers and body.',
      starter: `export default function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  const item = "all";
  res.end(item);
}
`,
    },
  ],
}
