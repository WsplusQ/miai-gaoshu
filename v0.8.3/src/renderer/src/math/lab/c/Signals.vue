<script setup lang="ts">
import {computed,onBeforeUnmount,ref,watch} from 'vue'
import {probe,sample,type Params} from './model.mjs'
const props=defineProps<{id:string;p:Params;locked:boolean;explore:boolean}>()
const emit=defineEmits<{slide:[key:string,value:number]}>()
const spring=props.id==='S25',field=props.id==='S26',osc=props.id==='S27',series=props.id==='S29',wave=props.id==='S30'
const key=spring?'b':osc?'t':wave?'u':'x'
const ticks=spring?[0,.5,1,1.5,2]:osc?[0,2,4,6,8]:series?[-1.25,-1,-.5,0,.5,1,1.25]:[-1,-.5,0,.5,1]
const lo=ticks[0],hi=ticks[ticks.length-1]
const X=(x:number)=>46+544*(x-lo)/(hi-lo)
const cursor=computed(()=>Number(props.p[key]))
const n=computed(()=>Number(props.p.n))
const r=computed(()=>sample(props.id,{...props.p}).readings as Record<string,number>)
const selected=computed(()=>r.value[spring?'force':field?'value':osc?'position':'sum'])
const wide=ref(false)
watch(()=>props.p.k,k=>{if(spring&&Number(k)>4)wide.value=true},{immediate:true})
const component=ref(false)
const yTicks=computed(()=>{
 if(spring)return wide.value?[0,5,10,15,20]:[0,2,4,6,8]
 if(field)return [-7,-5,-3,-1,0,1,3,5]
 if(series)return n.value<=4?[-2,0,2,4,6]:n.value<=12?[-16,-4,-1,0,1,4,16,64]:[-2048,-128,-8,0,8,128,8192]
 return [-1,-.5,0,.5,1]
})
const compressed=computed(()=>series&&n.value>4)
function Y(y:number){
 const scale=compressed.value?Math.asinh:(x:number)=>x
 const a=scale(yTicks.value[0]),b=scale(yTicks.value[yTicks.value.length-1])
 const pad=field?6:spring?0:series?3:22
 return 195-pad-(174-2*pad)*(scale(y)-a)/(b-a)
}
const curve=computed(()=>{
 // Sampling depends only on shape parameters. Moving the cursor reuses the path.
 let p:Params
 if(spring)p={k:props.p.k,b:0}
 else if(field)p={c:props.p.c,x:0}
 else if(osc)p={b:props.p.b,t:0}
 else if(series)p={n:n.value,x:0}
 else p={n:n.value,u:0}
 const lines=['','']
 const count=wave?1024:320
 for(let i=0;i<=count;i++){
  const x=lo+(hi-lo)*i/count
  const v=probe(props.id,osc?{t:x}:wave?{u:x}:field?{x,y:0}:{x},p)
  const move=(i?'L':'M')+X(x).toFixed(2)+' '
  lines[0]+=move+Y(v[spring?'force':field?'solution':osc?'position':'sum']).toFixed(2)
  if(osc||series)lines[1]+=move+Y(osc?v.velocity:v.term).toFixed(2)
 }
 return lines
})
const lastWave=computed(()=>{
 if(!wave||!component.value)return ''
 const k=2*n.value-1
 return Array.from({length:1025},(_,i)=>{
  const u=i/512-1
  return (i?'L':'M')+X(u).toFixed(2)+' '+Y((4/Math.PI/k)*Math.sin(k*Math.PI*u)).toFixed(2)
 }).join('')
})
const directions=computed(()=>{
 if(!field)return ''
 let d=''
 for(let i=-9;i<=9;i++)for(let y=-6;y<=5;y++){
  const x=i/10,m=probe('S26',{x,y},{c:0,x:0}).slope
  const angle=Math.atan2(Y(m)-Y(0),X(1)-X(0)),a=9*Math.cos(angle),b=9*Math.sin(angle)
  d+='M'+(X(x)-a)+' '+(Y(y)-b)+'l'+2*a+' '+2*b
 }
 return d
})
const tangent=computed(()=>{
 if(!field)return ''
 const pt=(x:number)=>X(x)+' '+Y(selected.value+r.value.slope*(x-cursor.value))
 return 'M'+pt(Math.max(lo,cursor.value-.19))+'L'+pt(Math.min(hi,cursor.value+.19))
})
const coil=computed(()=>{
 const end=311+selected.value*114
 let d='M112 17H126'
 for(let i=1;i<=24;i++)d+='L'+(126+(end-152)*i/24)+' '+(i%2?10:24)
 return d+'L'+(end-17)+' 17H'+end
})
const legend=spring?['外力 F(x)','三角形 · 做功','虚线 · 末力 × 位移']:field?['解曲线','方向场','当前切线']:osc?['位置','速度','振子']:series?['部分和','第 n 项','两端点']:['谐波之和','目标方波','观察点']
let frame=0
const playing=ref(false)
function pause(){cancelAnimationFrame(frame);playing.value=false}
function toggle(){
 if(playing.value){pause();return}
 const start=performance.now(),from=cursor.value>=8?0:cursor.value
 playing.value=true
 function tick(t:number){
  if(!playing.value)return
  const next=Math.min(8,from+Math.max(0,t-start)/1000)
  emit('slide','t',next)
  if(next<8)frame=requestAnimationFrame(tick)
  else pause()
 }
 frame=requestAnimationFrame(tick)
}
function drag(e:PointerEvent){
 if(props.locked)return
 const el=e.currentTarget as SVGSVGElement
 if(e.type==='pointerdown'){if(e.button!==0)return;pause();el.setPointerCapture(e.pointerId)}
 if(!el.hasPointerCapture(e.pointerId))return
 const matrix=el.getScreenCTM()
 if(!matrix)return
 const x=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse()).x
 emit('slide',key,lo+(x-46)*(hi-lo)/544)
}
let audio:AudioContext|undefined
const sounding=ref(false),error=ref(false)
function silence(){
 const ctx=audio;audio=undefined;sounding.value=false
 if(ctx&&ctx.state!=='closed')void ctx.close().catch(()=>{})
}
async function listen(){
 if(audio){silence();return}
 try{
  error.value=false
  const ctx=audio=new AudioContext()
  sounding.value=true
  await ctx.resume()
  if(ctx!==audio)return
  const tone=ctx.createOscillator(),amp=ctx.createGain(),t=ctx.currentTime
  const im=new Float32Array(2*n.value)
  for(let k=1;k<im.length&&k*220<ctx.sampleRate/2;k+=2)im[k]=4/(Math.PI*k)
  tone.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(im.length),im,{disableNormalization:true}))
  tone.frequency.value=220
  amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(.06,t+.04)
  amp.gain.setValueAtTime(.06,t+.86);amp.gain.linearRampToValueAtTime(0,t+1)
  tone.connect(amp).connect(ctx.destination)
  tone.onended=()=>{if(audio===ctx)silence()}
  tone.start();tone.stop(t+1)
 }catch{silence();error.value=true}
}
defineExpose({pause})
watch(n,silence)
watch(()=>props.locked,v=>{if(v){pause();silence()}})
onBeforeUnmount(()=>{pause();silence()})
</script>
<template>
 <div class="plotbox signals">
  <svg class="labplot" :class="{drag:!locked}" viewBox="0 0 620 222" role="img" :aria-label="legend.join('，')+'。可用下方滑块调节。'" @pointerdown="drag" @pointermove="drag">
   <rect v-if="series" :x="X(-1)" y="18" :width="X(1)-X(-1)" height="177" fill="var(--sea)" opacity=".08"/>
   <g v-for="y of yTicks" :key="'y'+y">
    <path :class="y===0?'axis':'grid'" :d="'M46 '+Y(y)+'H590'"/>
    <text x="38" :y="Y(y)+4" text-anchor="end">{{+y.toFixed(2)}}</text>
   </g>
   <g v-for="x of ticks" :key="'x'+x">
    <path :class="x===0?'axis':'grid'" :d="'M'+X(x)+' 20V195'"/>
    <text :x="X(x)" y="211" text-anchor="middle">{{x}}</text>
   </g>
   <text x="609" y="211">{{spring?'x':key}}</text>
   <text x="46" y="13">{{spring?'F (N)':field?'y':series?'Sₙ':osc?'y, y′':'Fₙ'}}</text>
   <g v-if="spring">
    <rect :x="X(0)" :y="Y(selected)" :width="X(cursor)-X(0)" :height="Y(0)-Y(selected)" fill="none" stroke="var(--warm)" stroke-width="2" stroke-dasharray="5 4"/>
    <polygon :points="[X(0),Y(0),X(cursor),Y(selected),X(cursor),Y(0)].join(' ')" fill="var(--sea)" opacity=".28"/>
   </g>
   <g v-if="field">
    <path :d="directions" stroke="var(--sea)" stroke-width="1.9" opacity=".7"/>
    <circle :cx="X(0)" :cy="Y(Number(p.c))" r="5" fill="var(--sea)"/>
   </g>
   <g v-if="series">
    <path v-for="x of [-1,1]" :key="x" :d="'M'+X(x)+' 18V195'" stroke="var(--warm)" stroke-width="2" stroke-dasharray="5 4"/>
   </g>
   <g v-if="osc">
    <path d="M112 5V29M311 2V33" stroke="var(--mi-text-3)" stroke-width="2"/>
    <path :d="coil" fill="none" stroke="var(--ocean)" stroke-width="2" stroke-linejoin="round"/>
    <rect :x="301+selected*114" y="7" width="20" height="20" rx="5" fill="var(--warm)"/>
    <text x="462" y="21">中线 · 平衡点</text>
    
   </g>
   <g v-if="wave" stroke="var(--sea)" stroke-width="2.5">
    <path :d="'M46 '+Y(-1)+'H318 M318 '+Y(1)+'H590'" stroke-dasharray="7 4"/>
    <circle v-for="x of [-1,0,1]" :key="x" :cx="X(x)" :cy="Y(0)" r="3" fill="var(--sea)"/>
    <g v-for="v of [-1,1]" :key="v" fill="var(--plot)"><circle v-for="x of [v,0]" :key="x" :cx="X(x)" :cy="Y(v)" r="3.2"/></g>
   </g>
   <path v-if="lastWave" :d="lastWave" fill="none" stroke="var(--warm)" stroke-width="1.6" stroke-dasharray="4 2"/>
   <path v-if="curve[1]" :d="curve[1]" stroke="var(--sea)" stroke-width="2" stroke-dasharray="6 3" fill="none"/>
   <path :d="curve[0]" fill="none" stroke="var(--ocean)" stroke-width="2.7" stroke-linejoin="round"/>
   <path v-if="field" :d="tangent" stroke="var(--warm)" stroke-width="3"/>
   <path :d="'M'+X(cursor)+' '+(osc?37:20)+'V195'" stroke="var(--warm)" opacity=".8" stroke-dasharray="3 4"/>
   <circle :cx="X(cursor)" :cy="Y(selected)" r="6" stroke="var(--plot)" stroke-width="2" fill="var(--warm)"/>
  </svg>
  <div class="keyline">
   <span v-for="(t,i) of legend" :key="t"><i :style="{background:['var(--ocean)','var(--sea)','var(--warm)'][i]}"/>{{t}}</span>
   <button v-if="spring" :disabled="locked||Number(p.k)>4" class="soft" @click="wide=!wide">{{wide?'放大至 8 N':'显示至 20 N'}}</button>
   <button v-if="wave" id="part-wave" class="soft" :disabled="locked" :aria-pressed="component" @click="component=!component">{{component?'隐藏':'叠加'}}第 {{2*n-1}} 次谐波</button>
   <button v-if="osc&&explore" id="run-spring" class="soft" :aria-pressed="playing" @click="toggle">{{playing?'暂停':cursor>=8?'重新播放':'播放振动'}}</button>
   <button v-if="wave" :disabled="locked" id="listen" class="soft" :aria-pressed="sounding" @click="listen">{{sounding?'停止':'试听 · '+n+' 个谐波'}}</button>
  </div>
  <small v-if="osc&&!explore">进入「自由探索」可以播放振动，边看边换阻尼。</small>
  <small v-if="series">浅色带为收敛区间，不含两端点。{{compressed?'纵轴采用反双曲正弦刻度，方便比较大数和小数。':''}}</small>
  <small v-if="error" role="status">当前设备无法播放声音，仍可观察波形。</small>
 </div>
</template>
<style scoped>
.signals i{width:13px;height:4px;border-radius:4px}
.signals small{display:block;text-align:center;margin-top:4px}
.signals button{font-size:12px;padding:4px 10px}
</style>
