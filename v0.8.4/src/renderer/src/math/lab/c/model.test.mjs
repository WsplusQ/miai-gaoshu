import test from 'node:test'
import assert from 'node:assert/strict'
import { sample, probe } from './model.mjs'

function close(actual, expected, label = '') {
  assert.equal(typeof actual, 'number', `${label} type`)
  assert.ok(Number.isFinite(actual), `${label} finite`)
  assert.ok(Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)), `${label}: expected ${expected}, got ${actual}`)
}
function checkReadings(id, p, expected) {
  const out = sample(id, Object.freeze(structuredClone(p)))
  assert.equal(Object.getPrototypeOf(out), Object.prototype, `${id} sample plain object`)
  assert.deepEqual(Object.keys(out), ['readings'], `${id} sample envelope`)
  assert.equal(Object.getPrototypeOf(out.readings), Object.prototype, `${id} readings plain object`)
  assert.deepEqual(Object.keys(out.readings).sort(), Object.keys(expected).sort(), `${id} readings keys`)
  for (const [key, value] of Object.entries(expected)) {
    if (value === null) assert.equal(out.readings[key], null, `${id}.${key}`)
    else close(out.readings[key], value, `${id}.${key}`)
  }
  return out
}
function checkProbe(id, q, p, expected) {
  const out = probe(id, Object.freeze(structuredClone(q)), Object.freeze(structuredClone(p)))
  assert.equal(Object.getPrototypeOf(out), Object.prototype, `${id} probe plain object`)
  assert.deepEqual(Object.keys(out).sort(), Object.keys(expected).sort(), `${id} probe keys`)
  for (const [key, value] of Object.entries(expected)) {
    if (value === null) assert.equal(out[key], null, `${id}.${key}`)
    else close(out[key], value, `${id}.${key}`)
  }
  return out
}
function assertRejects(id, p, q, badParams, badQs) {
  for (const bad of [null, undefined, [], false, 0, '', {}, { ...p, extra: 1 }]) {
    assert.throws(() => sample(id, bad), e => e instanceof TypeError || e instanceof RangeError, `${id} sample rejects malformed params`)
    assert.throws(() => probe(id, q, bad), e => e instanceof TypeError || e instanceof RangeError, `${id} probe rejects malformed params`)
  }
  for (const [key, values] of Object.entries(badParams)) for (const value of values) {
    const input = { ...p, [key]: value }
    assert.throws(() => sample(id, input), e => e instanceof TypeError || e instanceof RangeError, `${id} sample rejects ${key}=${String(value)}`)
    assert.throws(() => probe(id, q, input), e => e instanceof TypeError || e instanceof RangeError, `${id} probe rejects params ${key}=${String(value)}`)
  }
  for (const key of Object.keys(p)) {
    const missing = { ...p }; delete missing[key]
    assert.throws(() => sample(id, missing), e => e instanceof TypeError || e instanceof RangeError, `${id} sample rejects missing ${key}`)
    assert.throws(() => probe(id, q, missing), e => e instanceof TypeError || e instanceof RangeError, `${id} probe rejects missing params ${key}`)
  }
  for (const bad of [null, undefined, [], false, 0, '', {}, { ...q, extra: 1 }]) assert.throws(() => probe(id, bad, p), e => e instanceof TypeError || e instanceof RangeError, `${id} rejects malformed q`)
  for (const key of Object.keys(q)) {
    const missing = { ...q }; delete missing[key]
    assert.throws(() => probe(id, missing, p), e => e instanceof TypeError || e instanceof RangeError, `${id} rejects missing q.${key}`)
  }
  for (const [key, values] of Object.entries(badQs)) for (const value of values) assert.throws(() => probe(id, { ...q, [key]: value }, p), e => e instanceof TypeError || e instanceof RangeError, `${id} rejects q ${key}=${String(value)}`)
  for (const badId of [null, undefined, 'NO', id.toLowerCase(), 'toString', '__proto__', {}, [], 0]) {
    assert.throws(() => sample(badId, p), e => e instanceof TypeError || e instanceof RangeError)
    assert.throws(() => probe(badId, q, p), e => e instanceof TypeError || e instanceof RangeError)
  }
}
const realBad = [NaN, Infinity, -Infinity, '1', true, null, {}, []]

