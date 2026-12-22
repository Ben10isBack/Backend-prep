import { check as c, request as r, define } from './spec.ts'
const member = { id: 4, site: 'north' }
const second = { id: 12, site: 'west' }
const account = { ...member, internal: 'repair desk' }

const enroll = (ref: string, reply: unknown, status: number, body: unknown) =>
  r({ ref }, status, body, { calls: [{ enroll: ref }], replies: [reply] })
define(
  'I02A.1',
  `export default async ({ref},{call})=>{
 try{
 const row=await call({enroll:ref})
 if(!row)return {status:409,body:null}
 return {status:201,body:{id:row.id,site:row.site}}
 }catch{return {status:503,body:null}}
}`,
  `export default (input,ctx)=>ctx.call({enroll:input.ref}).then(row=>row===null?{status:409,body:null}:{status:201,body:{site:row.site,id:row.id}},()=>({status:503,body:null}))`,
  [
    c('New account', 'Select only the two public fields.', enroll('desk', account, 201, member)),
    c('Unavailable enrollment', 'A null reply is a conflict.', enroll('closed', null, 409, null)),
    c(
      'Provider down',
      'Handle an unavailable service separately.',
      enroll('late', 'timeout', 503, null),
    ),
    c(
      'Another workshop',
      'Project the returned account without extra fields.',
      enroll('west', { ...second, internal: 'staff', role: 'lead' }, 201, second),
    ),
  ],
)
const verify = (
  attempt: string,
  reply: typeof member | null | 'timeout',
  issued: true | 'timeout' = true,
) => {
  const ok = typeof reply === 'object' && reply !== null
  const status = reply === 'timeout' || issued === 'timeout' ? 503 : ok ? 200 : 401
  return r({ attempt, id: 99 }, status, status === 200 && ok ? { id: reply.id } : null, {
    calls: ok ? [{ verify: attempt }, { issue: reply.id }] : [{ verify: attempt }],
    replies: ok ? [reply, issued] : [reply],
  })
}
define(
  'I02A.2',
  `export default async ({attempt},{call})=>{
 try{
 const account=await call({verify:attempt})
 if(account===null)return {status:401,body:null}
 await call({issue:account.id})
 return {status:200,body:{id:account.id}}
 }catch{return {status:503,body:null}}
}`,
  `export default async (i,ctx)=>{
 return ctx.call({verify:i.attempt}).then(a=>a?ctx.call({issue:a.id}).then(()=>({status:200,body:{id:a.id}})):{status:401,body:null}).catch(()=>({status:503,body:null}))
}`,
  [
    c(
      'Sign in',
      'Issue the verified account a session before returning its ID.',
      verify('desk', member),
    ),
    c('Not verified', 'Stop before session creation.', verify('denied', null)),
    c('No verifier', 'A verification outage returns 503.', verify('offline', 'timeout')),
    c(
      'No session service',
      'Do not claim success after a failed issue.',
      verify('queued', member, 'timeout'),
    ),
    c(
      'Different identity',
      'Use the verified identity for both issue and response.',
      verify('tablet', second),
    ),
  ],
)
const live = { ...member, expires: 30, revoked: false }
const lookup = (
  cookie: string | null,
  now: number,
  row: unknown,
  status = 401,
  body: unknown = null,
) =>
  r(
    { cookie, now, site: 'east' },
    status,
    body,
    cookie ? { calls: [{ lookup: cookie }], replies: [row] } : {},
  )
define(
  'I02A.3',
  `export default async ({cookie,now},{call})=>{
 const deny={status:401,body:null}
 if(!cookie)return deny
 try{
 const row=await call({lookup:cookie})
 if(!row||row.revoked||now>=row.expires)return deny
 return {status:200,body:{id:row.id,site:row.site}}
 }catch{return {status:503,body:null}}
}`,
  `export default async(i,ctx)=>{
 if(i.cookie)try{
 const s=await ctx.call({lookup:i.cookie})
 if(s && !s.revoked && s.expires>i.now)return {status:200,body:{site:s.site,id:s.id}}
 }catch{return {status:503,body:null}}
 return {status:401,body:null}
}`,
  [
    c(
      'Before expiration',
      'Read identity from the session only.',
      lookup('desk', 29, live, 200, member),
    ),
    c('Exact expiry', 'The expiry boundary is exclusive.', lookup('desk', 30, live)),
    c(
      'Revoked',
      'Revoked sessions are inactive even before expiry.',
      lookup('tablet', 10, { ...live, revoked: true }),
    ),
    c(
      'No cookie',
      'Avoid a lookup without an identifier.',
      lookup(null, 1, null),
      lookup('', 2, null),
    ),
    c('Unknown session', 'A null result is anonymous.', lookup('old', 1, null)),
    c(
      'Store offline',
      'Distinguish dependency failure from a missing record.',
      lookup('desk', 1, 'timeout', 503),
    ),
    c(
      'Another site',
      'Read the session site and clock from the right sources.',
      lookup('kiosk', 30, { ...second, revoked: false, expires: 90 }, 200, second),
      lookup('kiosk', 91, { ...second, revoked: false, expires: 90 }),
    ),
  ],
)
const start = (sid: string, id = 4) => r({ op: 'start', sid, id }, 201, null)
const logout = (sid: string) => r({ op: 'logout', sid }, 200, null)
const me = (sid: string, id?: number) =>
  r({ op: 'me', sid }, id === undefined ? 401 : 200, id === undefined ? null : { id })
define(
  'I02A.4',
  `export default ({op,sid,id},{state})=>{
 const sessions=state.sessions??=new Map()
 if(op==='start'){sessions.set(sid,id);return {status:201,body:null}}
 if(op==='logout'){sessions.delete(sid);return {status:200,body:null}}
 return sessions.has(sid)?{status:200,body:{id:sessions.get(sid)}}:{status:401,body:null}
}`,
  `export default (i,{state})=>{
 const rows=state.rows??=Object.create(null)
 if(i.op==='me')return Object.hasOwn(rows,i.sid)?{status:200,body:{id:rows[i.sid]}}:{status:401,body:null}
 if(i.op==='logout')delete rows[i.sid]
 else rows[i.sid]=i.id
 return {status:i.op==='start'?201:200,body:null}
}`,
  [
    c(
      'One terminal',
      'A signed-out terminal must no longer resolve an actor.',
      start('desk'),
      me('desk', 4),
      logout('desk'),
      me('desk'),
    ),
    c(
      'Two devices',
      'Keep the tablet active when the desk signs out.',
      start('desk'),
      start('tablet'),
      logout('desk'),
      me('desk'),
      me('tablet', 4),
    ),
    c(
      'Repeated logout',
      'Sign-out is safe to repeat.',
      logout('desk'),
      start('desk', 8),
      logout('desk'),
      logout('desk'),
      me('desk'),
    ),
    c(
      'Two identities',
      'Keep separate IDs for separate sessions.',
      start('a', 12),
      start('b', 7),
      me('a', 12),
      me('b', 7),
      me('c'),
    ),
    c(
      'New sign-in',
      'A later trusted start can establish a new identity.',
      start('desk', 0),
      me('desk', 0),
      logout('desk'),
      start('desk', 18),
      me('desk', 18),
    ),
  ],
)
