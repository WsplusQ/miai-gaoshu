import content from './content.json'
import {makeFollowup} from '../followup'
import type { MathQuestion } from '../state'
import type { Candidate } from './route.mjs'

const prefix='1.1:glm-v1-c01-func-domain-'
export const square=prefix+'m',mixed=prefix+'b',last=prefix+'t2'
export const queues={
 zero:['N01','N02','N03','N04',mixed,'N05',square,'N06','N07','N08',last],
 familiar:[mixed,square,'N06','N07','N08',last]
}
export type Track=keyof typeof queues
export const titles:Record<string,string>={
 N01:'一个输入，几个输出？', N02:'把负数代进去',N03:'根号的边界',N04:'分母的禁区',
 [mixed]:'把两个条件合起来',N05:'别漏掉负数', [square]:'反推复合函数的定义域',
 N06:'先算里面，再算外面',N07:'给整体换个名字',N08:'换元后，范围也要带上',[last]:'挑战 · 求复合函数的值域'
}
const intros:Record<string,string>={
 N01:'两个按钮可以卖同一种饮料。按同一个按钮，能不能随机掉出不同的饮料呢？',
 N02:'把自变量换成负数时，先把整个负数放在括号里。',
 N03:'在实数范围内开平方，先看根号里能取哪些值。',
 N04:'分子可以是零。分母呢？',
 [mixed]:'你要给出一个范围，让根号和分式同时有意义。',
 N05:'两个不同的数也可能有相同的平方。想想数轴上它们的位置。',
 [square]:'先看送进 f 的是什么，再反过来找出允许的 x。',
 N06:'把两个函数想成两台机器。第一台的输出会成为第二台的输入。',
 N07:'左边看起来有点复杂？试着把括号里的整块表达式记作 t。',
 N08:'给根式换名字时，原来能取哪些值，换完也只能取那些值。',
 [last]:'把上面三步串起来。先标范围，反解出 x，然后把函数连续用两次。'
}
const methods:Record<string,string>={N03:'root-nonnegative',N04:'denominator-nonzero',N05:'square-inequality',[mixed]:'intersect-root-fraction',[square]:'domain-square',[last]:'compose-range'}
export const cardIndex:Record<string,number>={N01:0,N03:1,N04:1,[mixed]:1,N07:2,N08:2,[last]:2}
export const cards=content.cards
export type Problem={
 id:string; title:string;intro:string;stem:string;options:{text:string;why:string}[]
 answer:number|string; steps:string[];hint:string;pet:string;paper:boolean;method:string
}
export function buildCourse(list:MathQuestion[],seed:number){
 const bank:Record<string,Problem>={}
 for(const q of content.qs){
  bank[q.id]={...q,paper:false,title:titles[q.id],intro:intros[q.id],method:methods[q.id]||q.skill}
 }
 for(const q of list){
  const id='1.1:'+q.id
  if(![mixed,square,last].includes(id))continue
  const paper=id===last
  bank[id]={id,title:titles[id],intro:intros[id],method:methods[id],paper,
   stem:paper?'已知 f(√x − 1) = x + 2，x ≥ 0。取 f 的定义域为 √x − 1 的全部取值，求 f ∘ f 的值域。':q.stem,
   answer:q.answer,options:paper?[]:q.options.map(text=>({text,why:q.raw.options.find(o=>o.text===text)?.why||''})),
   hint:q.raw.hints[0],pet:q.raw.hints[1]||intros[id],steps:paper?[...q.raw.solution,'函数在该区间连续，且从最小值 11 起单调递增、没有上界，因此每个不小于 11 的数都能取到。']:q.raw.solution}
  if(paper)continue
  const extra=makeFollowup(id,[],seed)!
  bank[extra.id]={id:extra.id,title:'换个条件再试试',intro:'沿用刚才的思路，看看这次能不能独立解出来。',stem:extra.prompt,options:extra.options,answer:extra.answer,steps:[extra.derivation,extra.transfer],hint:q.raw.hints[0],pet:intros[id],method:methods[id],paper:false}
 }
 return bank
}
export function candidates(bank:Record<string,Problem>,queue:string[]):Candidate[]{
 return Object.values(bank).map(q=>({id:q.id,method:q.method,topic:'1.1',stem:q.stem,
  equivalenceId:q.id.startsWith('followup:')?q.method+'-'+q.id.split(':').at(-1):q.id,
  kind:queue.includes(q.id)?'main':'extra',assessment:q.paper?'paper':'auto'}))
}
export function mistake(id:string,pick:number){
 if(id===square&&pick===1||id==='N05'&&pick===1)return 'negative-solution'
 if(id===mixed&&pick===0||id==='N04'&&pick===0)return 'denominator-zero'
 if(id===mixed&&pick===2||id==='N03'&&pick===2)return 'root-endpoint'
 return 'other'
}