test('S25 弹簧做功是力位移图下三角面积', () => {
  // ∫₀ᵇ kx dx=kb²/2；b=2,k=2 时功4、末力矩形面积8，b=0 时三者为0。
  for (const p of [{k:2,b:0},{k:2,b:1},{k:2,b:2},{k:4,b:1},{k:1,b:0.5},{k:10,b:2}]) {
    checkReadings('S25',p,{force:p.k*p.b,work:p.k*p.b*p.b/2,box:p.k*p.b*p.b})
  }
  for (const x of [0,0.5,1,2]) checkProbe('S25',{x},{k:4,b:1},{force:4*x,work:2*x*x})
  const frozen=Object.freeze({k:2,b:1}), a=sample('S25',frozen), b=sample('S25',frozen)
  assert.notEqual(a,b); assert.deepEqual(a,b)
  assertRejects('S25',{k:2,b:1},{x:0},{k:[0,11,-1,realBad[0],realBad[1],realBad[2],'2',true],b:[-1,2.1,...realBad]},{x:[-0.1,2.1,...realBad]})
})

test('S26 解曲线满足初值与方向场微分方程', () => {
  // y=x+1+(c−1)eˣ 给出 y(0)=c；其导数1+(c−1)eˣ=y−x。场斜率只由 q 的(x,y)决定。
  const solution=(c,x)=>x+1+(c-1)*Math.exp(x)
  for (const p of [{c:0,x:0},{c:1,x:0},{c:1,x:1},{c:0,x:1},{c:-2,x:-1},{c:2,x:1}]) {
    const y=solution(p.c,p.x)
    checkReadings('S26',p,{value:y,slope:y-p.x})
    close(solution(p.c,0),p.c,'initial value')
    close(1+(p.c-1)*Math.exp(p.x),y-p.x,'ODE residual')
  }
  const c=1,p={c,x:0}
  checkProbe('S26',{x:0.5,y:2},p,{slope:1.5,solution:solution(c,0.5)})
  checkProbe('S26',{x:0.5,y:-3},p,{slope:-3.5,solution:solution(c,0.5)})
  assertRejects('S26',{c:0,x:0},{x:0,y:0},{c:[-2.1,2.1,...realBad],x:[-1.1,1.1,...realBad]},{x:[-1.1,1.1,...realBad],y:[-6.1,6.1,...realBad]})
})

function damped(b,t) {
  if (b === 0) return { position: Math.cos(t), velocity: -Math.sin(t) }
  if (b === 0.5) {
    const w=Math.sqrt(1-b*b), e=Math.exp(-b*t)
    return { position:e*(Math.cos(w*t)+b/w*Math.sin(w*t)), velocity:-e*Math.sin(w*t)/w }
  }
  if (b === 1) return { position:(1+t)*Math.exp(-t), velocity:-t*Math.exp(-t) }
  const w=Math.sqrt(b*b-1), r1=-b+w, r2=-b-w
  const A=-r2/(r1-r2), B=r1/(r1-r2)
  return { position:A*Math.exp(r1*t)+B*Math.exp(r2*t), velocity:A*r1*Math.exp(r1*t)+B*r2*Math.exp(r2*t) }
}
test('S27 阻尼振子解析位置速度与能量', () => {
  // b=0 的能量恒为1/2；任意正阻尼有 E′=−2b(y′)²≤0；b=1 的重根解是(1+t)e⁻ᵗ。
  for (const b of [0,0.5,1,2]) for (const t of [0,0.25,1,3,8]) {
    const v=damped(b,t)
    checkReadings('S27',{b,t},{...v,energy:(v.position*v.position+v.velocity*v.velocity)/2})
    if (b===0) close((v.position*v.position+v.velocity*v.velocity)/2,0.5,'undamped energy')
  }
  for (const b of [0,0.5,1,2]) {
    const q0=damped(b,0), q3=damped(b,3), q8=damped(b,8)
    checkProbe('S27',{t:0},{b,t:8},q0)
    checkProbe('S27',{t:3},{b,t:0},q3)
    if (b>0) assert.ok((q8.position**2+q8.velocity**2) <= (q3.position**2+q3.velocity**2)+1e-12, `energy decreases for b=${b}`)
  }
  assertRejects('S27',{b:0.5,t:1},{t:1},{b:[-1,0.25,3,'0.5',true,...realBad],t:[-0.1,8.1,...realBad]},{t:[-0.1,8.1,...realBad]})
})

test('S28 径向场通量等于散度乘球体积', () => {
  // F=a(x,y,z) 在半径r球面法向分量为 ar，面积4πr²；通量4πar³=3a·(4πr³/3)。
  for (const p of [{r:1,a:1},{r:2,a:1},{r:2,a:-1},{r:2,a:0},{r:0.25,a:2},{r:1.5,a:-2}]) {
    const volume=4*Math.PI*p.r**3/3
    checkReadings('S28',p,{flux:4*Math.PI*p.a*p.r**3,divergence:3*p.a,volume,normal:p.a*p.r})
    close(4*Math.PI*p.r**2*(p.a*p.r),3*p.a*volume,'divergence theorem')
  }
  for (const [u,v] of [[0,0],[0.25,0.5],[0.75,0.5],[1,1]]) {
    const p={r:2,a:-1}, theta=Math.PI*v, phi=2*Math.PI*u
    const x=p.r*Math.sin(theta)*Math.cos(phi), y=p.r*Math.sin(theta)*Math.sin(phi), z=p.r*Math.cos(theta)
    checkProbe('S28',{u,v},p,{x,y,z,fx:p.a*x,fy:p.a*y,fz:p.a*z})
  }
  assertRejects('S28',{r:1,a:1},{u:0,v:0},{r:[0,0.24,2.1,...realBad],a:[-2.1,2.1,...realBad]},{u:[-0.1,1.1,...realBad],v:[-0.1,1.1,...realBad]})
})

