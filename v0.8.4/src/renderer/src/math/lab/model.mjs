const sceneIds = new Set(['L1', 'L2', 'D1', 'D2', 'I1', 'I2'])
const paramKeys = {
  L: ['d', 'at'],
  D: ['h'],
  I: ['n', 'pick']
}

function assertScene(id) {
  if (typeof id !== 'string' || !sceneIds.has(id)) throw new TypeError('未知场景')
}

function assertParams(id, params) {
  const expected = paramKeys[id[0]]
  if (params === null || typeof params !== 'object' || Array.isArray(params)) {
    throw new TypeError('参数必须是对象')
  }
  const keys = Reflect.ownKeys(params)
  if (keys.length !== expected.length || expected.some(key => !Object.prototype.hasOwnProperty.call(params, key))) {
    throw new TypeError('参数字段缺失或多余')
  }
  if (id[0] === 'L') {
    if (typeof params.d !== 'number' || !Number.isFinite(params.d)) throw new TypeError('d 必须是有限数')
    if (params.d < 0.01 || params.d > 1) throw new RangeError('d 超出范围')
    if (params.at !== null) {
      if (typeof params.at !== 'number') throw new TypeError('at 必须是 null 或数值')
      if (params.at !== 0 && params.at !== 3) throw new RangeError('at 只能为 null、0 或 3')
    }
  } else if (id[0] === 'D') {
    if (typeof params.h !== 'number' || !Number.isFinite(params.h)) throw new TypeError('h 必须是有限数')
    if (params.h === 0 || Math.abs(params.h) < 0.01 || Math.abs(params.h) > 1) throw new RangeError('h 超出范围')
  } else {
    if (typeof params.n !== 'number' || !Number.isInteger(params.n)) throw new TypeError('n 必须是整数')
    if (params.n < 1 || params.n > 128) throw new RangeError('n 超出范围')
    if (!['left', 'mid', 'right'].includes(params.pick)) throw new RangeError('pick 取值不合法')
  }
}

function assertX(id, x) {
  if (typeof x !== 'number' || !Number.isFinite(x)) throw new TypeError('x 必须是有限数')
  const upper = id[0] === 'I' ? 1 : 2
  if (x < 0 || x > upper) throw new RangeError('x 超出绘图区间')
}

export function curve(id, x, params) {
  assertScene(id)
  assertParams(id, params)
  assertX(id, x)
  if (id[0] === 'L') {
    if (x === 1) return params.at
    return x + (id === 'L2' && x > 1 ? 4 : 2)
  }
  if (id === 'D1') return x * x + x
  if (id === 'D2') return Math.abs(x - 1)
  return id === 'I1' ? x * x : x - 0.5
}

export function sample(id, params) {
  assertScene(id)
  assertParams(id, params)
  if (id[0] === 'L') {
    const leftLimit = 3
    const rightLimit = id === 'L1' ? 3 : 5
    const left = 3 - params.d
    const right = rightLimit + params.d
    const holes = [...new Set([leftLimit, rightLimit])]
      .filter(y => y !== params.at)
      .map(y => [1, y])
    return {
      readings: {
        left,
        right,
        gap: Math.abs(right - left),
        point: params.at,
        limit: leftLimit === rightLimit ? leftLimit : null
      },
      geometry: {
        left: [1 - params.d, left],
        right: [1 + params.d, right],
        holes,
        dot: params.at === null ? null : [1, params.at]
      }
    }
  }
  if (id[0] === 'D') {
    const base = id === 'D1' ? 2 : 0
    const x = 1 + params.h
    const y = id === 'D1' ? x * x + x : Math.abs(params.h)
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
  const n = params.n
  const width = 1 / n
  const offset = params.pick === 'left' ? 0 : params.pick === 'mid' ? 0.5 : 1
  const rects = []
  let sum = 0
  let absoluteSum = 0
  for (let i = 0; i < n; i++) {
    const x0 = i / n
    const x1 = (i + 1) / n
    const sampleX = (i + offset) / n
    const height = id === 'I1' ? sampleX * sampleX : sampleX - 0.5
    rects.push({ x0, x1, sampleX, height })
    sum += height * width
    absoluteSum += Math.abs(height) * width
  }
  const integral = id === 'I1' ? 1 / 3 : 0
  const area = id === 'I1' ? 1 / 3 : 1 / 4
  return {
    readings: { width, sum, absoluteSum, integral, area, error: Math.abs(sum - integral) },
    geometry: { rects }
  }
}
