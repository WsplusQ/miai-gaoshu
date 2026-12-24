<script setup lang="ts">
import {ref,computed,watch,nextTick,onUnmounted} from 'vue'
import LessonText from './LessonText.vue'
import {useStudy} from './study'
import {useQuizStore} from '../stores/quiz'
import {useBook,tex,type MathQuestion} from './state'
import {judge} from '../../../shared/math-judge.js'
import Followup from './Followup.vue'
import {isFollowupEligible,makeFollowup,type FollowupQuestion} from './followup'
const b=useBook(),quiz=useQuizStore(),s=computed(()=>quiz.session),q=computed(()=>quiz.current as unknown as MathQuestion | null)
const study=useStudy()
const task=computed(()=>b.taskSession===s.value?.sessionId?b.assignment:null)
const checked=computed(()=>s.value?.checked[s.value.index]),paper=computed(()=>q.value?.mathMode==='paper')
const answer=ref(''),pick=ref(-1),hints=ref(0),reveal=ref(false),error=ref(''),dialog=ref<HTMLDialogElement>()
const followupOpen=ref(false),followupCache=new Map<string,FollowupQuestion>()
const followupStatus=ref('')
const trigger=ref<HTMLButtonElement>()
let previousScroll=0
watch(followupOpen,async open=>{
 if(open)previousScroll=dialog.value?.scrollTop??0
 await nextTick()
 const el=dialog.value
 if(!el?.open)return
 if(open){
  el.scrollTop=0
  el.querySelector<HTMLElement>('#followup-title')?.focus({preventScroll:true})
 }else if(trigger.value){
  trigger.value.focus({preventScroll:true})
  el.scrollTop=previousScroll
 }
})
const followupQuestion=computed(()=>{
 const run=s.value, item=q.value
 if(!run||!item||task.value||!isFollowupEligible({mode:run.mode,paper:paper.value,checked:!!checked.value,correct:quiz.isCurrentCorrect,key:run.keys[run.index]}))return null
 const cacheKey=`${run.sessionId}:${run.keys[run.index]}`
 let question=followupCache.get(cacheKey)
 if(!question){question=makeFollowup(run.keys[run.index],run.keys,run.sessionId)||undefined;if(question)followupCache.set(cacheKey,question)}
 return question||null
})
const pieces=computed(()=>{const t=q.value?.raw.tex||'',a=t.split('$');return a.length>1&&a.length%2?[...a]:[q.value?.stem||'']})
watch(()=>[s.value?.sessionId,s.value?.index],async()=>{
 followupStatus.value='';followupCache.clear()
 answer.value='';pick.value=-1;hints.value=0;reveal.value=false;error.value='';followupOpen.value=false
 await nextTick()
 if(s.value){if(!dialog.value?.open)dialog.value?.showModal();dialog.value?.scrollTo(0,0)}
 else dialog.value?.close()
})
function submit(self?:boolean){
 if(checked.value)return
 const a=q.value!
 if(paper.value){if(!reveal.value||typeof self!=='boolean')return;quiz.answerCurrent(self?'通过':'再练')}
 else if(a.type==='choice'){if(pick.value<0)return;quiz.answerCurrent(pick.value)}
 else {
  const r=judge({answer:String(a.answer),interval:a.raw.interval,why:'正确',mistakes:a.raw.mistakes||{},hints:a.raw.hints?.length?a.raw.hints:['再核对一下计算。']},answer.value)
  if(r.kind==='unknown'){error.value=r.text;return}
  error.value=r.kind==='wrong'?r.text:''
  quiz.answerCurrent(answer.value)
 }
 const run=s.value!
 const ok=quiz.submit(hints.value>0)
 study.result(run.keys[run.index],ok,hints.value>0,run.mode==='wrong',task.value?.origin,paper.value)
 if(s.value && s.value.index===s.value.questions.length-1)quiz.finish()
}
function cancel(){if(followupOpen.value){followupOpen.value=false;return}leave()}
function leave(){if(s.value?.checked.some(Boolean)&&!s.value.finishedAt)quiz.finish();quiz.close()}
onUnmounted(()=>dialog.value?.close())
</script>
<template>
<dialog class="cal quiz" ref="dialog" @cancel.prevent="cancel">
<template v-if="s&&q">
<div v-show="!followupOpen">
<div class="flex between"><small>{{b.byId.get(q.raw.sectionId)?.title}}　·　{{s.index+1}} / {{s.questions.length}}</small><button aria-label="退出练习" @click="leave">关闭 ×</button></div>
<small v-if="task">{{task.related?'同节迁移':'隔天变式'}} · 独立答对，完成本次巩固</small>
<h2>{{paper?'纸笔自评':q.type==='choice'?'单项选择':q.mathMode==='interval'?'区间填空':'数值填空'}}</h2>
<p class="lead"><template v-for="(a,i) in pieces" :key="i"><span v-if="i%2" v-html="tex(a)"></span><template v-else>{{a}}</template></template></p>
<template v-if="paper">
<p v-if="!reveal">先在纸上写出过程，再对照解析。下方草稿仅供本题使用。</p>
<textarea rows="3" v-model="answer" placeholder="可以在这里写下关键步骤" :readonly="reveal"></textarea>
<button v-if="!reveal" class="primary" id="reveal" @click="reveal=true">我已作答，核对步骤</button>
</template>
<template v-else-if="q.type==='choice'">
<button v-for="(v,i) in q.options" :key="i" :data-opt="i" class="option" :class="{chosen:pick===i,correct:checked&&q.answer===i}" :disabled="checked" @click="pick=i">{{'ABCDEFG'[i]}}　<LessonText :text="v"/></button>
</template>
<template v-else><input id="numeric" v-model="answer" :readonly="checked" :placeholder="q.raw.interval?'如 [0,1)∪(1,4]':'整数、小数或分数，如 3/4'" @keydown.enter="submit()" @input="error=''"><p v-if="error" class="bad">{{error}}</p></template>
<template v-if="!checked&&!reveal">
<small v-if="s.mode==='wrong'||task">用提示可以继续作答，独立通过才完成订正或巩固。</small>
<p v-for="h in q.raw.hints?.slice(0,hints)" :key="h" class="cue"><LessonText :text="h"/></p>
<div class="flex wrap"><button v-if="!paper" id="submit" class="primary" :disabled="q.type==='choice'?pick<0:!answer.trim()" @click="submit()">提交答案</button>
<button v-if="s.mode!=='search'&&hints<q.raw.hints?.length" class="soft" @click="hints++">给我一点提示</button></div>
</template>
<template v-else>
<p v-if="checked" id="result" :class="quiz.isCurrentCorrect?'good':'bad'">{{quiz.isCurrentCorrect?(hints?(s.mode==='wrong'?'借助提示通过，保留原题供独立订正':'借助提示通过，再独立试一次吧'):task?'独立通过，已完成巩固':s.mode==='wrong'?'已订正，移出错题本':paper?'已记录自评通过':'答对了！'):'已收进错题本，稍后再练。'}}</p>
<div v-if="followupQuestion" class="flex wrap">
<button ref="trigger" type="button" class="soft" @click="followupOpen=true">当场再练一题</button>
<small v-if="followupStatus" class="good">✓ 加练{{followupStatus}}，点开可回看</small>
</div>
<p v-if="checked&&!paper" class="cue">参考答案　{{q.type==='choice'?'ABCDEFG'[Number(q.answer)]+'　'+q.options[Number(q.answer)]:q.answer}}</p>
<p v-if="q.type==='choice'&&pick>=0">{{q.raw.options.find(o=>o.text===q?.options[pick])?.why}}</p>
<small v-if="checked&&s.mode==='wrong'&&!hints&&quiz.isCurrentCorrect&&study.data.tasks[s.keys[s.index]]">已安排{{study.data.tasks[s.keys[s.index]].related?'同节迁移':'同考点变式'}}，到「复习」查看。</small>
<h3>解题步骤</h3><p v-for="(line,i) in q.raw.solution" :key="i">{{i+1}}.　<LessonText :text="line"/></p>


<div v-if="paper&&!checked" class="flex"><button id="passed" class="primary" @click="submit(true)">自评通过</button><button id="failed" class="soft" @click="submit(false)">需要再练</button></div>
<div v-if="checked" class="flex between"><small>本轮通过 {{quiz.correctCount}} 题（含自评）</small><button id="next" class="primary" @click="s.finishedAt?leave():quiz.next()">{{s.finishedAt?'完成练习':'下一题 →'}}</button></div>
</template>
</div>
<KeepAlive v-if="followupQuestion" :key="followupQuestion.id"><Followup v-if="followupQuestion&&followupOpen" :question="followupQuestion" @result="followupStatus=$event" @back="followupOpen=false" /></KeepAlive>
</template>
</dialog>
</template>
