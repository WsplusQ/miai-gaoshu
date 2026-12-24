import test from 'node:test'
import assert from 'node:assert/strict'
import { sample, probe } from './model.mjs'

function close(actual, expected, message = '') {
  assert.equal(typeof actual, 'number', message)
  assert.ok(Number.isFinite(actual), message)
  assert.ok(Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)), `${message}: ${actual} != ${expected}`)
}

function readings(id, params, expected) {
  const result = sample(id, Object.freeze({ ...params }))
  assert.deepEqual(Object.keys(result), ['readings'])
  for (const [key, value] of Object.entries(expected)) {
    if (value === null) assert.equal(result.readings[key], null, `${id}.${key}`)
    else close(result.readings[key], value, `${id}.${key}`)
  }
  assert.deepEqual(Object.keys(result.readings).sort(), Object.keys(expected).sort())
  return result
}

function curves(id, q, params, expected) {
  const result = probe(id, Object.freeze({ ...q }), Object.freeze({ ...params }))
  assert.deepEqual(Object.keys(result).sort(), Object.keys(expected).sort())
  for (const [key, value] of Object.entries(expected)) close(result[key], value, `${id}.${key}`)
  return result
}

function rejectsInvalid(id, params, q) {
  const badParams = [null, undefined, [], false, 0, '1', { ...params, extra: 1 }]
  for (const input of badParams) {
    assert.throws(() => sample(id, input), e => e instanceof TypeError || e instanceof RangeError)
    assert.throws(() => probe(id, q, input), e => e instanceof TypeError || e instanceof RangeError)
  }
  const inherited = Object.assign(Object.create({ inherited: 1 }), params)
  assert.throws(() => sample(id, inherited), e => e instanceof TypeError || e instanceof RangeError)
  assert.throws(() => probe(id, q, inherited), e => e instanceof TypeError || e instanceof RangeError)
  for (const input of [null, undefined, [], false, 0, '1', { ...q, extra: 1 }]) {
    assert.throws(() => probe(id, input, params), e => e instanceof TypeError || e instanceof RangeError)
  }
  for (const badId of [null, 'NO', 'toString', '__proto__', {}, [], 0]) {
    assert.throws(() => sample(badId, params), e => e instanceof TypeError || e instanceof RangeError)
    assert.throws(() => probe(badId, q, params), e => e instanceof TypeError || e instanceof RangeError)
  }
}

test('S01 夹逼震荡在零点收敛', () => {
  // x=±0.5 时包络为 0.25，偶函数界相同，f 的奇对称可直接验算。
  const values = [-1, -0.5, -0.1, -0.01, 0, 0.01, 0.1, 0.5, 1]
  for (const x of values) {
    const sq = x * x
    readings('S01', { x }, { band: 2 * sq, value: sq === 0 ? 0 : sq * Math.sin(1 / x), lower: -sq, upper: sq })
  }
  const p = { x: 0.1 }
  const first = sample('S01', p)
  const second = sample('S01', p)
  assert.deepEqual(first, second)
  assert.deepEqual(probe('S01', { x: 0.5 }, p), { value: 0.25 * Math.sin(2), lower: -0.25, upper: 0.25 })
  close(probe('S01', { x: -0.5 }, p).value, -probe('S01', { x: 0.5 }, p).value)
  const tiny = probe('S01', { x: 1e-320 }, p)
  close(tiny.value, 0)
  close(tiny.lower, 0)
  close(tiny.upper, 0)
  rejectsInvalid('S01', p, { x: 0 })
  assert.throws(() => sample('S01', { x: 0.1 + Number.EPSILON }), RangeError)
})

test('S02 有符号增量误差等于 h 平方', () => {
  // (1+h)^2−1−2h=h²；h=−0.5 给出增量 −0.75、切线增量 −1、误差 0.25。
  for (const h of [-1, -0.5, 0, 0.1, 0.5, 1]) readings('S02', { h }, { delta: (1 + h) ** 2 - 1, dy: 2 * h, error: h ** 2 })
  for (const x of [0, 0.5, 2]) curves('S02', { x }, { h: 0.5 }, { curve: x ** 2, tangent: 2 * x - 1 })
  rejectsInvalid('S02', { h: 0.5 }, { x: 1 })
  assert.throws(() => sample('S02', { h: 1.01 }), RangeError)
})

test('S03 泰勒多项式奇对称并逐项累加', () => {
  // P5(1)=1−1/6+1/120=101/120；所有偶次项为零，所以 Pn(−x)=−Pn(x)。
  for (const n of [1, 3, 5, 7, 9, 11]) {
    let expected = 0
    let factorial = 1
    for (let degree = 1; degree <= n; degree += 2) {
      if (degree > 1) factorial *= degree * (degree - 1)
      expected += ((degree - 1) / 2) % 2 === 0 ? 1 / factorial : -1 / factorial
    }
    readings('S03', { n, x: 1 }, { approx: expected, exact: Math.sin(1), error: Math.abs(expected - Math.sin(1)) })
    close(sample('S03', { n, x: -1 }).readings.approx, -expected)
    curves('S03', { x: 2 }, { n, x: -3 }, { exact: Math.sin(2), approx: (() => { let s=0,f=1; for(let d=1;d<=n;d+=2){if(d>1)f*=d*(d-1);s+=((d-1)/2)%2===0?2**d/f:-(2**d/f)} return s })() })
  }
  rejectsInvalid('S03', { n: 3, x: 1 }, { x: 0 })
  assert.throws(() => sample('S03', { n: 2, x: 1 }), RangeError)
  assert.throws(() => sample('S03', { n: 3, x: 4.1 }), RangeError)
})

