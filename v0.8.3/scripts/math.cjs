const fs=require('node:fs'), assert=require('node:assert/strict')
const src='../src/renderer/src/math/'
const {units,bank,mode}=require(src+'sync.cjs'), walks=require(src+'walks.cjs')
const katex=require('katex'),{drills}=require(src+'drills.cjs')
const prep=require(src+'chapter.json').lessons
const items=[...bank,...drills.map(q=>({...q,sectionId:'p-'+q.lesson,prompt:q.question,answer:{value:q.answer},solution:[q.why],role:'预备练习',prep:true}))]
const chapters=[...units,...prep.map((u,i)=>({id:'p-'+u.id,c:0,chapter:'零基础补习',title:u.name,guide:u.lead,example:u.explain,tip:u.recap,more:u.more}))]
const lessons=chapters.map((u,i)=>{
 const walk=walks.get(u.id)
 if(u.c){
  assert(walk)
  for(const f of [walk.equation,walk.answer,...walk.steps.map(x=>x.formula)])katex.renderToString(f,{throwOnError:true,trust:false,strict:'ignore'})
 }
 const questions=items.filter(x=>x.sectionId===u.id).map(q=>{
  const m=q.prep?(q.interval?'interval':'number'):mode(q)
  return {id:q.id,type:m==='choice'?'choice':'fill',stem:q.prompt,mathMode:m,raw:q,
   ...(m==='choice'?{options:q.options.map(o=>o.text),answer:q.answer.index}:{answer:m==='paper'?'通过':q.answer.value}),explanation:q.solution.join('\n')}
 })
 assert(questions.length,u.id)
 return {...u,walk:walk||null,lang:'common',stage:0,order:i+1,tags:[u.chapter],required:[],crossRefs:[],compare:[],estMinutes:10,keywords:[u.title],body:u.guide,questions}
})
assert.equal(new Set(items.map(q=>q.id)).size,items.length)
assert.equal(lessons.flatMap(l=>l.questions).length,items.length)
const out='src/renderer/src/generated/'
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(out+'variants.json',JSON.stringify(require('./variants.cjs')(lessons)))
fs.writeFileSync(out+'content-bundle.json',JSON.stringify({version:1,builtAt:new Date().toISOString(),glossary:{version:1,note:'',terms:[]},errorLib:{},lessons,outline:[{lang:'common',stage:0,lessons:lessons.map(({id,title,tags,order})=>({id,title,tags,order,hasContent:true}))}],searchIndex:[]}))
console.log(units.length,'sections,',walks.size,'examples,',bank.length,'questions +',prep.length,'prep lessons,',drills.length,'drills')

