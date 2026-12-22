// Independent implementations for cross-runtime checks.
export const variants: Record<string, string> = {
  '02.1': `import * as store from "./tickets.js"
export default (r,s)=>{const t=store.lookup(+r.url.slice(9)); s.end(t?t.title:"missing")}`,
  '02.2': `export default (r,s,io)=>io.readFile(io.file,"utf8").then(text=>s.end(text))`,
  '02.3': `export default (r,s,io)=>io.lookup(r.url).then(t=>t?s.end(t.title):s.writeHead(404).end(),()=>s.writeHead(503).end())`,
  '03.1': `export default (app,rows)=>app.get("/tickets",(_,res)=>res.status(200).json([...rows]))`,
  '03.2': `export default (r,s,rows)=>{const n=+r.params.id;if(!(n>0&&Number.isInteger(n)))return s.status(400).end();const item=rows.find(x=>x.id===n);if(item)s.json(item);else s.status(404).end()}`,
  '03.3': `export default (r,s,rows)=>{const q=r.query,n=+(q.limit??10);if(!(Number.isInteger(n)&&n>0&&n<=10)||![undefined,"open","closed"].includes(q.status))return s.sendStatus(400);s.json(rows.filter(x=>!q.status||x.status===q.status).slice(0,n))}`,
  '03.4': `export default (r,s)=>{const b=r.body,recipient=typeof b.name==="string"&&b.name.trim();if(recipient&&b.boxes>0&&Number.isInteger(b.boxes))s.json({boxes:b.boxes,recipient});else s.sendStatus(400)}`,
  '04.1': `export default (app,store,api)=>{app.use(api.json({limit:1024}));app.post("/tickets",(r,s)=>{const item={status:"open",title:r.body.title,id:api.nextId()};store.push(item);s.status(201).set("Location","/tickets/"+item.id).json(item)})}`,
  '04.2': `export default (r,s,rows)=>{const t=rows.find(x=>x.id===+r.params.id);if(!t)return s.sendStatus(404);const {title}=r.body;if(Object.keys(r.body).length!==1||typeof title!=="string"||!title.trim())return s.status(400).end();Object.assign(t,{title});s.json(t)}`,
  '04.3': `export default (r,s,rows)=>{for(const [i,row] of rows.entries())if(row.id===+r.params.id){rows.splice(i,1);return s.sendStatus(204)}s.sendStatus(404)}`,
  '05.1': `export default (app,json)=>app.post("/tickets",(r,s,next)=>r.is("application/json")?next():s.status(415).end(),json({limit:1024}))`,
  '05.2': `export default (e,r,s,next)=>{const requestId=r.id;console.log(requestId,r.method,r.path,500);s.status(500).json({requestId,error:"internal"})}`,
  '05.3': `import test from "node:test";import a from "node:assert/strict";import {request as call} from "./client.js"
test("protected",async()=>{const path="/tickets/1",before=await call("GET",path);a.equal((await call("PATCH",path,{id:9,title:"Broken"})).status,400);a.deepStrictEqual(before.body,(await call("GET",path)).body)})`,
  '06.1': `export default (db,term)=>db.prepare("SELECT id,title,status FROM tickets WHERE ? = title ORDER BY id ASC").all(term)`,
  '06.2': `export default db=>{db.exec("CREATE TABLE tickets(id INTEGER PRIMARY KEY, equipment_id INTEGER NOT NULL, status TEXT NOT NULL CHECK(status='closed' OR status='open'), FOREIGN KEY(equipment_id) REFERENCES equipment(id))");return db.prepare("SELECT tickets.id,equipment.name FROM equipment JOIN tickets ON tickets.equipment_id=equipment.id ORDER BY tickets.id")}`,
  '06.3': `export default d=>({create:t=>d.prepare("INSERT INTO tickets(status,title) VALUES('open',?)").run(t),edit:(i,t)=>d.prepare("UPDATE tickets SET title=?2 WHERE id=?1").run(i,t),remove:i=>d.prepare("DELETE FROM tickets WHERE ?=id").run(i)})`,
  '07.1': `export default ({PAGE_LIMIT="10"})=>{const n=+PAGE_LIMIT;if(Number.isInteger(n)&&n>=1&&n<=100)return n;throw Error("Invalid PAGE_LIMIT")}`,
  '07.2': `export default (app,ping)=>{app.get("/health",(_,s)=>s.end("ok"));app.get("/ready",(_,s)=>ping().then(()=>s.end(),()=>s.status(503).end()))}`,
  '07.3': `export default (app,lookup)=>{app.get("/health",(_,s)=>s.end());app.get("/tickets/:key",(r,s)=>{const t=lookup(+r.params.key);return t?s.json(t):s.sendStatus(404)})}`,
  '08.1': `export default (r,s,rows)=>{const resolution=typeof r.body.resolution==="string"&&r.body.resolution.trim();if(!resolution)return s.sendStatus(400);const row=rows.find(t=>t.id===+r.params.id);if(!row)return s.sendStatus(404);if(row.status!=="open")return s.sendStatus(409);s.json(Object.assign(row,{resolution,status:"closed"}))}`,
  '08.2': `export default (db,key,text)=>db.prepare("UPDATE tickets SET resolution=?2,status='closed' WHERE status='open' AND id=?1").run(key,text).changes`,
  '08.3': `import test from "node:test";import a from "node:assert/strict";import {request as call,restart} from "./client.js"
test("retry",async()=>{const p="/tickets/"+(await call("POST","/tickets",{title:"Lamp"})).body.id;const close=resolution=>call("POST",p+"/close",{resolution});a.equal((await close("Belt")).status,200);await restart();const before=await call("GET",p);a.equal(before.body.status,"closed");a.equal((await close("Wire")).status,409);a.deepEqual((await call("GET",p)).body,before.body)})`,
}
