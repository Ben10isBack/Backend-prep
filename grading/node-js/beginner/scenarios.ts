import { units } from '../../../content/node-js/beginner/catalog.ts'
import { workshop } from '../../../content/node-js/beginner/workshop.ts'
import { suites } from './http.ts'
import { archivedCases, type Scenario as Base } from './cases.ts'
import { variants } from './alternatives.ts'
export type Scenario = Base & { sample: boolean; rule: string }
export const profile = (id: string) =>
  id === '03.4' ? 24 : (Number(id.split('.')[0]) - 1) * 3 + Number(id.split('.')[1]) - 1
const delivery = {
  'handler.js': `export default function delivery(req,res){
  const {name,boxes}=req.body;
  if(typeof name!=="string"||!name.trim()||!Number.isInteger(boxes)||boxes<1)return res.sendStatus(400)
  res.json({recipient:name.trim(),boxes})
}`,
}
export const solutions = units.map(({ id }) => {
  if (suites[id]) return suites[id]
  const reference = id === '03.4' ? delivery : workshop.find((l) => l.id === id)!.reference
  const alternative = { ...reference, [Object.keys(reference)[0]]: variants[id] }
  return { reference, alternative }
})
export const scenarios: Scenario[][] = units.map(({ id, mistake }) => {
  if (suites[id]) return suites[id].cases
  const list = archivedCases[profile(id)]
  return list.map((item, i) => ({ ...item, sample: i < Math.min(3, list.length), rule: mistake }))
})
