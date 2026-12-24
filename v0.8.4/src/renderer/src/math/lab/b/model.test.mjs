import test from 'node:test'
import assert from 'node:assert/strict'
import { sample, probe } from './model.mjs'

function close(actual, expected, label = '') {
  assert.equal(typeof actual, 'number', label)
  assert.ok(Number.isFinite(actual), label)
  assert.ok(Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)), `${label}: ${actual} != ${expected}`)
}
function readings(id, p, expected) {
  const result = sample(id, Object.freeze({ ...p }))
  assert.deepEqual(Object.keys(result), ['readings'])
  assert.deepEqual(Object.keys(result.readings).sort(), Object.keys(expected).sort())
  for (const [key, value] of Object.entries(expected)) close(result.readings[key], value, `${id}.${key}`)
  return result
}
function channels(id, q, p, expected) {
  const result = probe(id, Object.freeze({ ...q }), Object.freeze({ ...p }))
  assert.deepEqual(Object.keys(result).sort(), Object.keys(expected).sort())
  for (const [key, value] of Object.entries(expected)) close(result[key], value, `${id}.${key}`)
  return result
}
function invalid(id, p, q, paramCases, qCases) {
  for (const bad of [null, undefined, [], false, 0, '1', { ...p, extra: 1 }]) {
    assert.throws(() => sample(id, bad), e => e instanceof TypeError || e instanceof RangeError)
    assert.throws(() => probe(id, q, bad), e => e instanceof TypeError || e instanceof RangeError)
  }
  const inherited = Object.assign(Object.create({ inherited: 1 }), p)
  assert.throws(() => sample(id, inherited), TypeError)
  assert.throws(() => probe(id, q, inherited), TypeError)
  for (const [key, values] of Object.entries(paramCases)) for (const value of values) {
    const bad = { ...p, [key]: value }
    assert.throws(() => sample(id, bad), e => e instanceof TypeError || e instanceof RangeError, `${id} params.${key}=${String(value)}`)
    assert.throws(() => probe(id, q, bad), e => e instanceof TypeError || e instanceof RangeError, `${id} probe params.${key}`)
  }
  for (const bad of [null, undefined, [], false, 0, '1', { ...q, extra: 1 }]) assert.throws(() => probe(id, bad, p), e => e instanceof TypeError || e instanceof RangeError)
  for (const [key, values] of Object.entries(qCases)) for (const value of values) {
    assert.throws(() => probe(id, { ...q, [key]: value }, p), e => e instanceof TypeError || e instanceof RangeError, `${id} q.${key}=${String(value)}`)
  }
  for (const badId of [null, 'NO', 'toString', '__proto__', {}, [], 0]) {
    assert.throws(() => sample(badId, p), e => e instanceof TypeError || e instanceof RangeError)
    assert.throws(() => probe(badId, q, p), e => e instanceof TypeError || e instanceof RangeError)
  }
}

test('S13 圆锥扇形体积与旋转参数', () => {
  // 整圈 h=2 的体积是 8π/3；半圈恰为一半，θ=0 与 2π 的侧面点一致。
  for (const p of [{deg:0,h:2},{deg:180,h:2},{deg:360,h:2},{deg:360,h:1},{deg:90,h:3},{deg:0,h:1},{deg:360,h:3}]) {
    const full=Math.PI*p.h**3/3
    readings('S13',p,{volume:p.deg/360*full,radius:p.h,full})
  }
  channels('S13',{t:0.5,u:0.25},{deg:180,h:2},{x:1,y:Math.cos(Math.PI/4),z:Math.sin(Math.PI/4)})
  const start=channels('S13',{t:0.5,u:0},{deg:360,h:2},{x:1,y:1,z:0})
  const end=channels('S13',{t:0.5,u:1},{deg:360,h:2},{x:1,y:1,z:0})
  for (const key of ['x','y','z']) close(start[key],end[key],`full turn ${key}`)
  invalid('S13',{deg:180,h:2},{t:0,u:0},{deg:[-1,361,NaN,Infinity,'180'],h:[0,4]}, {t:[-0.1,1.1,NaN],u:[-1,2]})
})

