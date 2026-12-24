<script setup lang="ts">
import {computed,ref} from 'vue'
import {probe,type Params,type Readings} from './model.mjs'
const props=defineProps<{id:string;p:Params;r:Readings;locked:boolean}>()
const emit=defineEmits<{slide:[key:string,value:number]}>()
const svg=ref<SVGSVGElement>()
const dragging=ref(false),zoom=ref(false)
const blue='var(--ocean)',green='var(--sea)',orange='var(--warm)',ink='var(--mi-text)'
type P=[number,number]
const series=computed(()=>{
 const {id,p,r}=props
 const num=(s:string)=>Number(p[s]),x=num('x'),h=num('h'),n=num('n')
 const lines:{pts:P[];color:string;dash:string;weight:number}[]=[], dots:{pt:P;color:string}[]=[],fills:{pts:P[];color:string}[]=[]
 const keys:{color:string;label:string}[]=[]
 const add=(label:string,color:string,pts:P[],dash='',weight=2.8)=>{
  lines.push({pts,color,dash,weight})
  if(label)keys.push({label,color})
 }
 const point=(a:number,b:number,color:string)=>dots.push({pt:[a,b],color})
 const fill=(pts:P[],color:string)=>fills.push({pts,color})
 let lo=-2,hi=2,min=-4,max=4,drag='x',cursor=x,axis='x',note=''
 let l=53,u=595,t=14,v=190
 const grid=(count:number,fn:(f:number)=>P)=>Array.from({length:count+1},(_,j)=>fn(j/count))
 function curve(key:string,label:string,color:string,dash='',arg='x'){
  add(label,color,grid(id==='S01'?640:240,f=>{
    const a=Math.min(hi,Math.max(lo,lo+(hi-lo)*f))
    return [a,probe(id,{[arg]:a},p)[key]]
  }),dash)
 }
 function guide(a:number,b:number,c:number,d:number){add('',ink,[[a,b],[c,d]],'4 5',1)}
 switch(id){
  case 'S01':{
   hi=zoom.value?Math.min(1,Math.max(.02,Math.abs(x)*1.4)):1
   lo=-hi;max=hi*hi*1.06;min=-max
   curve('lower','−x²',green,'5 3');curve('upper','x²',orange,'5 3');curve('value','f(x)',blue)
   add('',ink,[[x,-x*x],[x,x*x]],'',2)
   point(x,x*x,orange);point(x,-x*x,green);point(x,r.value!,blue)
   break
  }
  case 'S02':{
   lo=0;hi=2;min=-1;max=4;drag='h';cursor=1+h
   curve('curve','曲线',blue);curve('tangent','切线',green,'6 4')
   add('误差',orange,[[cursor,1+r.dy!],[cursor,1+r.delta!]],'',4)
   point(1,1,ink);point(cursor,1+r.dy!,green);point(cursor,1+r.delta!,blue);break
  }
  case 'S03':{
   lo=-4;hi=4
   max=Math.max(1.5,Math.min(11,1.3*Math.abs(r.approx!)));min=-max
   curve('exact','sin x',blue);curve('approx','P'+n+'(x)',orange,'6 3')
   guide(x,r.exact!,x,r.approx!);point(x,r.exact!,blue);point(x,r.approx!,orange)
   note='以 0 为中心，横轴单位为弧度。图中只显示当前纵轴范围内的曲线。';break
  }
  case 'S04':{
   lo=-3;hi=2;min=-4;max=5;drag=''
   curve('curve','f(x)',blue)
   if(r.current!==null){
    const a=r.current,b=probe(id,{x:a},p).curve,m=r.slope!
    add('当前切线',orange,[[lo,b+m*(lo-a)],[hi,b+m*(hi-a)]])
    guide(a,0,a,b);point(a,b,blue);point(a,0,ink)
    if(r.next!==null)point(r.next,0,orange)
   }
   note=p.seed==='flat'?'初始切线水平，无法得到下一个迭代点。换个初值试试。':'深色点是当前横坐标，橙点是切线与横轴的交点。'
   break
  }
  case 'S05':{
   min=-12;max=12;curve('curve','f(x)',blue);curve('first','一阶导数',green,'6 3');curve('second','二阶导数',orange,'3 3')
   point(x,r.value!,blue);point(x,r.slope!,green);point(x,r.bend!,orange);break
  }
  case 'S06':{
   max=7;curve('baseline','c = 0',green,'6 4');curve('primitive','原函数',blue)
   const y=r.value!,m=r.slope!
   add('当前切线',orange,[[x-.6,y-.6*m],[x+.6,y+.6*m]]);point(x,y,blue);break
  }
  case 'S07':{
   lo=-1;hi=1;max=Number(p.a)**3/3*1.1;min=-max
   curve('wrong','漏掉换元因子',orange,'6 4');curve('primitive','正确的原函数',blue)
   point(x,probe(id,{x},p).wrong,orange);point(x,r.value!,blue);break
  }
  case 'S08':{
   drag='';lo=min=0;hi=Math.max(1,x+h)*1.04;max=Math.max(1,(x+h)**2)*1.04
   const m=x+h,b=x*x,d=m*m
   const rect=(x0:number,y0:number,x1:number,y1:number,color:string,label:string)=>{
    const pts:P[]=[[x0,y0],[x0,y1],[x1,y1],[x1,y0],[x0,y0]]
    fill(pts,color);add(label,color,pts,'',1.5)
   }
   rect(0,0,x,b,ink,'原面积');rect(x,0,m,b,blue,'vΔu');rect(0,b,x,d,green,'uΔv');rect(x,b,m,d,orange,'角块')
   note='横边 u=x，竖边 v=x²。橙色角块的边长是 Δu 和 Δv。';axis='u';break
  }
  case 'S09':{
   lo=0;hi=3;min=-1;max=2;drag='b';cursor=num('b')
   const w=Math.min(1,cursor)
   fill([[0,0],[0,-1],[w,w-1],[w,0]],orange)
   if(cursor>1)fill([[1,0],[cursor,cursor-1],[cursor,0]],green)
   curve('integrand','被积函数',blue);curve('accumulation','累积量 F(x)',green,'6 3')
   point(cursor,r.rate!,blue);point(cursor,r.sum!,green);break
  }
  case 'S10':{
   l=208;u=384;lo=min=0;hi=max=1;drag=''
   const arc=(j:number):P=>{const {x,y}=probe(id,{t:j},p);return [x,y]}
   add('圆弧',blue,grid(120,arc),'',4)
   const points=grid(n,arc);add('内接折线',orange,points,'',2)
   if(n<=16)points.forEach(([a,b])=>point(a,b,orange))
   note='半径为 1。每一小段用弦替代圆弧。';break
  }
  case 'S11':{
   lo=0;hi=6;min=-80;max=160;drag='t';cursor=num('t');axis='t'
   curve('size','鱼群数量',blue,'','t');curve('speed','增长率',orange,'','t')
   add('容量 100',green,[[0,100],[6,100]],'7 4')
   point(cursor,r.size!,blue);point(cursor,r.speed!,orange);break
  }
  case 'S12':{
   lo=0;hi=Math.max(8,n);axis='k';cursor=n;drag='n'
   const data=Array.from({length:n},(_,i)=>probe(id,{k:i+1},p))
   max=Math.max(2.2,...data.map(v=>v.sum*1.12));min=p.r===-1?-1.3:p.r===-.5?-.75:0
   for(const [key,color,label] of [['sum',blue,'部分和'],['term',orange,'第 k 项']]){
    const points=data.map((d,i):P=>[i+1,d[key]])
    add(label,color,points,'2 5',1.6)
    points.forEach(([a,b])=>point(a,b,color))
   }
   if(r.limit!==null)add('和的极限',green,[[0,r.limit],[hi,r.limit]],'6 4',2)
   note='点对应正整数项数，虚线只用来帮助辨认趋势。';break
  }
 }
 if(drag)guide(cursor,min,cursor,max)
 const X=(a:number)=>l+(a-lo)*(u-l)/(hi-lo),Y=(b:number)=>v-(b-min)*(v-t)/(max-min)
 const coords=(ps:P[])=>ps.map(([a,b])=>X(a).toFixed(3)+','+Y(b).toFixed(3)).join(' ')
 const ticks=(a:number,b:number,n:number)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
 const xs=id==='S12'?Array.from(new Set(ticks(0,hi,4).map(Math.round))):ticks(lo,hi,id==='S04'?5:4)
 const ys=ticks(min,max,id==='S02'?5:id==='S09'?3:id==='S11'?6:4)
 return {lines,dots,fills,keys,X,Y,coords,lo,hi,l,u,t,v,drag,axis,xs,ys,note}
})
const tick=(x:number)=>String(+x.toPrecision(3)).replace('-','−')
function move(e:PointerEvent){
 const g=series.value,mat=svg.value?.getScreenCTM()
 if(!mat||props.locked||!g.drag||!dragging.value)return
 const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(mat.inverse())
 const x=g.lo+(pos.x-g.l)/(g.u-g.l)*(g.hi-g.lo)
 emit('slide',g.drag,x-(g.drag==='h'?1:0))
}
function down(e:PointerEvent){
 if(props.locked||!series.value.drag||e.button!==0)return
 svg.value?.setPointerCapture(e.pointerId);dragging.value=true;move(e)
}
</script>
<template>
<div class="plotbox">
 <svg class="labplot" :class="{drag:series.drag&&!locked}" viewBox="0 0 620 218" ref="svg" role="img" :aria-label="series.keys.map(k=>k.label).join('、')+'。读数见图下方。'"
 @pointerdown="down" @pointermove="move" @lostpointercapture="dragging=false" @pointercancel="dragging=false" @pointerup="dragging=false">
  <defs><clipPath id="lab-a-clip"><rect :x="series.l-5" :y="series.t-5" :width="series.u-series.l+10" :height="series.v-series.t+10"/></clipPath></defs>
  <g v-for="a in series.xs" :key="'x'+a">
   <line class="grid" :x1="series.X(a)" :x2="series.X(a)" :y1="series.t" :y2="series.v"/>
   <text class="tick" :x="series.X(a)" y="209" text-anchor="middle">{{tick(a)}}</text>
  </g>
  <g v-for="b in series.ys" :key="'y'+b">
   <line class="grid" :x1="series.l" :x2="series.u" :y1="series.Y(b)" :y2="series.Y(b)"/>
   <text class="tick" :x="series.l-7" :y="series.Y(b)+4" text-anchor="end">{{tick(b)}}</text>
  </g>
  <line class="axis" :x1="series.X(0)" :x2="series.X(0)" :y1="series.t" :y2="series.v"/>
  <line class="axis" :x1="series.l" :x2="series.u" :y1="series.Y(0)" :y2="series.Y(0)"/>
  <text :x="series.u+12" :y="series.Y(0)+4">{{series.axis}}</text>
  <g clip-path="url(#lab-a-clip)">
   <polygon v-for="(f,i) in series.fills" :key="'f'+i" :points="series.coords(f.pts)" :fill="f.color" fill-opacity=".24"/>
   <polyline v-for="(s,i) in series.lines" :key="'s'+i" :points="series.coords(s.pts)" :stroke="s.color" :stroke-dasharray="s.dash||undefined" :stroke-width="s.weight" fill="none" stroke-linejoin="round"/>
   <circle v-for="(d,i) in series.dots" :key="'d'+i" :cx="series.X(d.pt[0])" :cy="series.Y(d.pt[1])" :fill="d.color" :r="id==='S12'?3.7:5" stroke="var(--plot)" stroke-width="1.2"/>
  </g>
 </svg>
 <div class="keyline"><span v-for="k in series.keys" :key="k.label"><i class="swatch" :style="{background:k.color}"></i>{{k.label}}</span>
 <button class="soft" v-if="id==='S01'" @click="zoom=!zoom">{{zoom?'看全图':'放大观察点'}}</button></div>
</div>
<div class="scope-note" v-if="series.note">{{series.note}}</div>
</template>