test('S04 牛顿步数保留当前迭代状态', () => {
  // seed=0 的首步为 1；下一步从 1 又回到 0，直接核验两步循环。
  const f = x => x ** 3 - 2 * x + 2
  const calc = (seed, k) => { let x=seed; for(let i=0;i<k;i++) x-=f(x)/(3*x*x-2); return x }
  for (const seed of [0, 1, -2]) for (const k of [0, 1, 2, 8]) {
    const x = calc(seed, k), slope = 3 * x * x - 2
    readings('S04', { seed, k }, { current: x, residual: Math.abs(f(x)), slope, next: slope === 0 ? null : x - f(x) / slope })
  }
  const flat = Math.sqrt(2 / 3)
  readings('S04', { seed: 'flat', k: 0 }, { current: flat, residual: Math.abs(f(flat)), slope: 0, next: null })
  readings('S04', { seed: 'flat', k: 1 }, { current: null, residual: null, slope: null, next: null })
  readings('S04', { seed: 'flat', k: 8 }, { current: null, residual: null, slope: null, next: null })
  for (const x of [-3, 0, 1, 2]) curves('S04', { x }, { seed: 'flat', k: 0 }, { curve: f(x) })
  rejectsInvalid('S04', { seed: 0, k: 0 }, { x: 0 })
  assert.throws(() => sample('S04', { seed: '0', k: 0 }), RangeError)
  assert.throws(() => sample('S04', { seed: 0, k: 1.5 }), TypeError)
})

test('S05 一阶斜率与二阶弯曲分开变化', () => {
  // x=0 的值、斜率、弯曲分别为 0、−3、0；x=1 的弯曲为 6。
  for (const x of [-2, -1, 0, 0.5, 1, 2]) readings('S05', { x }, { value: x ** 3 - 3 * x, slope: 3 * x ** 2 - 3, bend: 6 * x })
  for (const x of [-2, 0.25, 2]) curves('S05', { x }, { x: -1 }, { curve: x ** 3 - 3 * x, first: 3 * x ** 2 - 3, second: 6 * x })
  rejectsInvalid('S05', { x: 0 }, { x: 0 })
  assert.throws(() => sample('S05', { x: 2.1 }), RangeError)
})

test('S06 平移只改变原函数高度', () => {
  // c 改变 3，固定 x=1 时 value 改变 3，而 slope 始终为 2。
  for (const c of [-3, -1, 0, 2, 3]) for (const x of [-2, 0, 1, 2]) readings('S06', { c, x }, { value: x * x + c, slope: 2 * x, shift: c })
  for (const x of [-2, 0.5, 2]) curves('S06', { x }, { c: 2, x: -1 }, { primitive: x * x + 2, integrand: 2 * x, baseline: x * x })
  rejectsInvalid('S06', { c: 0, x: 1 }, { x: 0 })
  assert.throws(() => sample('S06', { c: 4, x: 1 }), RangeError)
})

test('S07 换元导数包含倍率和补偿因子', () => {
  // a=2,x=0.5 时 u=1，原函数 1/6，导数 (ax)^2=1；漏因子版本为 1/3。
  for (const a of [1, 2, 3, 4, 5]) for (const x of [-1, -0.5, 0, 0.5, 1]) {
    const u = a * x
    readings('S07', { a, x }, { u, factor: 1 / a, value: u ** 3 / (3 * a), slope: u ** 2 })
  }
  for (const x of [-1, 0.25, 1]) { const u=3*x; curves('S07', { x }, { a: 3, x: -1 }, { primitive: u**3/9, integrand: u**2, wrong: u**3/3 }) }
  rejectsInvalid('S07', { a: 1, x: 0 }, { x: 0 })
  assert.throws(() => sample('S07', { a: 1.5, x: 0 }), TypeError)
})

test('S08 乘积增量三块之和等于总增量', () => {
  // x=1,h=0.5 时 du=0.5,dv=1.25，三块为 0.5、1.25、0.625，总量 2.375。
  for (const x of [0, 0.5, 1, 2]) for (const h of [0, 0.1, 0.5, 1]) {
    const dv=(x+h)**2-x**2
    const r=readings('S08', { x, h }, { du:h, dv, stripU:x*x*h, stripV:x*dv, corner:h*dv, total:(x+h)**3-x**3 })
    close(r.readings.stripU + r.readings.stripV + r.readings.corner, r.readings.total)
  }
  for (const x of [0, 1, 3]) curves('S08', { x }, { x: 1, h: 0.5 }, { u:x, v:x*x, product:x**3 })
  rejectsInvalid('S08', { x: 1, h: 0 }, { x: 0 })
  assert.throws(() => sample('S08', { x: 1, h: -0.1 }), RangeError)
})

