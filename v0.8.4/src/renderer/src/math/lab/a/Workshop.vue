<script setup lang="ts">
import {computed,ref,nextTick,onBeforeUnmount,onMounted,watch} from 'vue'
import MiMascot from '../../../components/base/MiMascot.vue'
import {useBook} from '../../state'
import {remember,labs} from '../catalog'
import original from './spec.json'
import added from '../b/spec.json'
import first from './cards.json'
import second from '../b/cards.json'
import {sample as addedSample} from '../b/model.mjs'
import {panels,fields,option} from '../b/panels'
import SpaceView from '../b/SpaceView.vue'
import signals from '../c/spec.json'
import third from '../c/cards.json'
import {sample as signalSample} from '../c/model.mjs'
import Signals from '../c/Signals.vue'
import {signalPanels,signalFields} from '../c/panels'
const spec={scenes:[...original.scenes,...added.scenes,...signals.scenes]}
const cards=[...first.cards,...second.cards,...third.cards]
import {sample,type Params} from './model.mjs'
import Plot from './Plot.vue'

const props=defineProps<{id:string}>()
const emit=defineEmits<{open:[id:string]}>()
const b=useBook()
type Rule={int?:number[];real?:number[];oneOf?:(number|string|boolean)[]}
type Scene={id:string;title:string;section:string;params:Record<string,Rule>;start:Params;first:Params;second:Params;transfer:Params}
const idx=spec.scenes.findIndex(s=>s.id===props.id)
const s=(spec.scenes as unknown as Scene[])[idx]
const card=cards.find(c=>c.id===s.id)!
const signal=signalPanels[s.id]
const space=signal||panels[s.id]
const related=labs.filter(l=>l.section===s.section&&l.id!==s.id)
const revision=ref(0)
const endOfSet=s.id==='S12'||s.id==='S24'||s.id==='S30'
const formula=space?.[0]??[
 '−x² ≤ x² sin(1/x) ≤ x²　(x ≠ 0)，f(0) = 0',
 'f(x) = x²　·　基点 (1, 1)',
 'sin x ≈ x − x³/3! + x⁵/5! − …',
 'f(x) = x³ − 2x + 2　·　xₖ₊₁ = xₖ − f(xₖ)/f′(xₖ)',
 'f(x) = x³ − 3x',
 'F(x) = x² + c　·　F′(x) = 2x',
 '∫ (ax)² dx　·　令 u = ax',
 'u = x，v = x²　·　矩形面积 uv = x³',
 'F(b) = ∫₀ᵇ (x − 1) dx',
 '单位圆　·　按圆心角等分为 n 段',
 'P(t) = 100 / [1 + (100/p − 1)e⁻ᵗ]',
 'Sₙ = 1 + r + ⋯ + rⁿ⁻¹'
][idx]
const expansion=computed(()=>['x',' − x³/3!',' + x⁵/5!',' − x⁷/7!',' + x⁹/9!',' − x¹¹/11!'].slice(0,(Number(params.value.n)+1)/2).join(''))
const names:Record<string,string>={x:'位置 x',h:'增量 h',n:idx===2?'阶数 n':idx===9?'等分 n':'项数 n',seed:'初值',k:'步数 k',c:'常数 c',a:'倍率 a',b:'上限 b',p:'初值 p',t:'时间 t',r:'公比 r'}
const metrics=space?space[1].split(' '):[
 'lower value upper band','delta dy error','approx exact error','current slope residual next','value slope bend',
 'value slope shift','u factor value slope','stripU stripV corner total','sum rate','length arc error','size speed capacity','term sum limit'
][idx].split(' ')
const label:Record<string,string>={
 lower:'下界',upper:'上界',band:'间距',value:idx===5||idx===6?'原函数 F(x)':'函数值',delta:'实际增量 Δy',dy:'微分 dy',error:'绝对误差',
 approx:'多项式值',exact:'sin x',current:'当前点',next:'下一个点',residual:'残差',slope:'斜率',bend:'二阶导数',shift:'平移量',
 u:'u = ax',factor:'补偿因子',stripU:'色带 vΔu',stripV:'色带 uΔv',corner:'角块面积',total:'总增量',sum:idx===8?'累积量 F(b)':'部分和',
 rate:'累积速度',length:'折线长',arc:'弧长',size:'鱼群数量',speed:'增长率',capacity:'容量',term:'末项',limit:'极限'
}
if(space){Object.assign(names,space[2]);Object.assign(label,signal?signalFields:fields)}
const graph=ref<InstanceType<typeof Signals>>()
const params=ref<Params>({...s.start}),stage=ref(0),choice=ref<number|null>(null),hint=ref(false),revealed=ref(false)
const free=ref(false),moving=ref(false)
const started=computed(()=>choice.value!==null||free.value)
const goal=computed(()=>stage.value===0?s.first:stage.value===1?s.second:s.transfer)
const r=computed(()=>(signal?signalSample:space?addedSample:sample)(s.id,{...params.value}).readings)
const matches=computed(()=>Object.keys(goal.value).every(k=>params.value[k]===goal.value[k]))
const met=computed(()=>matches.value&&!moving.value)
const metric=computed(()=>card.steps[stage.value]?.metric)
function fmt(v:number|string|boolean|null){
 if(typeof v==='boolean')return option('reverse',v)
 if(v===null)return (idx===11||s.id==='S29')?'发散':'无下一步'
 if(v==='flat')return '√(2/3)'
 const z=Number(v),short=+z.toFixed(8)
 return (Math.abs(short-z)>1e-12?'≈ ':'')+String(short).replace('-','−')
}
function output(k:string){
 if(k==='next'&&!started.value)return '待预测'
 if(idx===3&&r.value.current===null)return '已停止'
 return fmt(r.value[k])
}
const controls=Object.entries(s.params).map(([key,d])=>{
 const list=d.oneOf
 const [min,max]=d.int||d.real||[0,list!.length-1]
 return {key,list,min,max,step:d.real&&key!=='deg' ? 0.01 : 1}
})
function manual(key:string,x:number){
 if(key==='t')graph.value?.pause()
 slide(key,x)
}
function slide(key:string,x:number){
 if(!started.value)return
 stop()
 const c=controls.find(c=>c.key===key)!
 const allowed=c.list
 const v=allowed?allowed.reduce<number>((a,b)=>Math.abs(Number(b)-x)<Math.abs(a-x)?Number(b):a,Number(allowed[0])):
  Math.max(c.min,Math.min(c.max,Number((Math.round(x/c.step)*c.step).toFixed(2))))
 params.value={...params.value,[key]:v}
}
function choose(key:string,v:string|number|boolean){
 stop();params.value={...params.value,[key]:v}
}
let raf=0
function stop(){cancelAnimationFrame(raf);moving.value=false}
onBeforeUnmount(stop)
onMounted(()=>{try{localStorage.setItem('lab.last',s.id)}catch{}})
function reset(explore=false){
 stop();revision.value++;free.value=explore;stage.value=0;choice.value=null;hint.value=false;revealed.value=false
 params.value={...s.start}
}
function play(){
 stop()
 const from={...params.value},target=goal.value
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){params.value={...target};return}
 const t0=performance.now()
 moving.value=true
 function tick(now:number){
  const t=Math.max(0,Math.min((now-t0)/800,1))
  if(t===1){params.value={...target};moving.value=false;return}
  const p={...from}
  for(const c of controls){
   const a=from[c.key],b=target[c.key]
   if(c.list){
    const i=c.list.indexOf(a),j=c.list.indexOf(b)
    p[c.key]=c.list[Math.round(i+(j-i)*t)]
   }else p[c.key]=Number((Number(a)+(Number(b)-Number(a))*t).toFixed(c.step===1?0:2))
  }
  params.value=p;raf=requestAnimationFrame(tick)
 }
 raf=requestAnimationFrame(tick)
}
function advance(){
 if(!met.value||stage.value>=2)return
 stage.value++;hint.value=false
 if(stage.value===2)remember(s.id)
}
watch([started,stage,hint,revealed,met],()=>{
 if(!started.value||free.value||moving.value)return
 nextTick(()=>document.querySelector('.workshop .coach')?.scrollIntoView({block:'nearest'}))
})
</script>
<template>
<article class="cal book lab workshop" :data-active="s.id">
 <header class="lab-row"><button class="soft" id="lab-hall" @click="b.go('lab')">‹ 实验大厅</button><h1>{{s.title}}</h1><button id="lab-back" class="soft" @click="b.go('read')">返回原课 →</button></header>
 <div class="lab-row" style="margin-bottom:10px">
  <button @click="b.open(s.section)">§{{s.section}} · 读本节课堂 ↗</button>
  <div class="tabs">
   <button id="lab-free" class="soft" @click="reset(!free)">{{free?'跟着肥鱼学':'自由探索'}}</button>
   <button id="lab-reset" @click="reset(free)">↺ 重置</button>
  </div>
 </div>
 <div v-if="related.length" class="lab-row siblings"><small>本节另一个实验</small><button v-for="l in related" :key="l.id" :data-related="l.id" @click="emit('open',l.id)">{{l.title}} ↗</button></div>
 <section class="sheet workbench">
  <div class="formula-line lab-row"><strong>{{idx===2 ? 'sin x ≈ '+expansion : formula}}</strong><small>{{free?'自由探索':!started?'先预测，再动手':stage===2?'换条件，再试一次':'动手观察 '+(stage+1)+' / 2'}}</small></div>
  <Signals ref="graph" v-if="signal&&s.id!=='S28'" :key="revision" :id="s.id" :p="params" :locked="!started||moving" :explore="free" @slide="slide"/>
  <SpaceView v-else-if="space" :key="revision" :explore="free" :id="s.id" :p="params" :locked="!started||moving" @slide="slide"/>
  <Plot v-else :id="s.id" :p="params" :r="r" :locked="!started" @slide="slide"/>
  <div class="metrics">
   <div v-for="k in metrics" :key="k"><small :class="{sea:started&&metric===k}">{{label[k]}}</small>
    <strong :class="{sea:started&&metric===k}" :data-metric="k">{{output(k)}}</strong></div>
  </div>
  <fieldset class="controls" :disabled="!started">
   <div v-for="c in controls" :key="c.key" class="adjust">
    <strong>{{names[c.key]}}{{c.list?'':' = '+fmt(params[c.key])}}</strong>
    <select v-if="c.list" :aria-label="names[c.key]" :data-control="c.key" :value="String(params[c.key])" @change="choose(c.key,c.list![($event.target as HTMLSelectElement).selectedIndex])">
     <option v-for="v in c.list" :key="String(v)" :value="String(v)">{{s.id==='S27'?String(v)+' · '+['无阻尼','欠阻尼','临界阻尼','过阻尼'][c.list!.indexOf(v)]:option(c.key,v)}}</option>
    </select>
    <template v-else>
     <button :aria-label="'减小'+names[c.key]" @click="manual(c.key,Number(params[c.key])-c.step)">−</button>
     <input type="range" :data-control="c.key" :aria-label="names[c.key]" :min="c.min" :max="c.max" :step="c.step" :value="params[c.key]" @input="manual(c.key,Number(($event.target as HTMLInputElement).value))">
     <button :aria-label="'增大'+names[c.key]" @click="manual(c.key,Number(params[c.key])+c.step)">＋</button>
    </template>
   </div>
  </fieldset>
  <div class="coach">
   <MiMascot :pose="stage===2?'guide':'think'" size="s"/>
   <div class="coachbody">
    <template v-if="free">
     <strong>大肥鱼 · 自由探索</strong><p>{{card.pet}}</p>
     <div class="lab-row"><button @click="graph?.pause();params={...s.first}">观察点一</button><button @click="graph?.pause();params={...s.second}">观察点二</button><button class="soft" @click="reset()">跟着肥鱼学</button></div>
    </template>
    <template v-else-if="!started">
     <div class="lab-row"><strong>大肥鱼 · 先猜一猜</strong><button id="lab-skip" @click="choice=-1">跳过预测</button></div>
     <p>{{card.question}}</p>
     <div class="predictions"><button v-for="(t,i) of card.choices" :key="i" :data-choice="i" @click="choice=i">{{'ABC'[i]}}　{{t}}</button></div>
    </template>
    <template v-else-if="stage<2">
     <div class="lab-row"><strong>第 {{stage+1}} 步 · 看{{label[metric]}}</strong><button @click="hint=!hint">{{hint?'收起提示':'给我提示'}}</button></div>
     <p v-if="hint" class="fishhint">{{card.pet}}</p>
     <p>{{card.steps[stage].action}}</p>
     <p class="observation" aria-live="polite" v-if="met">{{card.steps[stage].notice}}</p>
     <div class="lab-row">
      <small>{{met?'✓ 已到目标':moving?'观察图上的变化…':'试着调节上面的参数'}}</small>
      <button v-if="!met" id="lab-play" class="primary" :disabled="moving" @click="play">演示这一步</button>
      <button v-else id="lab-next" class="primary" @click="advance">{{stage===0?'下一步 →':'看看为什么 →'}}</button>
     </div>
     <p v-if="stage===0&&choice!==null&&choice>=0" class="feedback">{{choice===card.correctIndex?'预测正确':'再想一想'}} · {{card.feedback[choice]}}</p>
    </template>
    <template v-else>
     <strong>大肥鱼 · 归纳</strong><p class="observation">{{card.reason}}</p>
     <div class="test-it"><strong>换个条件</strong><p>{{card.transfer.ask}}</p>
      <div class="lab-row"><span v-if="met" class="target-state">✓ 已调到新条件</span>
       <button v-else id="lab-play" :disabled="moving" class="soft" @click="play">调到新条件</button>
       <button id="transfer" @click="revealed=!revealed">{{revealed?'收起答案':'核对答案'}}</button>
      </div>
      <p class="transfer" v-if="revealed">{{card.transfer.answer}}</p>
     </div>
     <p>{{card.bridge}}</p>
     <div class="lab-row"><button class="soft" @click="b.open(s.section)">读 §{{s.section}} 课堂</button>
      <button id="lab-continue" class="primary" @click="endOfSet?b.go('lab'):emit('open',cards[idx+1].id)">{{endOfSet?'返回实验大厅':'下个实验 →'}}</button></div>
    </template>
   </div>
  </div>
 </section>
 <small class="labfoot">读数最多保留 8 位小数。两步完成后记录探索进度，不改变课堂成绩。</small>
</article>
</template>
