import {ref,computed,watch,onScopeDispose} from 'vue'
import {defineStore} from 'pinia'
import table from '../generated/variants.json'
import {toast} from '../components/base/toast'

type Link={keys:string[];related?:boolean}
const links:Record<string,Link>=table
export const tags=['考试重点','暂时没懂','我的理解','老师补充']
export type Note={id:string;unit:string;tag:string;quote:string;body:string;voice:string;at:number}
type Skill={at:number;state:'solo'|'help'|'read'|'wrong';paper?:boolean}
export type Task={origin:string;target:string;day:number;related:boolean}
type Store={marks:Record<string,Skill>;notes:Note[];tasks:Record<string,Task>;seen:Record<string,number>;missed:Record<string,number>}
const storage='miai.calculus.study.v1'
export function day(now=new Date()){
 return Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000
}
function load():Store {
 const empty:Store={marks:{},notes:[],tasks:{},seen:{},missed:{}}
 try{return {...empty,...JSON.parse(localStorage.getItem(storage)||'{}')}}catch{
  toast('学习地图和批注读取失败，请检查本机存储。','error')
  return empty
 }
}
export const useStudy=defineStore('study',()=>{
 const data=ref<Store>(load())
 const today=ref(day())
 const refresh=()=>{today.value=day()}
 const timer=setInterval(refresh,30000)
 window.addEventListener('focus',refresh)
 onScopeDispose(()=>{clearInterval(timer);window.removeEventListener('focus',refresh)})
 watch(data,()=>{try{localStorage.setItem(storage,JSON.stringify(data.value))}
 catch{toast('本机存储空间不足，本次批注或进度未能保存。','error')}},{deep:true})
 const tasks=computed(()=>Object.values(data.value.tasks).sort((a,b)=>a.day-b.day))
 const due=computed(()=>tasks.value.filter(t=>t.day<=today.value))
 function result(key:string,ok:boolean,help:boolean,redo=false,origin='',paper=false){
  const d=data.value, unit=key.split(':')[0]
  if(!links[key])return
  refresh()
  const now=today.value
  d.marks[unit]={state:!ok?'wrong':help?'help':'solo',at:now,paper}
  d.seen[key]=(d.seen[key]||0)+1
  if(!ok){
   d.missed[key]=now
   delete d.tasks[key]
  }
  if(origin&&d.tasks[origin]?.target===key){
   if(ok&&!help)delete d.tasks[origin]
   else d.tasks[origin].day=now+1
  }
  if(redo&&ok&&!help){
   const link=links[key]
   // Prefer a new problem, avoiding assignments already due for this unit.
   const assigned=new Set(tasks.value.map(t=>t.target))
   const rank=(t:string)=>(assigned.has(t)?10000:0)+(d.seen[t]||0)
   const target=link.keys.slice().sort((a,b)=>rank(a)-rank(b))[0]
   if(target)d.tasks[key]={origin:key,target,day:(d.missed[key]??now)+1,related:!!link.related}
   delete d.missed[key]
  }
 }
 function understood(id:string){
  const marks=data.value.marks
  if(!marks[id])marks[id]={state:'read',at:day()}
 }
 return {data,today,tasks,due,result,understood,refresh}
})