test('S09 累积量是带符号积分', () => {
  // 从 0 到 1 的积分 ∫(x−1)dx=−1/2，端点速率为 0。
  for (const b of [0, 0.5, 1, 2, 3]) readings('S09', { b }, { sum:b*b/2-b, rate:b-1 })
  for (const x of [0, 1, 3]) curves('S09', { x }, { b: 2 }, { integrand:x-1, accumulation:x*x/2-x })
  rejectsInvalid('S09', { b: 1 }, { x: 0 })
  assert.throws(() => sample('S09', { b: -1 }), RangeError)
})

test('S10 圆弧长度减去弦长和', () => {
  // n=1 时弦长为 √2，误差 π/2−√2；n=2 时两条弦各长 2sin(π/8)。
  for (const n of [1, 2, 4, 8, 128]) {
    const length=2*n*Math.sin(Math.PI/(4*n))
    readings('S10', { n }, { length, arc:Math.PI/2, error:Math.PI/2-length })
  }
  for (const t of [0, 0.25, 0.5, 0.75, 1]) curves('S10', { t }, { n: 8 }, { x:Math.cos(Math.PI*t/2), y:Math.sin(Math.PI*t/2) })
  rejectsInvalid('S10', { n: 1 }, { t: 0 })
  assert.throws(() => sample('S10', { n: 1.5 }), TypeError)
})

test('S11 logistic 解保留容量上下两侧初值', () => {
  // t=0 必须精确回到 p；p=100 是常数解且 speed=0，p=120 的初始速度为 −24。
  for (const p of [10, 50, 100, 120, 150]) for (const t of [0, 1, 6]) {
    const size=100/(1+(100/p-1)*Math.exp(-t))
    readings('S11', { p, t }, { size, speed:size*(1-size/100), capacity:100 })
  }
  readings('S11', { p:100, t:6 }, { size:100, speed:0, capacity:100 })
  readings('S11', { p:120, t:0 }, { size:120, speed:-24, capacity:100 })
  for (const t of [0, 2, 6]) {const size=100/(1+(100/50-1)*Math.exp(-t)); curves('S11', { t }, { p:50, t:1 }, { size, speed:size*(1-size/100) })}
  rejectsInvalid('S11', { p:50, t:0 }, { t:0 })
  assert.throws(() => sample('S11', { p:9, t:0 }), RangeError)
})

test('S12 有限几何和与奇偶项相互校验', () => {
  // r=−1 时 n=4 和为 0、末项为 −1；n=5 和为 1、末项为 1。|r|<1 的极限另列。
  for (const r of [-1, -0.5, 0.5, 1, 1.25]) for (const n of [1, 2, 4, 5, 32]) {
    let sum=0; for(let j=0;j<n;j++) sum+=r**j
    readings('S12', { r, n }, { sum, term:r**(n-1), limit:Math.abs(r)<1?1/(1-r):null })
  }
  readings('S12', { r:-1, n:4 }, { sum:0, term:-1, limit:null })
  readings('S12', { r:-1, n:5 }, { sum:1, term:1, limit:null })
  for (const k of [1, 2, 5, 32]) {let sum=0;for(let j=0;j<k;j++)sum+=0.5**j;curves('S12',{k},{r:0.5,n:4},{sum,term:0.5**(k-1)})}
  rejectsInvalid('S12', { r:0.5, n:2 }, { k:1 })
  assert.throws(() => sample('S12', { r:0.5, n:1.2 }), TypeError)
})

test('跨场景输入类型、坐标来源与返回值隔离', () => {
  // 同名 x 参数只服务 sample；probe 的 x 必须来自 q，旧返回对象不得被后续调用改变。
  const params=Object.freeze({ c:2, x:1 })
  const old=sample('S06', params)
  const q1=Object.freeze({ x:-1 }), q2=Object.freeze({ x:2 })
  assert.deepEqual(probe('S06', q1, params), { primitive:3, integrand:-2, baseline:1 })
  assert.deepEqual(probe('S06', q2, params), { primitive:6, integrand:4, baseline:4 })
  sample('S06', Object.freeze({ c:-3, x:-2 }))
  assert.deepEqual(old, { readings:{ value:3, slope:2, shift:2 } })
  for (const paramsValue of [{ x:'1' }, { x:true }, { x:NaN }, { x:Infinity }, { x:-Infinity }]) {
    assert.throws(() => sample('S01', paramsValue), e => e instanceof TypeError || e instanceof RangeError)
  }
  assert.throws(() => sample('S01', Object.assign(Object.create(null), { x:0 })), TypeError)
  assert.throws(() => sample('S01', Object.defineProperty({ x:0 }, 'hidden', { value:1 })), TypeError)
  assert.throws(() => sample('S01', { x:0, [Symbol('extra')]:1 }), TypeError)
  const accessor={}; Object.defineProperty(accessor,'x',{ enumerable:true, get(){ throw new Error('getter must not run') } })
  assert.throws(() => sample('S01', accessor), TypeError)
})
