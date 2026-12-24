import {describe,expect,it} from 'vitest'
import {gradeQuestion, type SyncGradedQuestion} from '../quiz-grading'
import {judge} from '../math-judge.js'
import bundle from '../../renderer/src/generated/content-bundle.json'

const questions = bundle.lessons.flatMap<unknown>(u=>u.questions) as (SyncGradedQuestion & {mathMode:string})[]
describe('数学教学包与原版题目结算',()=>{
 it('同济 82 节和预备 13 节可按题号定位',()=>{
  expect(bundle.lessons.length).toBe(95)
  expect(new Set(questions.map(q=>q.id)).size).toBe(333)
  expect(questions.filter(q=>q.mathMode==='paper')).toHaveLength(205)
 })
 it('所有数值题的等价分数或小数都通过实际记分入口',()=>{
  const list=questions.filter(q=>q.mathMode==='number')
  expect(list.length).toBeGreaterThanOrEqual(78)
  for(const q of list){
   if(q.type!=='fill') throw Error(q.id)
   const s=q.answer
   const alt=s.includes('/')?s.split('/').map(x=>String(BigInt(x)*2n)).join('/'):s.includes('.')?s+'0':s+'.0'
   expect(gradeQuestion(q,alt),q.id).toBe(true)
   expect(gradeQuestion(q,s==='99'?'98':'99'),q.id).toBe(false)
  }
 })
 it('区间与单选题的原答案均可通过',()=>{
  for(const q of questions) if(q.type==='choice'||(q.type==='fill'&&q.mathMode==='interval')) expect(gradeQuestion(q,q.answer),q.id).toBe(true)
 })
 it('输入格式异常不会作为判错信号传给成绩系统',()=>{
  const q={answer:'1',why:'',mistakes:{},hints:['']}
  for(const raw of ['1/0','0/0','sqrt(','','123a'])expect(judge(q,raw).kind).toBe('unknown')
  expect(judge({...q,interval:true,answer:'[0,2]'},'[0,1]U(1,2]').kind).toBe('right')
  expect(judge({...q,interval:true,answer:'[0,2]'},'[0,1)U(1,2]').kind).toBe('wrong')
 })
})