function geometric(x,n) {
  let sum=0, term=1
  for(let j=0;j<n;j++){ sum+=term; term*=x }
  return {sum,term:n===1?1:x**(n-1)}
}
test('S29 有限幂和与无穷级数极限分开判断', () => {
  // 逐项求幂：x=0,n=1 的首项仍是1而末项是1；|x|<1 才有 1/(1−x) 极限，x=±1 发散。
  for (const x of [0,0.5,-0.5,1,-1,1.25,-1.25,1.25-1e-8,-1.25+1e-8]) for (const n of [1,2,4,32]) {
    const {sum,term}=geometric(x,n), limit=Math.abs(x)<1?1/(1-x):null
    checkReadings('S29',{x,n},{sum,term,radius:1,limit})
  }
  const p={x:0.5,n:4}
  for (const x of [-1.25,-1,-0.5,0,0.5,1,1.25]) {
    const {sum,term}=geometric(x,4)
    checkProbe('S29',{x},p,{sum,term})
  }
  assertRejects('S29',{x:0,n:1},{x:0},{x:[-1.2501,1.2501,...realBad],n:[0,33,1.5,...realBad]},{x:[-1.2501,1.2501,...realBad]})
})

function fourier(n,u) {
  let sum=0
  for(let j=0;j<n;j++) sum+=Math.sin((2*j+1)*Math.PI*u)/(2*j+1)
  return 4*sum/Math.PI
}
function target(u) { return u===-1||u===0||u===1 ? 0 : Math.sign(u) }
test('S30 奇次谐波部分和奇对称与跳点取值', () => {
  // 相邻部分和之差为 4/π·sin((2n−1)πu)/(2n−1)；Fₙ(−u)=−Fₙ(u)，端点目标单独规定为0。
  for (const n of [1,2,3,5,32]) for (const u of [-1,-0.75,-0.25,-1e-8,0,1e-8,0.25,0.5,0.75,1]) {
    const sum=fourier(n,u), g=target(u)
    checkReadings('S30',{n,u},{sum,target:g,error:Math.abs(sum-g)})
    close(fourier(n,-u),-sum,`odd symmetry n=${n},u=${u}`)
    if(n>1) close(sum-fourier(n-1,u),4/Math.PI*Math.sin((2*n-1)*Math.PI*u)/(2*n-1),'last harmonic increment')
  }
  const p={n:5,u:0.25}
  for (const u of [-1,-0.5,0,0.5,1]) checkProbe('S30',{u},p,{sum:fourier(5,u),target:target(u)})
  assertRejects('S30',{n:1,u:0.5},{u:0},{n:[0,33,1.5,...realBad],u:[-1.1,1.1,...realBad]},{u:[-1.1,1.1,...realBad]})
})

test('跨场景严格输入、深冻结、重复调用与结果隔离', () => {
  // q 的取样坐标不能覆盖 params 的观察坐标；旧结果是独立普通对象，不受后续调用影响。
  const p=Object.freeze({k:3,b:1}), q=Object.freeze({x:2})
  const old=sample('S25',p), again=sample('S25',p)
  assert.deepEqual(old,again); assert.notEqual(old,again)
  assert.deepEqual(probe('S25',q,p),{force:6,work:6})
  const deep=Object.freeze({inner:Object.freeze({x:2})})
  assert.equal(Object.isFrozen(deep.inner),true)
  checkReadings('S25',p,{force:3,work:1.5,box:3})
  sample('S27',{b:1,t:2})
  assert.deepEqual(old,{readings:{force:3,work:1.5,box:3}})
  assert.throws(()=>sample('S25',Object.assign(Object.create(null),{k:2,b:1})),e=>e instanceof TypeError||e instanceof RangeError)
  assert.throws(()=>sample('S25',{k:2}),e=>e instanceof TypeError||e instanceof RangeError)
  assert.throws(()=>probe('S25',{x:1},{k:2}),e=>e instanceof TypeError||e instanceof RangeError)
  const accessor={k:2};Object.defineProperty(accessor,'b',{enumerable:true,get(){throw new Error('getter must not run')}})
  assert.throws(()=>sample('S25',accessor),e=>e instanceof TypeError||e instanceof RangeError)
})
