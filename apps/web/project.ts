import { standalone } from './standalone.ts'
import type { Lesson, Files } from '../../packages/contracts/index.ts'

export const capstones = ['08', 'I08', 'A07']
export function carry(lesson: Lesson, current: Files, previous: Files[]) {
  const next = { ...current }
  const imported: string[] = []
  for (const files of previous) {
    for (const [name, code] of Object.entries(files)) {
      if (
        name !== 'handler.js' &&
        Object.hasOwn(lesson.files, name) &&
        current[name] === lesson.files[name] &&
        code !== current[name]
      ) {
        next[name] = code
        imported.push(name)
      }
    }
  }
  return { next, imported }
}

// Each block is a POSIX tar header or a file padded to a 512-byte boundary.
export function archive(files: Files) {
  const encoder = new TextEncoder()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  for (const [name, text] of Object.entries(files)) {
    if (
      !/^[a-zA-Z0-9._-]+(\/[a-zA-Z0-9._-]+)?$/.test(name) ||
      name.includes('..') ||
      name.length > 99
    )
      throw Error('Invalid project file')
    const bytes = encoder.encode(text)
    const header = new Uint8Array(512)
    const put = (at: number, s: string) => header.set(encoder.encode(s), at)
    const octal = (n: number, width: number) => n.toString(8).padStart(width - 1, '0') + '\0'
    put(0, name)
    put(100, octal(420, 8))
    put(108, octal(0, 8))
    put(116, octal(0, 8))
    put(124, octal(bytes.length, 12))
    put(136, octal(0, 12))
    put(148, '        ')
    put(156, '0')
    put(257, 'ustar')
    put(263, '00')
    put(
      148,
      octal(
        header.reduce((a, b) => a + b, 0),
        7,
      ) + ' ',
    )
    chunks.push(header, bytes, new Uint8Array((512 - (bytes.length % 512)) % 512))
  }
  chunks.push(new Uint8Array(1024))
  return new Blob(chunks, { type: 'application/x-tar' })
}
export function projectFiles(items: Lesson[], drafts: Files[]) {
  const id = items[0]?.moduleId
  if (
    items.length !== 3 ||
    drafts.length !== 3 ||
    items.some((l, i) => l.id !== id + '.' + (i + 1))
  )
    throw Error('Incomplete capstone')
  const files = standalone(id)
  items.forEach((lesson, i) => {
    for (const name of Object.keys(lesson.files)) {
      const source = drafts[i]?.[name]
      if (typeof source !== 'string') throw Error('Missing saved file')
      files[lesson.id + '/' + name] = source
    }
  })
  return files
}
export function replayFiles(items: Lesson[], drafts: Files[]) {
  const files: Files = {}
  const manifest = items.map(({ id, revision, files: source }, i) => {
    for (const name of Object.keys(source)) files[id + '/' + name] = drafts[i][name]
    return { id, revision, names: Object.keys(source) }
  })
  files['README.md'] = [
    '# ByteTrail · ' + items[0].moduleId,
    '',
    'This archive contains your latest passing submissions. Each lesson keeps its own files. The HTTP, database and provider fixtures come from ByteTrail.',
    '',
    'Start ByteTrail locally with npm start in the original project. Extract this archive, then run node replay.mjs in the extracted directory using the same Node version. This sends each saved exercise to the local ByteTrail sandbox on port 5173. No progress is changed.',
    '',
    ...items.map(
      (l) => '## ' + l.id + ' · ' + l.title + '\n\n' + l.task + '\n\n' + l.insight + '\n',
    ),
  ].join('\n')
  files['replay.mjs'] = `import {readFile} from 'node:fs/promises'
const lessons = ${JSON.stringify(manifest)}
for (const {id, revision, names} of lessons) {
 const files = {}
 for (const name of names) files[name] = await readFile(new URL('./'+id+'/'+name,import.meta.url),'utf8')
 const res = await fetch('http://127.0.0.1:5173/api/attempt',{
  method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({id,revision,files,mode:'submit',sample:0})
 })
 const result=await res.json()
 console.log(id,result.message)
 if (!result.passed) {
  process.exitCode=1
  for(const r of result.results??[]) if(!r.ok) console.log(r.label,r.detail)
 }
}
`
  return files
}
