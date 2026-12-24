import {test} from 'node:test'
import assert from 'node:assert/strict'
import {probe,sample} from '../src/renderer/src/math/lab/b/model.mjs'
function near(x,y,t=1e-8){assert.ok(Math.abs(x-y)<=t*Math.max(1,Math.abs(y)),x+' vs '+y)}
const read=(id,p)=>sample(id,p).readings
const seq=n=>Array.from({length:n},(_,i)=>i)
test('S13–16 · 横截面积积分、向量恒等式、法向量、球面截线',()=>{
 for(const deg of [0,43,90,176,304,360]){
  const h=2.75,area=t=>{const {x}=probe('S13',{u:.5,t},{deg,h});return Math.PI*deg*x*x/360}
  near(read('S13',{deg,h}).volume,h*(area(0)+4*area(.5)+area(1))/6)
  const {dot,area:S,crossZ}=read('S14',{deg:deg-180})
  near(dot**2+S**2,36);near(S,Math.abs(crossZ))
 }
 for(const a of [-2,-.8,0,1,2])for(const c of [-1,1,1.5]){
  const x=-a*c/(1+a*a),{z}=probe('S15',{x,y:0},{a,c}),d=read('S15',{a,c})
  near(d.distance,Math.hypot(x,z));near(x+a*z,0)
 }
 for(const h of [-2,-1.45,0,1,2])for(const i of seq(16)){
  const {x,y,z}=probe('S16',{t:i/16},{h})
  near(x*x+y*y+z*z,4);near(z,h)
  near(Math.PI*(x*x+y*y),read('S16',{h}).area)
 }
})
test('S17–19 · 以截线数值差分复核导数和退化曲面',()=>{
 for(const a of [-1.6,-.5,0,1,1.9]){
  for(const axis of ['x','y']){
   const F=t=>probe('S17',{x:a+(axis==='x'?t:0),y:1+(axis==='y'?t:0)},{axis,a}).z
   near(read('S17',{a,axis}).slope,(F(.01)-F(-.01))/.02)
  }
  for(const deg of [-180,-50,0,26,90,180]){
   const F=t=>probe('S18',{x:a+t*Math.cos(deg*Math.PI/180),y:t*Math.sin(deg*Math.PI/180)},{a,deg}).z
   near(read('S18',{a,deg}).direction,(F(.01)-F(-.01))/.02)
  }
  const p={b:a,t:.25},U=(x,y)=>probe('S19',{x,y},p).z
  near(read('S19',p).det,(U(-1,0)+U(1,0))*(U(0,-1)+U(0,1)))
 }
})
test('S20–22 · 对全部柱体求和，切片积分和扇环中点半径',()=>{
 for(const n of seq(32).map(i=>i+1))for(const pick of ['left','mid']){
  let sum=0
  const pos=i=>(i+(pick==='mid' ? .5 : 0))/n
  for(const i of seq(n))for(const j of seq(n))sum+=probe('S20',{x:pos(i),y:pos(j)},{n,pick}).z
  near(sum/n/n,read('S20',{n,pick}).sum)
 }
 for(const axis of ['x','y']){
  let sum=0
  for(const i of seq(20000)){
   const {hi,lo}=probe('S21',{t:(i+.5)/20000},{a:0,axis})
   sum+=(hi-lo)/20000
  }
  near(sum,read('S21',{a:.8,axis}).area,1e-7)
 }
 for(const r of [0,.1,2,3])for(const dr of [.01,.1,1]){
  const d=read('S22',{r,dr,deg:73})
  near(d.exact,Math.PI*73/180*(r+dr/2)*dr)
  near(d.error,Math.PI*73/360*dr*dr)
 }
})
test('S23–24 · 逐段累加向量场做功并检验反向',()=>{
 const work=(id,p)=>{
  let before=probe(id,{t:0},p),sum=0
  for(let i=1;i<=8000;i++){
   const v=probe(id,{t:i/8000},p)
   sum+=((v.fx+before.fx)*(v.x-before.x)+(v.fy+before.fy)*(v.y-before.y))/2
   before=v
  }
  return sum
 }
 for(const reverse of [true,false])for(const k of [1,2,3,4]){
  const p={reverse,k};near(read('S23',p).work,work('S23',p),1e-6)
 }
 for(const r of [.1,1.2,3])for(const sign of [1,-1]){
  const p={r,sign};near(read('S24',p).line,work('S24',p),1e-6)
 }
})
