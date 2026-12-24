<script setup lang="ts">
import {computed,ref,watch,nextTick} from 'vue'
import {useBook} from '../state'
import {useStudy} from '../study'
import LessonText from '../LessonText.vue'
import MiMascot from '../../components/base/MiMascot.vue'
import {judge} from '../../../../shared/math-judge.js'
import {recommend} from './route.mjs'
import {titles,queues,mistake,candidates,buildCourse,cardIndex,cards,type Track} from './course'

const b=useBook(),study=useStudy(),key='miai.calculus.guide.1.1.v1'
const status:Record<string,string>={'independent-pass':'独立通过','retry-pass':'重试通过','hint-pass':'提示后通过','paper-pass':'纸笔自评',deferred:'待巩固'}
type Row={outcome:string;wrongCount:number;hintsUsed:number;error:string;errorCount:number;paper:boolean}
const blank=()=>({pick:-1,text:'',hint:false,wrong:0,error:'other',streak:0,feedback:'',outcome:'',reveal:false,explain:false,answerShown:false})
function create(track:Track){
 return {track,seed:Date.now(),id:'',extra:'',history:{} as Record<string,Row>,rejected:[] as string[],main:blank(),side:blank(),sideFor:'',done:false}
}
const storageFailed=ref(false)
function read(){
 try{
  const v=JSON.parse(localStorage.getItem(key)||'null') as ReturnType<typeof create>|null
  if(v&&(v.track==='zero'||v.track==='familiar')&&v.history&&v.main&&v.side&&Array.isArray(v.rejected)&&
    Number.isSafeInteger(v.seed)&&(v.done||queues[v.track].includes(v.id))&&
    (!v.extra||Object.hasOwn(buildCourse(b.unit.questions,v.seed),v.extra)))return v
 }catch{storageFailed.value=true}
 return null
}
const saved=read(),st=ref(saved||create('zero')),mode=ref(saved?(saved.done?'summary':'resume'):'menu'),note=ref('')
const queue=computed(()=>queues[st.value.track])
const bank=computed(()=>buildCourse(b.unit.questions,st.value.seed))
const q=computed(()=>bank.value[st.value.extra||st.value.id])
const a=computed(()=>st.value.extra?st.value.side:st.value.main)
const card=computed(()=>cards[cardIndex[q.value?.id]])
const assigned=computed(()=>study.tasks.map(t=>t.target))
const stats=computed(()=>queue.value.filter(id=>st.value.history[id]))
const count=(type:string)=>stats.value.filter(id=>st.value.history[id].outcome===type).length
const currentIndex=computed(()=>queue.value.indexOf(st.value.id))
const boundary=computed(()=>queue.value.indexOf('N06'))
const section=computed(()=>currentIndex.value<boundary.value?'定义域':'复合与换元')
const row=():Row=>({outcome:a.value.outcome||(a.value.feedback?'wrong':'unattempted'),wrongCount:a.value.wrong,hintsUsed:Number(a.value.hint),error:a.value.error,errorCount:a.value.streak,paper:q.value.paper})
function suggest(action:'attempt'|'next'|'start'){
 const v=st.value
 return recommend({track:v.track,currentId:action==='start'?null:v.id,
  attempt:action==='attempt'?row():action==='next'?{outcome:'deferred'}:undefined,
  candidates:candidates(bank.value,queue.value),mainQueue:queue.value,history:v.history,
  assignedTargets:assigned.value,rejectedTargets:v.rejected})
}
const advice=computed(()=>{
 if(!q.value||st.value.extra||a.value.outcome==='deferred'||!a.value.feedback&&!a.value.outcome)return null
 const r=suggest('attempt')
 return r.action==='recommend-extra'&&r.targetId?bank.value[r.targetId]:null
})
const reviewStep=computed(()=>stats.value.find(id=>st.value.history[id].outcome==='deferred')||stats.value.find(id=>st.value.history[id].outcome!=='independent-pass'))
const progress=computed(()=>stats.value.length)
const invalid=ref('')
function top(){
 invalid.value=''
 nextTick(()=>document.querySelector('main.content')?.scrollTo(0,0))
}
function save(){
 if(!st.value.id&&!st.value.done)return
 try{localStorage.setItem(key,JSON.stringify(st.value))}catch{storageFailed.value=true}
}
watch(st,save,{deep:true,flush:'post'})
function open(id:string|null){
 if(!id){st.value.done=true;mode.value='summary'}
 else {st.value.id=id;st.value.main=blank();mode.value='play'}
 top()
}
function start(track:Track){
 if(assigned.value.includes(queues[track][0])){note.value='第一题已安排巩固，先到复习里完成它吧。';return}
 st.value=create(track)
 note.value=''
 const first=suggest('start')
 if(!first.targetId){note.value='第一题已安排巩固，先到复习里完成它吧。';mode.value='menu';return}
 open(first.targetId)
}
function resume(){
 if(st.value.done){note.value='';mode.value='summary';top();return}
 if(st.value.history[st.value.id]){note.value='';advance();return}
 if(assigned.value.includes(st.value.id)){note.value='这道题已安排巩固，先到复习里完成它吧。';return}
 if(assigned.value.includes(st.value.extra))st.value.extra=''
 mode.value='play';top()
}
function advance(){
 if(st.value.extra){returnExtra();return}
 const v=st.value
 if(!a.value.outcome)return
 v.history[v.id]=row()
 const next=suggest('next')
 if(next.action==='stop'||next.status==='unavailable'){
   note.value='暂时找不到下一步，可以回到课堂或重选路线。'
   mode.value='summary';top();return
 }
 if(next.status==='blocked'){
   note.value='下一道题已留给巩固练习，完成后可以回来继续。'
   mode.value='summary';top();return
 }
 const split=next.targetId==='N06'
 open(next.targetId)
 if(split)mode.value='summary'
}
function requestExtra(){
 if(!advice.value)return
 st.value.extra=advice.value.id
 st.value.side=blank();st.value.sideFor=st.value.id
 top()
}
function returnExtra(){
 const v=st.value
 if(a.value.outcome)v.history[v.extra]=row()
 else v.rejected.push(v.extra)
 v.extra=''
 top()
}
function reject(){
 if(advice.value)st.value.rejected.push(advice.value.id)
}
function hint(){if(!a.value.outcome)a.value.hint=true}
function explain(){
 a.value.explain=!a.value.explain
 if(a.value.explain&&!a.value.outcome){a.value.hint=true;nextTick(()=>document.querySelector('.alternative')?.scrollIntoView({block:'nearest'}))}
}
function select(i:number){
 if(a.value.outcome)return
 a.value.pick=i;invalid.value=''
}
function submit(){
 const x=a.value,item=q.value
 if(x.outcome||item.paper)return
 let ok=false
 if(item.options.length){
  if(x.pick<0)return
  ok=x.pick===item.answer
 }else{
  const result=judge({answer:String(item.answer),mistakes:{},hints:[item.hint],why:'正确'},x.text)
  if(result.kind==='unknown'){invalid.value=result.text;return}
  ok=result.kind==='right'
 }
 invalid.value=''
 if(ok){x.outcome=x.hint?'hint-pass':x.wrong?'retry-pass':'independent-pass';x.feedback='';x.reveal=true}
 else{
  const error=mistake(item.id,x.pick)
  x.wrong++;x.streak=error===x.error?x.streak+1:1;x.error=error
  const tip=error==='negative-solution'?'试试 x = −1。它的平方满足条件吗？':error==='denominator-zero'?'让分母等于 0 的那个数，需要从答案中去掉。':error==='root-endpoint'?'边界上的根号等于 0。这个值有意义吗？':item.options[x.pick]?.why.replace(/^错[：:]/,'')||item.pet
  x.feedback=x.streak===1?tip:(item.options[x.pick]?.why.replace(/^错[：:]/,'')||item.hint)
  if(x.streak>=2&&!advice.value)x.hint=true
  x.pick=-1;x.text=''
 }
 nextTick(()=>document.querySelector('.path-result')?.scrollIntoView({block:'nearest'}))
}
function defer(){a.value.outcome='deferred';a.value.reveal=true}
function paper(pass:boolean){a.value.outcome=pass?'paper-pass':'deferred'}
</script>
<template>
<article class="cal book path-lesson">
 <div class="flex between trail"><button class="soft" @click="b.go('read')">‹ 回到课堂</button><strong>§1.1　映射与函数</strong><button @click="b.go('practice')">自由练习 ↗</button></div>
 <p v-if="storageFailed" class="bad">本机没有保存进度，本次可以继续。</p>
 <section v-if="mode==='menu'||mode==='resume'" class="sheet intro">
  <div class="flex between"><div><small>跟着大肥鱼学 · 第一课</small><h1>哪些数能放进函数？</h1></div><MiMascot pose="guide" size="m"/></div>
  <p>第一段先学会找定义域。能说清哪些数需要排除，就可以停下来。第二段再学复合与换元。</p>
  <div v-if="mode==='resume'" class="cue">
   <strong>{{st.track==='zero'?'从基础开始':'我会一些'}} · {{section}}</strong><p>已走完 {{progress}} 步，上次停在「{{q.title}}」。</p>
   <button id="path-resume" class="primary" @click="resume">接着学 →</button>
   <button @click="mode='menu';note='开始新路线将替换当前陪学进度。'">换条路线</button>
  </div>
  <template v-else>
   <button class="road" id="path-zero" @click="start('zero')"><b>从基础开始　→</b><small>第一段 7 步 · 从一个输入能有几个输出开始</small></button>
   <button class="road" id="path-familiar" @click="start('familiar')"><b>我会一些　→</b><small>第一段 2 步 · 先试两道原题，卡住再补基础</small></button>
   <button v-if="st.id" @click="note='';resume()">{{st.done?'查看上次小结':'保留原进度，继续上次学习'}}</button>
  </template>
  <p v-if="note">{{note}}</p><button v-if="note.includes('已安排')" class="soft" @click="b.go('review')">去复习</button>
 </section>
 <section v-else-if="mode==='summary'" class="sheet intro" id="path-summary">
  <small>大肥鱼的课堂小结 · {{st.track==='zero'?'从基础开始':'我会一些'}}</small>
  <h1>{{st.done?'这段课走完啦':note?'先在这里停一停':'学到这里，先歇一会儿'}}</h1>
  <p>{{count('independent-pass')?'这次有 '+count('independent-pass')+' 道题是你自己一次做对的。':reviewStep?'先练一个小动作就好。回看「'+titles[reviewStep]+'」，试着说说第一步。':'今天先停在这里吧。'}}</p>
  <div v-if="!count('independent-pass')&&reviewStep" class="fish-note flex"><MiMascot pose="think" size="s"/><LessonText :text="bank[reviewStep].intro"/></div>
  <div class="totals"><div v-for="(label,k) in status" :key="k"><strong>{{count(k)}}</strong><small>{{label}}</small></div></div>
  <p v-if="note">{{note}}</p>
  <div v-for="id in stats" :key="id" class="flex between summary-row"><span>{{titles[id]}}</span><small>{{status[st.history[id].outcome]}}</small></div>
  <div class="flex wrap actions">
   <button v-if="!st.done&&!note" id="path-continue" class="primary" @click="resume">第二段 · 复合与换元 →</button>
   <button v-if="note.includes('巩固')" class="primary" @click="b.go('review')">去复习</button>
   <button v-if="st.done" class="primary" @click="b.go('practice')">去同步练习 →</button>
   <button class="soft" @click="b.go('read')">回课堂</button>
   <button @click="mode='menu';note='开始新路线将替换当前陪学进度。';top()">重选路线</button>
  </div>
 </section>
 <template v-else-if="q">
  <section class="sheet" :data-guide="q.id">
   <div class="flex between"><strong>{{st.extra?'补一小步':section}}</strong><small>第 {{currentIndex+1}} / {{queue.length}} 步</small></div>
   <div class="path-steps" aria-hidden="true"><i v-for="(id,i) of queue" :key="id" :class="{past:i<currentIndex,here:i===currentIndex}"/></div>
   <h1>{{q.title}}</h1>
   <div class="fish-note flex"><MiMascot :pose="a.feedback?'think':'guide'" size="s"/><div><b>大肥鱼</b><br><LessonText :text="a.outcome?(a.outcome==='deferred'?'先看看第一步怎么想，下次再独立试试。':q.paper?'纸笔自评已记下。':'做到了！回想一下刚才最关键的一步。'):a.hint?q.pet:q.intro"/></div></div>
   <p class="lead"><LessonText :text="q.stem"/></p>
   <template v-if="q.paper">
    <textarea rows="3" v-model="a.text" placeholder="先在纸上做，也可以在这里记下换元和范围。" :readonly="a.reveal"/>
    <button v-if="!a.reveal" id="paper-see" class="primary" @click="a.reveal=true">核对推导</button>
   </template>
   <template v-else>
    <button v-for="(opt,i) of q.options" :key="i" class="option" :data-answer="i" :aria-pressed="a.pick===i" :class="{chosen:a.pick===i,correct:a.reveal&&i===q.answer}" :disabled="!!a.outcome" @click="select(i)"><b>{{'ABCD'[i]}}</b>　<LessonText :text="opt.text"/></button>
    <input v-if="!q.options.length" id="path-number" v-model="a.text" :readonly="!!a.outcome" @input="invalid=''" @keydown.enter.prevent="submit" placeholder="写下计算结果，可用整数、小数或分数" aria-label="计算结果"/>
    <p v-if="invalid" class="bad">{{invalid}}</p>
   </template>
   <div class="flex wrap actions" v-if="!a.outcome&&!a.reveal">
    <button v-if="!q.paper" class="primary" id="path-check" :disabled="q.options.length?a.pick<0:!a.text.trim()" @click="submit">{{a.wrong?'再试一次':'核对'}}</button>
    <button class="soft" v-if="!a.hint" id="path-hint" @click="hint">给点提示</button>
    <button v-if="card" id="path-more" @click="explain">{{a.explain?'收起来':'换个讲法'}}</button>
    <button v-if="!q.paper" id="path-skip" @click="defer">先看步骤</button>
   </div>
   <div class="path-result" aria-live="polite">
    <p class="cue" v-if="a.hint&&!a.reveal"><LessonText :text="q.hint"/></p>
    <div v-if="a.feedback&&!a.outcome" class="need"><strong>再想一想　</strong><LessonText :text="a.feedback"/></div>
    <div v-if="advice" class="cue">
     <strong>{{a.outcome?'想独立试一道新题吗？':'先退一步，试试「'+advice.title+'」？'}}</strong>
     <div class="flex wrap actions"><button class="primary" id="path-extra" @click="requestExtra">{{a.outcome?'换一道验证':'补这一步'}}</button><button id="path-decline" @click="reject">这次不用</button></div>
    </div>
    <section v-if="a.explain&&card&&!a.reveal" class="alternative">
     <h3>换个角度想</h3><p><LessonText :text="card.explain"/></p><p><LessonText :text="card.example"/></p>
     <strong>试着说一说</strong><p><LessonText :text="card.ask"/></p><button class="soft" @click="a.answerShown=!a.answerShown">{{a.answerShown?'收起答案':'核对想法'}}</button><p v-if="a.answerShown"><LessonText :text="card.answer"/></p>
    </section>
    <template v-if="a.reveal">
     <h3 :class="{good:a.outcome&&a.outcome!=='deferred'}">{{status[a.outcome]||'对照纸上的过程'}}</h3>
     <p v-for="(line,i) of q.steps" :key="i">{{i+1}}.　<LessonText :text="line"/></p>
     <div v-if="q.paper&&!a.outcome" class="flex wrap"><button class="primary" id="paper-ok" @click="paper(true)">自评通过</button><button class="soft" @click="paper(false)">还需巩固</button></div>
    </template>
   </div>
   <small v-if="!st.extra&&st.sideFor===st.id&&st.side.outcome" class="back-note"> 刚才的补充练习 · {{status[st.side.outcome]}}，主课进度保持不变</small>
   <div class="flex wrap actions">
    <button v-if="st.extra" id="path-return" class="primary" @click="returnExtra">回到刚才那题</button>
    <button v-else-if="a.outcome" id="path-next" class="primary" @click="advance">{{currentIndex===boundary-1||currentIndex===queue.length-1?'看小结':'下一步 →'}}</button>
    <button @click="b.go('read')">先停在这里</button>
   </div>
  </section>
 </template>
 <small>陪学进度自动保存在本机。同步练习、错题本、白饭和课堂掌握记录保持独立。</small>
