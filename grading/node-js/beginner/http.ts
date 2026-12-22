import type { Files } from '../../../packages/contracts/index.ts'
export type Step = { url: string; method: string }
export type Expected = {
  status: number
  allow?: string
  json?: boolean
  body?: string | { state: string }
}
export type Scenario = {
  label: string
  steps: Step[]
  expected: Expected[]
  rule: string
  sample: boolean
}
type Suite = { reference: Files; alternative: Files; cases: Scenario[] }
function request(
  method: string,
  url: string,
  expected: Expected,
  rule: string,
  sample = true,
): Scenario {
  return { label: method + ' ' + url, steps: [{ method, url }], expected: [expected], rule, sample }
}
const file = (code: string) => ({ 'handler.js': code })
const ready = { status: 200, json: true, body: { state: 'ready' } }
const ok = { status: 200, body: 'ready' }
const blocked = { status: 405, allow: 'GET' }
export const suites: Record<string, Suite> = {
  '01.1': {
    reference: file(`export default function handler(req,res){
    res.statusCode=200;
    res.setHeader("Content-Type","application/json");
    res.end(JSON.stringify({state:"ready"}));
  }`),
    alternative: file(`export default (request,response)=>{
    response.writeHead(200, {"content-type":"application/json; charset=utf-8"});
    response.end('{"state":"ready"}');
  }`),
    cases: [
      request('GET', '/health', ready, 'A ready service returns 200 with JSON.'),
      request(
        'GET',
        '/health?probe=1',
        ready,
        'A monitoring query should leave the response unchanged.',
      ),
      {
        label: 'Repeat health checks',
        steps: [
          { url: '/health', method: 'GET' },
          { url: '/health', method: 'GET' },
        ],
        expected: [ready, ready],
        rule: 'Each request needs its own complete response.',
        sample: false,
      },
    ],
  },
  '01.2': {
    reference: file(`export default function handler(req,res){
    const path=new URL(req.url,"http://localhost").pathname
    if(path!=="/health")return res.writeHead(404).end()
    if(req.method!=="GET"){
     res.setHeader("Allow","GET")
     return res.writeHead(405).end()
    }
    res.end("ready")
  }`),
    alternative: file(`export default (r,s)=>{
    if(r.url.split("?")[0]!=="/health")s.writeHead(404).end()
    else if(r.method==="GET")s.end("ready")
    else s.writeHead(405,{Allow:"GET"}).end()
  }`),
    cases: [
      request('GET', '/missing', { status: 404 }, 'An unknown path needs 404.'),
      request('POST', '/health', blocked, 'Use 405 with Allow set to GET.'),
      request('GET', '/health', ok, 'Keep GET /health working.'),
      request('GET', '/health?check=1', ok, 'Match the pathname without the query.', false),
      request('DELETE', '/health', blocked, 'Reject every unsupported method.', false),
      request('POST', '/unknown', { status: 404 }, 'Resolve the path before the method.', false),
    ],
  },
  '01.3': {
    reference: file(`export default function handler(req,res){
   const url=new URL(req.url,"http://localhost")
   res.end(url.searchParams.get("item")??"all")
  }`),
    alternative: file(`export default (incoming,outgoing)=>{
    const value=new URL(incoming.url,"http://workshop").searchParams.get("item")
    outgoing.end(value===null?"all":value)
  }`),
    cases: [
      request(
        'GET',
        '/tickets?item=Desk%20fan',
        { status: 200, body: 'Desk fan' },
        'Decode spaces in the filter.',
      ),
      request(
        'GET',
        '/tickets',
        { status: 200, body: 'all' },
        'Use the default when the key is absent.',
      ),
      request(
        'GET',
        '/tickets?item=',
        { status: 200, body: '' },
        'An empty item must remain empty.',
      ),
      request(
        'GET',
        '/tickets?item=A%2BB',
        { status: 200, body: 'A+B' },
        'Decode punctuation only once.',
        false,
      ),
      request(
        'GET',
        '/tickets?limit=3&item=Power+drill',
        { status: 200, body: 'Power drill' },
        'Read item even after another parameter.',
        false,
      ),
      request(
        'GET',
        '/tickets?page=2',
        { status: 200, body: 'all' },
        'Other query keys do not supply an item.',
        false,
      ),
    ],
  },
}
