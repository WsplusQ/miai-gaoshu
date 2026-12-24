import test from 'node:test'
import assert from 'node:assert/strict'
import * as model from './model.mjs'

const { curve, sample } = model
const tolerance = 1e-9

function assertApprox(actual, expected, label = '结果') {
  if (expected === null) {
    assert.equal(actual, null, label)
  } else if (typeof expected === 'number') {
    assert.ok(typeof actual === 'number' && Number.isFinite(actual), `${label} 必须是有限数`)
    assert.ok(Math.abs(actual - expected) <= tolerance, `${label} 预期 ${expected}，实得 ${actual}`)
  } else if (Array.isArray(expected)) {
    assert.ok(Array.isArray(actual) && actual.length === expected.length, `${label} 数组长度不符`)
    expected.forEach((value, index) => assertApprox(actual[index], value, `${label}[${index}]`))
  } else if (typeof expected === 'object') {
    assert.ok(actual && typeof actual === 'object' && !Array.isArray(actual), `${label} 必须是对象`)
    assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), `${label} 字段不符`)
    for (const key of Object.keys(expected)) assertApprox(actual[key], expected[key], `${label}.${key}`)
  } else {
    assert.equal(actual, expected, label)
  }
}

function referenceCurve(id, x, params) {
  if (id[0] === 'L') return x === 1 ? params.at : x + (id === 'L2' && x > 1 ? 4 : 2)
  if (id === 'D1') return x * (x + 1)
  if (id === 'D2') return Math.abs(x - 1)
  return id === 'I1' ? x * x : x - 1 / 2
}

function expectedLimit(id, params) {
  const leftLimit = 3
  const rightLimit = id === 'L1' ? 3 : 5
  const left = 3 - params.d
  const right = rightLimit + params.d
  return {
    readings: {
      left,
      right,
      gap: right - left,
      point: params.at,
      limit: leftLimit === rightLimit ? leftLimit : null
    },
    geometry: {
      left: [1 - params.d, left],
      right: [1 + params.d, right],
      holes: [...new Set([leftLimit, rightLimit])].filter(y => y !== params.at).map(y => [1, y]),
      dot: params.at === null ? null : [1, params.at]
    }
  }
}

function expectedDerivative(id, params) {
  const base = referenceCurve(id, 1, params)
  const x = 1 + params.h
  const y = referenceCurve(id, x, params)
  const slope = (y - base) / params.h
  const derivative = id === 'D1' ? 3 : null
  return {
    readings: { base, x, y, slope, derivative },
    geometry: {
      base: [1, base],
      moving: [x, y],
      secant: { m: slope, b: base - slope },
      tangent: derivative === null ? null : { m: derivative, b: base - derivative }
    }
  }
}

function expectedIntegral(id, params) {
  const { n, pick } = params
  const offset = pick === 'left' ? 0 : pick === 'mid' ? 0.5 : 1
  const rects = Array.from({ length: n }, (_, i) => {
    const x0 = i / n
    const x1 = (i + 1) / n
    const sampleX = (i + offset) / n
    return { x0, x1, sampleX, height: referenceCurve(id, sampleX, params) }
  })
  let sum
  let absoluteSum
  if (id === 'I1') {
    const sumI = n * (n - 1) * (2 * n - 1) / 6
    const sumIndices = n * (n - 1) / 2
    sum = (sumI + 2 * offset * sumIndices + n * offset * offset) / n ** 3
    absoluteSum = sum
  } else {
    sum = (n - 1) / (2 * n) + offset / n - 1 / 2
    const c = offset - n / 2
    const negativeCount = Math.max(0, Math.min(n, Math.ceil(-c)))
    const negativeSigned = negativeCount * c + negativeCount * (negativeCount - 1) / 2
    const positive = (n - negativeCount) * c + n * (n - 1) / 2 - negativeCount * (negativeCount - 1) / 2
    absoluteSum = (-negativeSigned + positive) / n ** 2
  }
  const integral = id === 'I1' ? 1 / 3 : 0
  const area = id === 'I1' ? 1 / 3 : 1 / 4
  return {
    readings: {
      width: 1 / n,
      sum,
      absoluteSum,
      integral,
      area,
      error: Math.abs(sum - integral)
    },
    geometry: { rects }
  }
}

