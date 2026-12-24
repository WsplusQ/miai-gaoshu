<script setup lang="ts">
import {computed,ref,onBeforeUnmount,nextTick,watch} from 'vue'
import {useBook} from '../state'
import MiMascot from '../../components/base/MiMascot.vue'
import {sample,type Params} from './model.mjs'
import Graph from './Graph.vue'
import spec from './spec.json'
import {cards} from './cards.json'
import './lab.css'

const b=useBook()
const names=['极限','导数','定积分']
const props=defineProps<{initial:string}>()
const familyIndex=spec.scenes.findIndex(s=>s.id===props.initial)
const index=ref(Math.max(familyIndex,0))
const scene=computed(()=>spec.scenes[index.value])
watch(scene,s=>{try{localStorage.setItem('lab.last',s.id)}catch{}},{immediate:true})
const card=computed(()=>cards[index.value])
const family=computed(()=>scene.value.id[0])
const params=ref<Params>({...scene.value.start})
const frame=computed(()=>sample(scene.value.id,params.value))
const r=computed(()=>frame.value.readings)
const choice=ref<number|null>(null),stage=ref(0),zoom=ref(false),hint=ref(false),transfer=ref(false)
const started=computed(()=>choice.value!==null)
const signed=computed(()=>params.value.h??params.value.d??params.value.n!)
const slider=computed(()=>family.value==='I'?signed.value:Math.round(Math.abs(signed.value)*100))
const done=ref(spec.scenes.map(s=>localStorage.getItem('lab.082.'+s.id)==='done'))
const metricKeys=computed(()=>family.value==='L'?['left','right','gap','point']:family.value==='D'?['x','y','slope']:['width','sum','absoluteSum'])
const labels:Record<string,string>={left:'左侧读数',right:'右侧读数',gap:'两侧差距',point:'点值 f(1)',x:'动点横坐标',y:'动点纵坐标',slope:'割线斜率',width:'矩形宽度',sum:'带符号矩形和',absoluteSum:'矩形面积之和'}
const formulas=['x ≠ 1 时，f(x) = x + 2','x < 1 时取 x + 2，x > 1 时取 x + 4','f(x) = x² + x　·　固定点 (1, 2)','f(x) = |x − 1|　·　固定点 (1, 0)','f(x) = x²　·　区间 [0, 1]','f(x) = x − ½　·　区间 [0, 1]']
const steps=computed(()=>card.value.steps)
const goal=computed<Params>(()=>stage.value===0?scene.value.first:scene.value.second)
const answered=computed(()=>choice.value!==null&&choice.value>=0)
const same=(a:Params,b:Params)=>a.h===b.h&&a.d===b.d&&a.at===b.at&&a.pick===b.pick&&a.n===b.n
const matched=computed(()=>same(params.value,goal.value))
const fmt=(n:number|null)=>n===null?'空缺':String(+n.toFixed(8)).replace('-','−')
const rounded=(value:number|null)=>value!==null && Math.abs(value-Number(value.toFixed(8)))>1e-12
const moving=ref(false)
watch([started,()=>matched.value && !moving.value,hint,transfer],()=>{
 if(started.value)nextTick(()=>document.querySelector('.lab .coach')?.scrollIntoView({block:'nearest'}))
})
let animation=0
function stop(){cancelAnimationFrame(animation);moving.value=false}
onBeforeUnmount(stop)
function reset(i=index.value){
 stop();index.value=i
 params.value={...scene.value.start}
 choice.value=null;stage.value=0;zoom.value=hint.value=transfer.value=false
}
function select(i:number){
 if(i===index.value)return
 reset(i)
 nextTick(()=>document.querySelector('main.content')?.scrollTo(0,0))
}
function play(){
 stop()
 const start={...params.value},end={...goal.value}
 const key=family.value==='L'?'d':family.value==='D'?'h':'n'
 const a=start[key]!,z=end[key]!
 if(Math.abs(z)>.125)zoom.value=false
 if(a===z||a*z<0||matchMedia('(prefers-reduced-motion: reduce)').matches){params.value=end;return}
 const time=performance.now()
 moving.value=true
 function tick(now:number){
  const t=Math.max(0,Math.min(1,(now-time)/780))
  if(t===1){params.value=end;moving.value=false;return}
  const v=a+(z-a)*(1-(1-t)**3)
  params.value={...start,[key]:key==='n'?Math.round(v):Math.round(v*100)/100}
  animation=requestAnimationFrame(tick)
 }
 animation=requestAnimationFrame(tick)
}
function adjust(value:number){
 if(!started.value)return
 stop()
 if(family.value==='I'){params.value={...params.value,n:Math.min(128,Math.max(1,Math.round(value)))};return}
 const abs=Math.min(100,Math.max(1,Math.round(Math.abs(value)*100)))/100
 if(abs>.125)zoom.value=false
 params.value=family.value==='D'?{h:value<0?-abs:abs}:{...params.value,d:abs}
}
function slide(v:number){adjust(family.value==='I'?v:v/100*Math.sign(signed.value))}
function change(data:Params){stop();params.value={...params.value,...data}}
function advance(){
 if(!matched.value||moving.value)return
 stage.value++
 nextTick(()=>document.querySelector('.lab .coach')?.scrollIntoView({block:'nearest'}))
 if(stage.value===2){
  done.value[index.value]=true
  try{localStorage.setItem('lab.082.'+scene.value.id,'done')}catch{/* session only */}
 }
}
const conclusion=computed(()=>{
 if(family.value==='L')return r.value.limit===null?'双侧极限不存在':'双侧极限为 '+fmt(r.value.limit)
 if(family.value==='D')return r.value.derivative===null?'尖点处不可导':'切线斜率为 '+fmt(r.value.derivative)
 return '定积分 '+(index.value===4?'1/3':'0')+'　·　几何面积 '+(index.value===4?'1/3':'1/4')+'　·　积分误差 '+(rounded(r.value.error)?'≈ ':'')+fmt(r.value.error)
})
</script>
<template>
<article class="cal book lab">
 <header class="lab-row"><div class="lab-row"><h1><button class="soft" @click="b.go('lab')">‹ 实验大厅</button></h1><small>基础组 {{done.filter(Boolean).length}} / 6</small></div>
  <button class="soft" id="lab-back" @click="b.go('read')">返回原课 →</button>
 </header>
 <nav class="labnav" aria-label="实验主题">
  <button v-for="(name,i) of names" :key="name" :data-topic="i" :aria-pressed="Math.floor(index/2)===i" @click="select(2*i)">{{name}}<small>§{{spec.lessons[i].section}}</small></button>
 </nav>
 <section class="sheet workbench">
  <div class="lab-row choices">
   <div class="tabs"><button v-for="s of spec.scenes.filter(x=>x.section===scene.section)" :key="s.id" :data-scene="s.id" :aria-pressed="s.id===scene.id" @click="select(spec.scenes.indexOf(s))">{{s.title}}<span v-if="done[spec.scenes.indexOf(s)]"> ✓</span></button></div>
   <button id="lab-reset" @click="reset()">↺ 重置</button>
  </div>
  <div class="lab-row formula-line"><strong>{{formulas[index]}}</strong>
   <button v-if="family!=='I'&&Math.abs(signed)<=.125" id="zoom-local" @click="zoom=!zoom">{{zoom?'看全图':'放大局部'}}</button>
   <small v-else-if="family!=='I'">{{started?'拖动图上的彩色点':'先预测，再动手'}}</small>
  </div>
  <div class="plotbox">
   <Graph :id="scene.id" :params="params" :frame="frame" :zoom="zoom" :locked="!started" @move="adjust"/>
   <div class="keyline">
    <template v-if="family==='L'"><span class="sea">● 左侧</span><span class="warm">● 右侧</span><span>○ 空心点　● 实际点值{{zoom && params.at===0?'（0 在图外）':''}}</span></template>
    <template v-if="family==='D'"><span class="ocean">━ 函数</span><span class="warm">━ 割线</span><span v-if="frame.geometry.tangent" class="sea">┄ 切线</span><span>● 固定点</span></template>
    <template v-if="family==='I'"><span class="ocean">━ 函数</span><span class="sea">▰ 正贡献</span><span v-if="index===5" class="warm">▨ 负贡献</span></template>
   </div>
  </div>
  <div class="metrics">
   <div v-for="key in metricKeys" :key="key"><small>{{labels[key]}}{{rounded(r[key])?'（约）':''}}</small><strong :data-metric="key">{{fmt(r[key])}}</strong></div>
  </div>
  <fieldset class="controls" :disabled="!started">
   <div class="adjust">
    <strong>{{family==='L'?'d':family==='D'?'h':'n'}} = {{fmt(signed)}}</strong>
    <button aria-label="减小" @click="slide(slider-1)">−</button>
    <input type="range" min="1" :max="family==='I'?128:100" step="1" :value="slider" :aria-label="family==='I'?'等分数':family==='D'?'增量的绝对值':'距离'" :aria-valuetext="String(Math.abs(signed))" @input="slide(Number(($event.target as HTMLInputElement).value))">
    <button aria-label="增大" @click="slide(slider+1)">＋</button>
   </div>
   <div class="switches" v-if="family==='L'"><small>点值</small><button v-for="p in [null,0,3]" :key="String(p)" :aria-pressed="p===params.at" @click="change({at:p})">{{p??'空缺'}}</button></div>
   <div class="switches" v-if="family==='D'"><button v-for="d in [-1,1]" :key="d" :aria-pressed="signed*d>0" @click="adjust(Math.abs(signed)*d)">{{d<0?'左侧 −':'右侧 +'}}</button></div>
   <div class="switches" v-if="family==='I'"><button v-for="(t,k) in {left:'左端',mid:'中点',right:'右端'}" :key="k" :aria-pressed="params.pick===k" @click="change({pick:k})">{{t}}</button></div>
  </fieldset>
  <div class="coach" :key="scene.id">
   <MiMascot :pose="stage===2?'guide':'think'" size="s"/>
   <div class="coachbody">
    <div class="lab-row"><strong>{{stage===2?'大肥鱼 · 归纳':started?'动手观察　'+(stage+1)+' / 2':'大肥鱼 · 先猜一猜'}}</strong>
     <button v-if="!started" id="lab-skip" @click="choice=-1">跳过预测</button>
     <button v-else-if="stage<2" @click="hint=!hint">{{hint?'收起提示':'给我提示'}}</button>
    </div>
    <template v-if="!started">
     <p>{{card.question}}</p>
     <div class="predictions"><button v-for="(t,i) of card.choices" :key="i" :data-choice="i" @click="choice=i">{{'ABC'[i]}}　{{t}}</button></div>
    </template>
    <template v-else-if="stage<2">
     <p v-if="hint" class="fishhint">{{card.pet}}</p>
     <p>{{steps[stage].action}}</p>
     <p v-if="matched&&!moving" class="observation" aria-live="polite">{{steps[stage].notice}}</p>
     <div class="lab-row">
      <small v-if="!matched||moving">{{moving?'观察图上的变化…':'自己调一调，或看演示'}}</small><small v-else>✓ 已到目标</small>
      <button v-if="!matched||moving" class="primary" id="lab-play" :disabled="moving" @click="play">演示这一步</button>
      <button v-else class="primary" id="lab-next" @click="advance">{{stage===0?'下一步 →':'看看为什么 →'}}</button>
     </div>
     <p v-if="answered&&stage===0" class="feedback">{{choice===card.correctIndex?'预测正确':'再想一想'}} · {{card.feedback[choice!]}}</p>
    </template>
    <template v-else>
     <p class="observation">{{conclusion}}</p><p>{{card.reason}}</p>
     <strong>换个条件</strong><p>{{card.transfer.ask}}</p>
     <button id="transfer" @click="transfer=!transfer">{{transfer?'收起答案':'核对答案'}}</button>
     <p v-if="transfer" class="transfer">{{card.transfer.answer}}</p>
     <p>{{card.bridge}}</p>
     <div class="lab-row"><button class="soft" @click="b.open(scene.section)">读 §{{scene.section}} 课堂</button><button class="primary" id="lab-continue" @click="select((index+1)%6)">{{index===5?'回到首个实验':'下个实验 →'}}</button></div>
    </template>
   </div>
  </div>
 </section>
 <small class="labfoot">实验可反复尝试，读数最多显示 8 位小数，标「约」的读数经过舍入。探索进度单独记录，不计成绩。</small>
</article>
</template>
