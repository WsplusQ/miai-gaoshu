<script setup lang="ts">
import {computed,ref} from 'vue'
import {curve,type Frame,type Params} from './model.mjs'
const props=defineProps<{id:string;params:Params;frame:Frame;zoom:boolean;locked:boolean}>()
const emit=defineEmits<{move:[number]}>()
const g=computed(()=>props.frame.geometry)
const family=computed(()=>props.id[0])
const svg=ref<SVGSVGElement>()
const dragging=ref(false)
const left=42,right=596,top=15,bottom=182
const axes=computed(()=>{
 const z=props.zoom
 const i=family.value==='I',l=family.value==='L'
 const dx=i ? 0.5 : z ? 0.125 : 1
 const center=i ? 0.5 : 1
 let ymin=0,ymax=1
 if(props.id==='L1'){ymin=z?2.85:0;ymax=z?3.15:4}
 if(props.id==='L2'){ymin=z?2.75:0;ymax=z?5.25:6}
 if(props.id==='D1'){ymin=z?1.5:-1;ymax=z?2.5:6}
 if(props.id==='D2'){ymin=z?-.15:-1;ymax=z ? 0.15 : 1}
 if(props.id==='I2'){ymin=-.5;ymax=.5}
 const count=!z&&props.id==='D1'?7:!z&&props.id==='L2'?6:z&&l&&props.id==='L1'?6:4
 return {lo:center-dx,hi:center+dx,ymin,ymax,count}
})
function X(x:number){const a=axes.value;return left+(x-a.lo)*(right-left)/(a.hi-a.lo)}
function Y(y:number){const a=axes.value;return bottom-(y-a.ymin)*(bottom-top)/(a.ymax-a.ymin)}
const ticks=computed(()=>{
 const a=axes.value
 return {xs:Array.from({length:5},(_,i)=>a.lo+i*(a.hi-a.lo)/4),
  ys:Array.from({length:a.count+1},(_,i)=>a.ymin+i*(a.ymax-a.ymin)/a.count)}
})
const paths=computed(()=>{
 const {lo,hi}=axes.value
 const bounds=family.value==='L'?[[lo,1],[1,hi]]:[[lo,hi]]
 return bounds.map(([a,b],k)=>Array.from({length:101},(_,i)=>{
  const x=i===100?b:a+(b-a)*i/100
  // At the cut, draw the branch limit independently of the chosen point value.
  const t=family.value==='L'&&x===1?1+(k?1:-1)*1e-10:x
  const y=curve(props.id,t,props.params)!
  return (i?'L':'M')+X(x).toFixed(2)+' '+Y(y).toFixed(2)
 }).join(' '))
})
const axisY=computed(()=>Math.max(top,Math.min(bottom,Y(0))))
const points=computed(()=>[g.value.left,g.value.right,g.value.moving].filter((p):p is [number,number]=>!!p))
function move(e:PointerEvent){
 if(!dragging.value||!svg.value||props.locked)return
 const inv=svg.value.getScreenCTM()?.inverse()
 if(!inv)return
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(inv)
 const a=axes.value, x=a.lo+(p.x-left)*(a.hi-a.lo)/(right-left)
 emit('move',Math.min(1,Math.max(-1,x-1)))
}
function down(e:PointerEvent){
 if(props.locked||family.value==='I'||e.button!==0)return
 svg.value?.setPointerCapture(e.pointerId)
 dragging.value=true;move(e)
}
</script>
<template>
<svg class="labplot" :class="{drag:!locked&&family!=='I'}" viewBox="0 0 620 212" ref="svg" role="img"
 :aria-label="id+' 函数图，当前数值见下方读数'" @pointerdown="down" @pointermove="move" @lostpointercapture="dragging=false" @pointercancel="dragging=false" @pointerup="dragging=false">
 <defs>
  <clipPath id="plot-window"><rect :x="left-9" :y="top-9" :width="right-left+18" :height="bottom-top+18"/></clipPath>
  <pattern id="negative" width="6" height="6" patternUnits="userSpaceOnUse">
   <rect width="6" height="6" fill="var(--warm)" opacity=".14"/><path d="M0 6L6 0" stroke="var(--warm)" stroke-width="1.5" opacity=".75"/>
  </pattern>
 </defs>
 <g v-for="x in ticks.xs" :key="'x'+x"><line class="grid" :x1="X(x)" :x2="X(x)" :y1="top" :y2="bottom"/><text :x="X(x)" y="204" text-anchor="middle">{{+x.toFixed(4)}}</text></g>
 <g v-for="y in ticks.ys" :key="'y'+y"><line class="grid" :y1="Y(y)" :y2="Y(y)" :x1="left" :x2="right"/><text x="33" :y="Y(y)+4" text-anchor="end">{{+y.toFixed(3)}}</text></g>
 <line class="axis" :x1="left" :x2="right+8" :y1="axisY" :y2="axisY" v-if="axes.ymin<=0"/>
 <line class="axis" :x1="left" :x2="left" :y1="top" :y2="bottom" v-if="axes.lo===0"/>
 <text x="608" y="195" font-style="italic">x</text>
 <g clip-path="url(#plot-window)">
  <g v-if="g.rects">
   <g v-for="(bar,i) in g.rects" :key="i">
    <rect class="bar" :x="X(bar.x0)" :width="X(bar.x1)-X(bar.x0)" :y="Math.min(Y(bar.height),Y(0))" :height="Math.abs(Y(bar.height)-Y(0))"
      :stroke="bar.height<0?'var(--warm)':'var(--sea)'" :fill="bar.height<0?'url(#negative)':'var(--sea)'" :fill-opacity="bar.height<0?1:.22" stroke-width="1"/>
    <circle v-if="g.rects.length<=32" :cx="X(bar.sampleX)" :cy="Y(bar.height)" fill="var(--sea)" r="3.6"/>
   </g>
  </g>
  <line v-else :x1="X(1)" :x2="X(1)" :y1="top" :y2="bottom" class="axis" stroke-dasharray="4 4"/>
  <path v-for="(path,i) of paths" :key="i" :d="path" fill="none" class="function-curve" stroke="var(--ocean)" stroke-width="3.3" stroke-linecap="round"/>
  <line v-if="g.tangent" class="tangent" :x1="left" :x2="right" :y1="Y(g.tangent.m*axes.lo+g.tangent.b)" :y2="Y(g.tangent.m*axes.hi+g.tangent.b)" stroke="var(--sea)" stroke-width="3.5" stroke-dasharray="8 5"/>
  <line v-if="g.secant" class="secant" :x1="left" :x2="right" :y1="Y(g.secant.m*axes.lo+g.secant.b)" :y2="Y(g.secant.m*axes.hi+g.secant.b)" stroke="var(--warm)" stroke-width="2.1"/>
  <g v-for="(pt,i) in points" :key="'p'+i" :style="{color:g.left&&i===0?'var(--sea)':'var(--warm)'}">
   <path :d="'M'+left+' '+Y(pt[1])+' H'+X(pt[0])+' V'+bottom" stroke="currentColor" fill="none" stroke-dasharray="4 4" opacity=".7"/>
   <circle :cx="X(pt[0])" :cy="Y(pt[1])" r="10" fill="currentColor" opacity=".17"/>
   <circle class="handle" :cx="X(pt[0])" :cy="Y(pt[1])" r="5" fill="currentColor" stroke="var(--plot)" stroke-width="1.5"/>
  </g>
  <circle v-for="pt of g.holes" :key="pt[1]" class="hole" :cx="X(pt[0])" :cy="Y(pt[1])" fill="var(--plot)" stroke="var(--ocean)" stroke-width="2" r="4.8"/>
  <circle v-if="g.base||g.dot" class="pin" :cx="X(1)" :cy="Y((g.base||g.dot)![1])" r="4.8" fill="var(--mi-text)" stroke="var(--plot)" stroke-width="1.5"/>
 </g>
</svg>
</template>
