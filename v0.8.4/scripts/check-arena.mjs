import fs from 'node:fs'
import assert from 'node:assert/strict'
import Arena from '../src/renderer/src/math/arena/model.js'
const b=JSON.parse(fs.readFileSync(new URL('../src/renderer/src/math/arena/bank.data',import.meta.url)))
const rows=b.questions,topics=rows.filter(x=>!x.course)
assert.equal(b.catalog.length,82)
assert.equal(new Set(rows.map(x=>x.key)).size,rows.length)
assert.equal(new Set(rows.map(x=>x.id)).size,rows.length)
for(const q of rows){
  const label=q.id
  const m=b.meta[label]
  assert(q.hints.every(Boolean)&&q.solution.every(Boolean)&&q.skillId&&q.key.startsWith(q.sectionId+':'),label)
  if(!q.course)assert(m.work&&m.method&&m.label,label)
  assert(!/katex-error|<script|<iframe|onload=|onclick=/i.test(JSON.stringify(m)),label)
  if(q.options){
    assert.equal(q.options.length,4,label)
    assert(q.options.every(x=>x.why&&x.text),label)
    assert.equal(new Set(q.options.map(x=>x.text)).size,4,label)
    for(const i of q.options.keys())assert.equal(Arena.grade(q,i),i===q.answer.index,label)
    assert.equal(Arena.grade(q,null),undefined,label)
    assert.equal(Arena.grade(q,q.answer.index),true,label)
  }else{
    const v=q.answer.value
    assert.equal(Arena.grade(q,v),true,label)
    assert.equal(Arena.grade(q,Arena.grade(q,'0')?'1':'0'),false,label)
    for(const s of ['0/0','', '3/0','x'])assert.equal(Arena.grade(q,s),undefined,label)
  }
}
for(const c of b.catalog){
  const group=rows.filter(q=>q.sectionId===c.id)
  assert(group.filter(x=>!x.course).length>=5,c.id)
  for(const source of ['mixed','course','topic']){
    const pool=group.filter(x=>Arena.matches(x,source))
    for(const n of [1,5,20]){
      const paper=Arena.deal(pool,n,a=>[...a].reverse())
      assert.equal(new Set(paper.map(x=>x.id)).size,Math.min(n,pool.length))
      assert(paper.every(x=>pool.includes(x)))
    }
  }
}
console.log('判分和组卷通过',rows.length,'题',topics.length,'专题题',new Set(topics.map(x=>x.skillId)).size,'专题',b.catalog.length,'节')
for(const group of [rows,...b.catalog.map(c=>rows.filter(q=>q.sectionId===c.id))]){
 for(const source of ['mixed','topic','course']){
  const pool=group.filter(q=>Arena.matches(q,source))
  for(const n of [1,2,5,10,20])for(const ratio of [20,40,50,80]){
   const paper=Arena.plan(pool,n,source,ratio,a=>[...a].reverse())
   assert.equal(new Set(paper.map(q=>q.id)).size,Math.min(n,pool.length))
   assert(paper.every(q=>pool.includes(q)))
   if(source==='mixed')assert.equal(paper.filter(q=>q.course).length,Arena.splitMix(pool,n,ratio).course)
  }
 }
}
for(const q of topics.filter(q=>q.role==='母题')){
 const qs=topics.filter(x=>x.skillId===q.skillId)
 assert.deepEqual(Arena.plan(qs,5,'topic',50,a=>[...a].reverse()).map(x=>x.role),['母题','基础题','专题','专题','易错题'])
}
console.log('三种模式、库存不足、全部分层专题通过')
