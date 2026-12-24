import {computed,ref,watch,nextTick} from 'vue'
import {defineStore} from 'pinia'
import {useRouter} from 'vue-router'
import {useContentStore} from '../stores/content'
import {useProgressStore} from '../stores/progress'
import {usePracticeStore} from '../stores/practice'
import {useStudy,type Task} from './study'
import {useQuizStore} from '../stores/quiz'
import {usePetStore} from '../stores/pet'
import {useReviewRunner} from '../lib/review-practice'
import {toast} from '../components/base/toast'
import {shuffled} from '../../../shared/quiz-paper'
import './math.css'
import 'katex/dist/katex.min.css'
import katex from 'katex'
export function tex(s:string){
 try{return katex.renderToString(s,{throwOnError:true,strict:'ignore',trust:false,maxSize:40,maxExpand:1000})}
 catch{return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
}
export interface MathQuestion {
 id:string; type:'fill'|'choice'; mathMode:'paper'|'number'|'interval'|'choice'; answer:string|number
 stem:string; options:string[]; raw:{role:string;sectionId:string;tex?:string;hints:string[];solution:string[];options:Array<{text:string;why?:string}>;mistakes?:Record<string,string>;interval?:boolean}
}
interface MathUnit {
 id:string; c:number; chapter:string; title:string; guide:string; example:string; tip:string; more?:string; optional?:boolean
 questions:MathQuestion[]; walk:{equation:string;answer:string;prompt:string;steps:{formula:string;note:string}[]}|null
}
export const useBook=defineStore('math',()=>{
 const router=useRouter(),content=useContentStore(), p=useProgressStore(),quiz=useQuizStore(),pet=usePetStore(),history=usePracticeStore()
 const runner=useReviewRunner(),study=useStudy()
 const assignment=ref<Task|null>(null)
 const taskSession=ref(0)
 function train(t:Task){
   study.refresh()
   if(t.day>study.today)return
   const q=lookup.get(t.target)
   if(q){
    launch([q],'random')
    taskSession.value=quiz.session?.sessionId||0
    assignment.value=t
   }else{
    enterArena('transfer')
    assignment.value=t
   }
 }
 const units=content.bundle.lessons as unknown as MathUnit[]
 const byId=new Map(units.map(u=>[u.id,u]))
 const chapters=units.filter((u,i)=>!i||units[i-1].c!==u.c)
 const all=units.flatMap(u=>u.questions.map(q=>({...q,key:u.id+':'+q.id,section:u.id})))
 const lookup=new Map(all.map(q=>[q.key,q]))
 const exams=all.filter(q=>q.raw.role==='试卷题')
 const active=ref(byId.get(localStorage.getItem('reading')||'')?.id||'1.1')
 const unit=computed(()=>byId.get(active.value)!)
 const chapter=ref(unit.value.c),teacher=ref(localStorage.getItem('teacher')||'')
 const tab=ref('read'),search=ref(''),reviewSize=ref(5)
 const stars=computed(()=>units.filter(u=>p.favoriteSet.has(u.id)))
 const wrong=computed(()=>quiz.wrongbook.filter(e=>!e.removed&&!e.cleared&&lookup.has(e.key)).map(e=>lookup.get(e.key)))
 const arenaCount=computed(()=>quiz.wrongbook.filter(e=>!e.removed&&!e.cleared&&e.qid.startsWith('arena-')).length)
 const arenaEntry=ref('chapter'),arenaSeq=ref(0)
 function enterArena(target:'chapter'|'section'|'wrong'|'transfer'='chapter'){
  if(tab.value==='arena' && target==='chapter' && router.currentRoute.value.path==='/learn')return
  if(target!=='transfer')assignment.value=null
  arenaEntry.value=target;arenaSeq.value++;go('arena')
 }
 const learned=computed(()=>units.filter(u=>u.c&&p.learnedSet.has(u.id)).length)
 const practiced=computed(()=>new Set(history.history.flatMap(s=>s.items.map(it=>it.key))))
 const norm=(s:string)=>s.normalize('NFKC').replace(/[\s§]/g,'').toLowerCase()
 const indexText=units.map(u=>{
  const sections=Object.values<any>((u as any).versions||{})
  return norm([u.chapter,u.title,u.id,u.guide,u.tip,...sections.flatMap(v=>[v.intro,v.tip,...v.concept.flatMap((c:any)=>[c.heading,c.text]),v.walk.prompt,...v.walk.steps.map((s:any)=>s.note)])].join('|'))
 })
 const visible=computed(()=>{
   const term=norm(search.value)
   return units.filter((u,i)=>term?indexText[i].includes(term):u.c===chapter.value)
 })
 watch(teacher,v=>localStorage.setItem('teacher',v))
 function go(dest='read'){
  study.refresh()
  tab.value=dest
  if(router.currentRoute.value.path!=='/learn')void router.push('/learn')
  nextTick(()=>document.querySelector('main.content')?.scrollTo(0,0))
 }
 function open(id:string,dest='read'){
  if(!byId.has(id))return
  active.value=id; chapter.value=unit.value.c; search.value='';localStorage.setItem('reading',id)
  go(dest)
 }
 function launch(list:any[],mode:'lesson'|'search'|'wrong'|'random'='lesson'){
  if(!list.length)return
  quiz.startQuiz(mode,mode==='lesson'?active.value:'__'+mode+'__',list,list.map(q=>q.key||q.raw.sectionId+':'+q.id))
 }
 async function review(){
  const n=await runner.start(reviewSize.value)
  if(n<1)toast(n===0?'先在课末点一次「学完本节」，就能从学过的章节抽题。':'进度正在读取，请稍候。','info')
 }
 function random(){launch(shuffled(all.filter(q=>q.raw.sectionId===active.value)),'lesson')}
 void quiz.loadWrongbook();void pet.init();void history.load()
 return {assignment,taskSession,train,arenaCount,arenaEntry,arenaSeq,enterArena,units,byId,lookup,exams,chapters,active,unit,chapter,teacher,tab,search,reviewSize,stars,wrong,learned,practiced,visible,go,open,launch,review,random}
})

