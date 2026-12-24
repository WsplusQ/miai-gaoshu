import test from 'node:test'
import assert from 'node:assert/strict'
import {sample,probe} from '../src/renderer/src/math/lab/a/model.mjs'
const near=(v,u,t=1e-9)=>assert.ok(Number.isFinite(v)&&Math.abs(v-u)<=t*Math.max(1,Math.abs(u)),v+' vs '+u)
const get=(id,p)=>sample(id,p).readings
test('S01 S02 S05：夹逼边界、增量与独立差分',()=>{
 for(let i=-100;i<=100;i++){
  const x=i/100,h=.0001
  assert.ok(Math.abs(probe('S01',{x},{x:0}).value)<=x*x)
  const d=get('S02',{h:x})
  near(d.delta-d.dy,x*x)
  const f=z=>probe('S05',{x:z},{x:0}).curve
  near(get('S05',{x}).slope,(f(x+h)-f(x-h))/(2*h)-h*h)
  near(get('S05',{x}).bend,(f(x+h)+f(x-h)-2*f(x))/(h*h),2e-7)
 }
})
test('S03：系数递推与 S04：两点循环、负根、切线横截点',()=>{
 for(const x of [-4,-3.1,-1,0,2.2,4]){
  let v=x,sum=0
  for(let n=1;n<=11;n+=2){
   sum+=v;near(get('S03',{x,n}).approx,sum)
   v*=-x*x/((n+1)*(n+2))
  }
 }
 for(let k=0;k<=8;k++){
  near(get('S04',{seed:0,k}).current,k%2)
  const d=get('S04',{seed:-2,k})
  near((d.next-d.current)*d.slope+probe('S04',{x:d.current},{seed:1,k:0}).curve,0)
 }
 near(get('S04',{seed:-2,k:8}).current,-1.7692923542386314)
})
test('S06–S09：逐点反向求导、矩形面积守恒与有向梯形',()=>{
 for(let j=-9;j<=9;j++){
  const x=j/10,h=1e-5,b=x+1
  for(const [id,p] of [['S06',{c:2,x}],['S07',{a:5,x}]]){
   const F=x=>probe(id,{x},p).primitive
   near((F(x+h)-F(x-h))/(2*h),get(id,p).slope,2e-8)
  }
  const d=get('S08',{x:b,h:.25})
  near(d.total,d.stripU+d.stripV+d.corner)
  near(get('S09',{b}).sum,b*((b-1)-1)/2)
 }
})
test('S10：逐段量取弦长，S11：解析解满足增长方程，S12：等比恒等式',()=>{
 for(let n=1;n<=128;n++){
  let u={x:1,y:0},L=0
  for(let i=1;i<=n;i++){
   const v=probe('S10',{t:i/n},{n})
   L+=Math.hypot(v.x-u.x,v.y-u.y);u=v
  }
  near(get('S10',{n}).length,L)
 }
 for(const p of [10,50,100,120,150])for(const t of [.2,1,4,5.9]){
  const h=1e-4,F=t=>get('S11',{p,t}).size
  near((F(t+h)-F(t-h))/(2*h),get('S11',{p,t}).speed,1e-7)
 }
 for(const r of [-1,-.5,.5,1,1.25])for(let n=1;n<=32;n++){
  const v=get('S12',{r,n})
  near(v.sum,r===1?n:(1-r**n)/(1-r))
  if(Math.abs(r)>=1)assert.equal(v.limit,null)
 }
})
