// 从已经验收的离线包中仅提取静态数据。不要在常规构建时自动覆盖已发布的题目。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const target=path.resolve(__dirname,'../src/renderer/src/math/arena/bank.data')
const file=process.argv[2]
assert(file,'请指定已验收的联调预览.html 或精修预览.html')
const raw=fs.readFileSync(file,'utf8').match(/const bank=(.+)\r?\n/)
assert(raw,'找不到题包')
const {sets,course,extra,blocked,meta,cards,catalog,titles}=JSON.parse(raw[1])
const {units,bank,mode}=require('../src/renderer/src/math/sync.cjs')
const questions=[...sets.flat(),...extra,...course].filter(q=>!blocked.includes(q.id))
const ids=new Set(),keys=new Set(),byId=new Map(bank.map(q=>[q.id,q]))
assert.deepEqual(catalog.map(x=>x.id),units.map(x=>x.id))
for(const q of questions){
 assert(/^[A-Za-z0-9_.-]+$/.test(q.id)&&!ids.has(q.id)&&meta[q.id],q.id)
 assert(catalog.some(x=>x.id===q.sectionId)&&q.hints?.length&&q.solution?.length,q.id)
 ids.add(q.id)
 if(q.course){
  const old=byId.get(q.id.slice(7))
  assert(old&&old.sectionId===q.sectionId&&mode(old)!=='paper'&&old.prompt===q.prompt,q.id+' 与课程不符')
  assert.deepEqual(q.answer,old.answer,q.id)
  if(q.options)assert.deepEqual(q.options.map(o=>o.text),old.options.map(o=>o.text))
 }
 const key=q.sectionId+':'+(q.course?q.id.slice(7):'arena-'+q.id)
 assert(!keys.has(key));keys.add(key)
 q.key=key
}
assert.equal(new Set(questions.map(x=>x.sectionId)).size,units.length)
const payload={questions,meta,cards,catalog,titles}
if(fs.existsSync(target)){
 const old=JSON.parse(fs.readFileSync(target,'utf8'))
 const map=new Map(questions.map(q=>[q.id,q]))
 for(const q of old.questions){
  const next=map.get(q.id)
  assert(next&&q.key===next.key&&q.prompt===next.prompt,q.id+' 不得删除或替换已发布题面，避免错题本引用失效')
 }
}
fs.writeFileSync(target,JSON.stringify(payload))
console.log(questions.length+' 道题，'+catalog.length+' 节')