function expectedSample(id, params) {
  if (id[0] === 'L') return expectedLimit(id, params)
  if (id[0] === 'D') return expectedDerivative(id, params)
  return expectedIntegral(id, params)
}

const contractStates = [
  ['L1', { d: 1, at: 3 }], ['L1', { d: 0.05, at: 3 }], ['L1', { d: 0.05, at: 0 }],
  ['L2', { d: 1, at: null }], ['L2', { d: 0.01, at: null }], ['L2', { d: 0.01, at: 3 }],
  ['D1', { h: 1 }], ['D1', { h: 0.05 }], ['D1', { h: -0.05 }],
  ['D2', { h: 0.8 }], ['D2', { h: 0.02 }], ['D2', { h: -0.02 }],
  ['I1', { n: 4, pick: 'left' }], ['I1', { n: 32, pick: 'left' }], ['I1', { n: 32, pick: 'right' }],
  ['I2', { n: 4, pick: 'right' }], ['I2', { n: 4, pick: 'mid' }], ['I2', { n: 32, pick: 'mid' }]
]

function checkCase(id, params) {
  const frozen = Object.freeze({ ...params })
  assertApprox(sample(id, frozen), expectedSample(id, params), `${id} ${JSON.stringify(params)}`)
  const points = id[0] === 'I' ? [0, 0.125, 0.5, 0.777, 1] : [0, 0.38, 0.999, 1, 1.001, 1.7, 2]
  for (const x of points) assertApprox(curve(id, x, frozen), referenceCurve(id, x, params), `${id} curve(${x})`)
}

test('只导出两个同步纯函数，并通过六个场景的十八个约定状态', () => {
  assert.deepEqual(Object.keys(model).sort(), ['curve', 'sample'])
  for (const [id, params] of contractStates) checkCase(id, params)
})

test('支持非预设参数、全部取样方式与 n 的边界值', () => {
  for (const id of ['L1', 'L2']) {
    for (const d of [0.017, 0.4]) for (const at of [null, 0, 3]) checkCase(id, { d, at })
  }
  for (const id of ['D1', 'D2']) {
    for (const h of [-1, -0.42, -0.01, 0.01, 0.74, 1]) checkCase(id, { h })
  }
  for (const id of ['I1', 'I2']) {
    for (const n of [1, 2, 3, 7, 32, 127, 128]) {
      for (const pick of ['left', 'mid', 'right']) checkCase(id, { n, pick })
    }
  }
})

test('L 类区分缺失点值与显式 null，并由分支决定极限和空心点', () => {
  assert.throws(() => sample('L1', { d: 0.1 }), TypeError)
  assert.equal(curve('L1', 1, { d: 0.1, at: null }), null)
  assert.equal(curve('L1', 1, { d: 0.1, at: 0 }), 0)
  assert.equal(curve('L2', 1, { d: 0.1, at: 3 }), 3)
  assertApprox(sample('L1', { d: 0.2, at: null }).geometry.holes, [[1, 3]])
  assertApprox(sample('L1', { d: 0.2, at: 3 }).geometry.holes, [])
  assertApprox(sample('L2', { d: 0.2, at: 3 }).geometry.holes, [[1, 5]])
  assertApprox(sample('L2', { d: 0.2, at: 0 }).geometry.holes, [[1, 3], [1, 5]])
  assert.equal(sample('L1', { d: 0.2, at: 0 }).readings.limit, 3)
  assert.equal(sample('L2', { d: 0.2, at: 3 }).readings.limit, null)
})

test('D 类割线经过两点，切线只由光滑分支决定', () => {
  for (const id of ['D1', 'D2']) {
    for (const h of [-1, -0.01, 0.01, 1]) {
      const result = sample(id, { h })
      const { base, moving, secant, tangent } = result.geometry
      assertApprox(secant.m * base[0] + secant.b, base[1], `${id} 割线过固定点`)
      assertApprox(secant.m * moving[0] + secant.b, moving[1], `${id} 割线过移动点`)
      assertApprox(secant.m, (moving[1] - base[1]) / (moving[0] - base[0]), `${id} 差商`)
      if (id === 'D1') {
        assertApprox(tangent.m, 3)
        assertApprox(tangent.m * base[0] + tangent.b, base[1])
      } else {
        assert.equal(tangent, null)
        assert.equal(result.readings.derivative, null)
      }
    }
  }
})