</article>
</template>
<style scoped>
.path-lesson button.primary,#path-summary button.primary{background:var(--mi-blue-ink);color:var(--mi-bg)}
.path-lesson button.primary:disabled{color:var(--mi-text-3);background:var(--mi-bg-glass);border-color:var(--mi-border);opacity:1}
.path-lesson button.primary:hover:not(:disabled){filter:brightness(.93)}
.path-lesson .option.chosen:disabled{opacity:1}
.path-lesson .option.chosen.correct{border-color:var(--mi-success-deep)}
.path-lesson .road{display:block;text-align:left;border:1px solid var(--mi-border);background:var(--mi-bg-glass);width:100%;padding:16px 18px;margin-top:12px}
.road b,.fish-note b,.path-lesson .sheet>div:first-child>strong{color:var(--mi-blue-ink)}
.road small{margin-top:5px}
.path-lesson .path-steps{display:flex;gap:5px;margin:12px 0 20px}
.path-steps i{height:5px;border-radius:4px;flex:1;background:var(--mi-border)}
.path-steps .here{background:var(--mi-blue)}
.path-steps .past{background:var(--mi-success-deep)}
.fish-note{padding:10px 13px;border-radius:12px;margin:12px 0;background:var(--mi-blue-light);line-height:1.7}
.path-lesson .option{border:1px solid var(--mi-border)}
.path-lesson .option.chosen{border-color:var(--mi-blue-ink)}
.path-lesson .actions{margin-top:15px}
.path-result .need,.alternative{padding:12px 14px;border-left:3px solid var(--mi-blue);margin:14px 0;line-height:1.7;background:var(--mi-bg-glass)}
.path-result h3{margin-top:14px}
.totals{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.totals div{flex:1;text-align:center;min-width:65px;background:var(--mi-blue-light);padding:10px 4px;border-radius:10px}
.totals strong{font-size:20px;color:var(--mi-blue-ink)}
.summary-row{border-top:1px solid var(--mi-border);padding:8px 0}
</style>
