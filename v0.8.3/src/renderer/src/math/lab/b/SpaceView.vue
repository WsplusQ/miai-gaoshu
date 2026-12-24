<script setup lang="ts">
import {computed,onBeforeUnmount,onMounted,reactive,ref,watch} from 'vue'
import MiMascot from '../../../components/base/MiMascot.vue'
import {geometry} from './geometry'
import {paint,project} from './paint'
import type {Params} from './model.mjs'
import './space.css'
const props=defineProps<{id:string;p:Params;locked:boolean;explore:boolean}>()
const emit=defineEmits<{slide:[string,number]}>()
const canvas=ref<HTMLCanvasElement>()
const hill=props.id==='S18'
const dial=hill||props.id==='S14'
const stride=ref(.65),travel=ref(0),walking=ref(false)
const g=computed(()=>geometry(props.id,props.p,travel.value,stride.value))
const initial=()=>({yaw:g.value.flat?0:props.id==='S13' ? .71:hill ? .59:-.62,pitch:g.value.flat?Math.PI/2:.46,zoom:1,axes:true,opacity:.86})
const camera=reactive(initial())
const mascot=computed(()=>{
 if(!g.value.pet)return
 const [x,y]=project(g.value,camera)(g.value.pet)
 return {left:x/6.2+'%',top:y/2.64+'%'}
})
let frame=0,walkFrame=0,climbFrame=0
const ascending=ref(false)
let expectedA=0
function stopClimb(){cancelAnimationFrame(climbFrame);ascending.value=false}
function climb(){
 stopWalk();stopClimb()
 const a=Number(props.p.a),time=performance.now()
 if(!a)return
 emit('slide','deg',a>0?180:0)
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){emit('slide','a',0);return}
 ascending.value=true
 function tick(now:number){
  const f=clamp((now-time)/1450,0,1)
  expectedA=Number((Math.round(a*(1-f)**2/.01)*.01).toFixed(2))
  emit('slide','a',expectedA)
  if(f<1)climbFrame=requestAnimationFrame(tick)
  else ascending.value=false
 }
 climbFrame=requestAnimationFrame(tick)
}
function redraw(){
 cancelAnimationFrame(frame)
 frame=requestAnimationFrame(()=>{if(canvas.value)paint(canvas.value,g.value,camera)})
}
const theme=new MutationObserver(redraw)
const resize=new ResizeObserver(redraw)
onMounted(()=>{
 theme.observe(document.documentElement,{attributeFilter:['data-theme']})
 resize.observe(canvas.value!);redraw()
})
watch(g,redraw)
watch(()=>[camera.yaw,camera.pitch,camera.zoom,camera.opacity,camera.axes],redraw)
watch([()=>props.p,stride],stopWalk)
watch(()=>props.p.a,v=>{if(ascending.value && v!==expectedA)stopClimb()})
watch(()=>props.p.deg,(v)=>{if(ascending.value && v!==(Number(props.p.a)>0?180:0))stopClimb()})
onBeforeUnmount(()=>{stopClimb();theme.disconnect();resize.disconnect();cancelAnimationFrame(frame);cancelAnimationFrame(walkFrame)})
function stopWalk(){cancelAnimationFrame(walkFrame);walking.value=false;travel.value=0}
function walk(){
 stopWalk()
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){travel.value=1;return}
 const start=performance.now()
 walking.value=true
 function tick(time:number){
  travel.value=Math.min(1,Math.max(0,(time-start)/900))
  if(travel.value<1)walkFrame=requestAnimationFrame(tick)
  else walking.value=false
 }
 walkFrame=requestAnimationFrame(tick)
}
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(n,b))
function orbit(dx:number,dy:number){
 camera.yaw+=dx
 camera.pitch=clamp(camera.pitch+dy,-Math.PI/2,Math.PI/2)
}
function zoom(k:number){camera.zoom=clamp(camera.zoom*k,.55,2.5)}
function home(){Object.assign(camera,initial())}
function key(e:KeyboardEvent){
 switch(e.key){
  case 'ArrowRight':orbit(.14,0);break
  case 'ArrowLeft':orbit(-.14,0);break
  case 'ArrowUp':orbit(0,.12);break
  case 'ArrowDown':orbit(0,-.12);break
  case '+':case '=':zoom(1.2);break
  case '-':zoom(1/1.2);break
  case 'Home':home();break
  default:return
 }
 e.preventDefault()
}
let prevX=0,prevY=0
function down(e:PointerEvent){
 if(e.button!==0)return
 canvas.value!.setPointerCapture(e.pointerId)
 prevX=e.clientX;prevY=e.clientY
}
function drag(e:PointerEvent){
 if(!canvas.value?.hasPointerCapture(e.pointerId))return
 orbit((prevX-e.clientX)*.012,(e.clientY-prevY)*.012)
 prevX=e.clientX;prevY=e.clientY
}
function turn(e:PointerEvent){
 const el=e.currentTarget as SVGSVGElement
 if(props.locked||ascending.value)return
 if(e.type==='pointerdown')el.setPointerCapture(e.pointerId)
 if(!el.hasPointerCapture(e.pointerId))return
 const rect=el.getBoundingClientRect(),x=e.clientX-rect.left-rect.width/2,y=rect.top+rect.height/2-e.clientY
 if(Math.hypot(x,y)>3)emit('slide','deg',Math.round(Math.atan2(y,x)*180/Math.PI))
}
</script>
<template>
 <section class="plotbox spatial">
  <div class="viewport">
   <canvas class="labplot solid" :data-view="[camera.yaw,camera.pitch,camera.zoom,camera.axes,camera.opacity].join(',')" ref="canvas" tabindex="0" :aria-label="g.legend.map(l=>l[1]).join('、')+'。方向键旋转，加减键缩放，Home 复位。'"
    @pointerdown="down" @pointermove="drag" @dblclick="home" @keydown="key" @wheel.prevent="zoom(Math.exp(-$event.deltaY*.0014))"/>
   <div class="scene-key"><span v-for="[color,name] in g.legend" :key="name"><i :style="{background:color}"></i>{{name}}</span></div>
   <div v-if="mascot" class="climber" :style="mascot"><MiMascot pose="guide" size="s"/></div>
   <div class="pad">
    <button aria-label="放大图形" @click="zoom(1.2)">＋</button>
    <button aria-label="缩小图形" @click="zoom(1/1.2)">−</button>
    <button id="camera-home" title="重置视角" aria-label="重置视角" @click="home">↺</button>
   </div>
   <svg v-if="dial" class="compass" :class="{locked}" viewBox="0 0 80 80" @pointerdown="turn" @pointermove="turn" aria-hidden="true">
    <circle cx="40" cy="40" r="37" fill="var(--mi-card)" stroke="var(--rule)"/>
    <path d="M5 40H75M40 5V75" stroke="var(--rule)"/>
    <text x="64" y="36" font-size="10" fill="var(--mi-text-3)">x</text>
    <text x="44" y="14" font-size="10" fill="var(--mi-text-3)">y</text>
    <g :transform="'rotate('+(-Number(p.deg))+' 40 40)'">
     <path d="M40 40H69" stroke="var(--warm)" stroke-width="3"/>
     <path d="M69 40L60 35V45Z" fill="var(--warm)"/>
    </g>
    <circle cx="40" cy="40" r="3" fill="var(--mi-text)"/>
   </svg>
  </div>
  <div class="cam-tools">
   <span>拖动旋转 · 滚轮缩放</span>
   <button :aria-pressed="camera.axes" id="toggle-axes" @click="camera.axes=!camera.axes">坐标轴</button>
   <button id="top-view" @click="camera.yaw=0;camera.pitch=Math.PI/2">俯视</button>
   <label>透明度<input type="range" min="0" max="85" :value="Math.round(100-camera.opacity*100)" @input="camera.opacity=1-Number(($event.target as HTMLInputElement).value)/100"></label>
  </div>
 </section>
 <div v-if="hill" class="walk-row">
  <label>水平步长 {{stride.toFixed(2)}}<input type="range" min="0.1" max="1.4" step="0.05" v-model.number="stride" :disabled="locked"/></label>
  <button class="soft" id="walk-step" :disabled="locked||walking||ascending" @click="walk">走一步</button>
  <button v-if="explore" class="soft" id="summit" :disabled="!ascending && p.a===0" @click="ascending?stopClimb():climb()">{{ascending?'停止':p.a===0?'已登顶':'沿梯度登顶'}}</button>
  <button v-if="travel>0" @click="stopWalk">回起点</button>
 </div>
 <div class="scope-note">{{g.tip}}<span v-if="dial&&!locked"> 可拖右侧方向盘。</span></div>
</template>