test('I 类使用幂和公式与分段绝对值和，并保留奇数中点的零高度矩形', () => {
  for (const n of [1, 3, 127]) {
    const result = sample('I2', { n, pick: 'mid' })
    assert.equal(result.geometry.rects.length, n)
    const zeroRects = result.geometry.rects.filter(rect => rect.height === 0)
    assert.equal(zeroRects.length, 1)
    assert.equal(zeroRects[0].sampleX, 0.5)
    assertApprox(result, expectedIntegral('I2', { n, pick: 'mid' }))
  }
  for (const id of ['I1', 'I2']) {
    for (const n of [1, 3, 32, 127, 128]) {
      for (const pick of ['left', 'mid', 'right']) {
        assertApprox(sample(id, { n, pick }), expectedIntegral(id, { n, pick }))
      }
    }
  }
  assertApprox(sample('I2', { n: 4, pick: 'right' }).readings.area, 1 / 4)
  assertApprox(sample('I2', { n: 4, pick: 'right' }).readings.integral, 0)
})

test('非法场景、参数、枚举、数值与越界均明确拒绝', () => {
  const rejects = fn => assert.throws(fn, error => error instanceof TypeError || error instanceof RangeError)
  rejects(() => sample('Z', {}))
  rejects(() => curve('Z', 0, {}))
  for (const [id, valid] of contractStates) {
    rejects(() => sample(id, null))
    rejects(() => sample(id, undefined))
    rejects(() => sample(id, []))
    rejects(() => sample(id, {}))
    rejects(() => sample(id, { ...valid, extra: true }))
    const symbolExtra = { ...valid, [Symbol('extra')]: true }
    rejects(() => sample(id, symbolExtra))
    rejects(() => curve(id, 0.5, { ...valid, extra: true }))
  }
  for (const params of [
    { d: 0.1 }, { d: 0, at: null }, { d: 0.009, at: 0 }, { d: 1.001, at: 3 },
    { d: NaN, at: 0 }, { d: Infinity, at: 0 }, { d: '0.1', at: 0 },
    { d: 0.1, at: 2 }, { d: 0.1, at: '0' }, { d: 0.1, at: undefined }
  ]) rejects(() => sample('L1', params))
  for (const params of [
    { h: 0 }, { h: -0.001 }, { h: 0.001 }, { h: 1.001 }, { h: -1.001 },
    { h: NaN }, { h: Infinity }, { h: '1' }, { h: null }
  ]) rejects(() => sample('D1', params))
  for (const params of [
    { n: 0, pick: 'mid' }, { n: 129, pick: 'left' }, { n: 2.5, pick: 'mid' },
    { n: NaN, pick: 'mid' }, { n: Infinity, pick: 'mid' }, { n: '3', pick: 'mid' },
    { n: 5, pick: 'end' }, { n: 5, pick: null }, { n: 5 }
  ]) rejects(() => sample('I1', params))
  for (const id of ['L1', 'D1', 'I1']) {
    const valid = contractStates.find(([scene]) => scene === id)[1]
    for (const x of [NaN, Infinity, -Infinity, '1', null, undefined, -0.01, id[0] === 'I' ? 1.01 : 2.01]) {
      rejects(() => curve(id, x, valid))
    }
  }
})

test('冻结参数不被修改，返回对象每次独立', () => {
  const params = Object.freeze({ n: 32, pick: 'mid' })
  const before = { ...params }
  const first = sample('I2', params)
  curve('I2', 0.25, params)
  assert.deepEqual(params, before)
  first.readings.sum = 999
  first.geometry.rects[0].height = 999
  assertApprox(sample('I2', params), expectedIntegral('I2', params))
  assert.deepEqual(params, before)
})