test('S14 向量投影与叉积方向', () => {
  // θ=±90° 时点积为0，叉积z分量符号相反而平行四边形面积同为6。
  for (const deg of [0,60,-60,90,-90,180,-180]) {
    const a=deg*Math.PI/180, bx=3*Math.cos(a), by=3*Math.sin(a), cross=6*Math.sin(a)
    readings('S14',{deg},{dot:6*Math.cos(a),crossZ:cross,area:Math.abs(cross),bx,by})
  }
  channels('S14',{u:0.5,v:1},{deg:90},{x:1,y:3,z:0})
  channels('S14',{u:1,v:0},{deg:-60},{x:2,y:0,z:0})
  invalid('S14',{deg:60},{u:0,v:0},{deg:[-181,181,NaN,Infinity,'60']},{u:[-1,2,NaN],v:[-1,2]})
})

test('S15 法向量与平面距离', () => {
  // 法向量(-a,0,1) 与任意平面切向量(1,0,a)、(0,1,0) 点积均为0。
  for (const p of [{a:0,c:1},{a:1,c:1},{a:1,c:-1},{a:-2,c:1},{a:-2,c:-2},{a:2,c:2}]) {
    const {a,c}=p
    readings('S15',p,{height:a+c,distance:Math.abs(c)/Math.sqrt(a*a+1),nx:-a,ny:0,nz:1})
    close((-a)*1+1*a,0,'normal·x-tangent')
  }
  channels('S15',{x:2,y:-2},{a:-1,c:0.5},{z:-1.5})
  channels('S15',{x:-2,y:2},{a:2,c:-2},{z:-6})
  invalid('S15',{a:0,c:1},{x:0,y:0},{a:[-3,3,NaN,Infinity,'0'],c:[-3,3,NaN,Infinity,'1']},{x:[-3,3,NaN],y:[-3,3]})
})

test('S16 球面水平截圆及极点退化', () => {
  // h=±2 时截面半径与面积都为0；h=0 是半径2的大圆，h=±1 的面积为3π。
  for (const h of [-2,-1,0,1,2]) {
    const radius=Math.sqrt(4-h*h)
    readings('S16',{h},{radius,area:Math.PI*(4-h*h)})
    channels('S16',{t:0.25},{h},{x:0,y:radius,z:h})
    channels('S16',{t:0.5},{h},{x:-radius,y:0,z:h})
  }
  invalid('S16',{h:0},{t:0},{h:[-2.1,2.1,NaN,Infinity,'0']},{t:[-0.1,1.1,NaN]})
})

test('S17 两条切向分别得到偏导', () => {
  // 基点(a,1)处值=a²+2a，沿x斜率2a+2，沿y斜率2a；a=−1 时前者为0、后者为−2。
  for (const axis of ['x','y']) for (const a of [-2,-1,0,1,2]) {
    const dx=2*a+2, dy=2*a
    readings('S17',{axis,a},{value:a*a+2*a,dx,dy,slope:axis==='x'?dx:dy})
  }
  channels('S17',{x:2,y:-1},{axis:'y',a:0},{z:0})
  channels('S17',{x:-2,y:2},{axis:'x',a:1},{z:-4})
  invalid('S17',{axis:'x',a:1},{x:0,y:0},{axis:['X',true,0],a:[-3,3,NaN,Infinity,'1']},{x:[-3,3,NaN],y:[-3,3]})
})

test('S18 梯度投影与零梯度', () => {
  // a=1, θ=0 时方向导数−2，θ=180°为2；a=0 时梯度和所有方向导数均为0。
  for (const deg of [-180,-90,0,90,180]) for (const a of [-2,-1,0,1,2]) {
    const angle=deg*Math.PI/180
    readings('S18',{deg,a},{height:4-a*a,gx:-2*a,gy:0,direction:-2*a*Math.cos(angle),maxRate:2*Math.abs(a)})
  }
  channels('S18',{x:2,y:-1},{deg:45,a:1},{z:-1})
  channels('S18',{x:0,y:0},{deg:0,a:0},{z:4})
  invalid('S18',{deg:0,a:0},{x:0,y:0},{deg:[-181,181,NaN,Infinity,'0'],a:[-3,3,NaN,Infinity,'0']},{x:[-3,3,NaN],y:[-3,3]})
})

test('S19 两轴截线与 Hessian 判别式', () => {
  // b=1 是碗且 det=4，b=−1 是马鞍且 det=−4，b=0 时沿y恒为0、det=0。
  for (const b of [-2,-1,0,0.5,1,2]) for (const t of [0.1,0.5,1]) readings('S19',{b,t},{alongX:t*t,alongY:b*t*t,det:4*b})
  channels('S19',{x:2,y:-1},{b:-1,t:1},{z:3})
  channels('S19',{x:-2,y:2},{b:0.5,t:0.5},{z:6})
  invalid('S19',{b:0,t:1},{x:0,y:0},{b:[-3,3,NaN,Infinity,'0'],t:[0,1.1,NaN]},{x:[-3,3,NaN],y:[-3,3]})
})

test('S20 左角点与中点柱和逼近体积', () => {
  // 逐项独立双重求和；n=1 时 left=0、mid=1/2，n=32 用来校验趋近 2/3。
  const direct=(n,pick)=>{let sum=0;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=(i+(pick==='mid'?0.5:0))/n,y=(j+(pick==='mid'?0.5:0))/n;sum+=(x*x+y*y)/(n*n)}return sum}
  for (const n of [1,2,4,8,32]) for (const pick of ['left','mid']) {
    const sum=direct(n,pick)
    readings('S20',{n,pick},{sum,exact:2/3,error:Math.abs(sum-2/3),count:n*n})
  }
  channels('S20',{x:0.25,y:0.75},{n:1,pick:'left'},{z:0.625})
  channels('S20',{x:1,y:1},{n:32,pick:'mid'},{z:2})
  invalid('S20',{n:1,pick:'left'},{x:0,y:0},{n:[0,33,1.5,NaN,Infinity,'1'],pick:['LEFT',true,0]},{x:[-0.1,1.1,NaN],y:[-0.1,1.1]})
})

test('S21 横切竖切面积均为六分之一', () => {
  // ∫₀¹(x−x²)dx=1/6；换序后 ∫₀¹(√y−y)dy=1/6，两类切片宽都非负。
  for (const axis of ['x','y']) for (const a of [0,0.25,0.5,1]) {
    const lo=axis==='x'?a*a:a, hi=axis==='x'?a:Math.sqrt(a)
    readings('S21',{axis,a},{lo,hi,width:hi-lo,area:1/6})
  }
  channels('S21',{t:0.25},{axis:'x',a:1},{lo:1/16,hi:0.25})
  channels('S21',{t:0.25},{axis:'y',a:0},{lo:0.25,hi:0.5})
  invalid('S21',{axis:'x',a:0.25},{t:0.5},{axis:['z',true,0],a:[-0.1,1.1,NaN,Infinity,'0.5']},{t:[-0.1,1.1,NaN]})
})

test('S22 扇环精确面积与一阶近似误差', () => {
  // exact−approx=θ·dr²/2；r=0 时 exact=θdr²/2、approx=0，不丢掉有限增量项。
  for (const p of [{r:0,dr:0.5,deg:30},{r:1,dr:0.5,deg:30},{r:1,dr:0.1,deg:30},{r:2,dr:0.1,deg:30},{r:3,dr:1,deg:90},{r:0,dr:0.01,deg:1}]) {
    const theta=p.deg*Math.PI/180, exact=((p.r+p.dr)**2-p.r**2)*theta/2, approx=p.r*p.dr*theta
    readings('S22',p,{exact,approx,error:theta*p.dr*p.dr/2})
  }
  channels('S22',{u:0.5,v:0.5},{r:1,dr:0.5,deg:90},{x:1.25*Math.cos(Math.PI/4),y:1.25*Math.sin(Math.PI/4)})
  channels('S22',{u:1,v:1},{r:0,dr:1,deg:90},{x:0,y:1})
  invalid('S22',{r:0,dr:0.5,deg:30},{u:0,v:0},{r:[-1,3.1,NaN,Infinity,'0'],dr:[0,1.1,NaN,Infinity,'0.5'],deg:[0,91,NaN,Infinity,'30']},{u:[-0.1,1.1,NaN],v:[-0.1,1.1]})
})

test('S23 路径反向使积分变号并交换端点', () => {
  // ∫₀¹ s·k s^(k−1)ds=k/(k+1)；反向参数化导数带负号，所以功变为相反数。
  for (const k of [1,2,3,4]) for (const reverse of [false,true]) {
    readings('S23',{k,reverse},{work:(reverse?-1:1)*k/(k+1),startX:reverse?1:0,endX:reverse?0:1})
    for (const t of [0,0.25,1]) {const s=reverse?1-t:t;channels('S23',{t},{k,reverse},{x:s,y:s**k,fx:0,fy:s})}
  }
  invalid('S23',{k:1,reverse:false},{t:0},{k:[0,5,1.5,NaN,Infinity,'1'],reverse:['true',0,null]},{t:[-0.1,1.1,NaN]})
})

test('S24 Green 公式对应定向线积分', () => {
  // 旋度为2，line=2·sign·πr²；反向只改变线积分和带向面积，普通面积不变。
  for (const r of [0.1,0.5,1,2,3]) for (const sign of [1,-1]) {
    const area=Math.PI*r*r, signedArea=sign*area
    readings('S24',{r,sign},{line:2*signedArea,curl:2,area,signedArea})
    for (const t of [0,0.25,0.5,1]) {
      const theta=sign*2*Math.PI*t,x=r*Math.cos(theta),y=r*Math.sin(theta)
      channels('S24',{t},{r,sign},{x,y,fx:-y,fy:x})
    }
  }
  invalid('S24',{r:1,sign:1},{t:0},{r:[0,3.1,NaN,Infinity,'1'],sign:[0,-2,'1',null]},{t:[-0.1,1.1,NaN]})
})

test('跨场景完整对象校验、观察坐标分离与结果稳定', () => {
  // sample 使用 params 的观察量，probe 使用 q 的取样量；再次调用不会改动先前返回对象。
  const p=Object.freeze({axis:'x',a:0.5}), old=sample('S21',p)
  assert.deepEqual(probe('S21',{t:0.25},p),{lo:1/16,hi:0.25})
  assert.deepEqual(probe('S21',{t:1},p),{lo:1,hi:1})
  sample('S21',Object.freeze({axis:'y',a:1}))
  assert.deepEqual(old,{readings:{lo:0.25,hi:0.5,width:0.25,area:1/6}})
  assert.throws(()=>sample('S21',{axis:'x'}),TypeError)
  assert.throws(()=>probe('S21',{t:0.5},{axis:'x'}),TypeError)
  assert.throws(()=>sample('S21',Object.assign(Object.create(null),{axis:'x',a:0})),TypeError)
  assert.throws(()=>sample('S21',Object.defineProperty({axis:'x'},'a',{value:0})),TypeError)
  assert.throws(()=>sample('S21',{axis:'x',a:0,[Symbol('extra')]:1}),TypeError)
  const accessor={axis:'x'};Object.defineProperty(accessor,'a',{enumerable:true,get(){throw new Error('getter must not run')}})
  assert.throws(()=>sample('S21',accessor),TypeError)
  for (const bad of [true,'0',NaN,Infinity,-Infinity]) assert.throws(()=>sample('S13',{deg:bad,h:2}),e=>e instanceof TypeError||e instanceof RangeError)
})
