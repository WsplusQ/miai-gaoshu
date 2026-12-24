const schemas = {
  S13: { params: { deg: { real: [0, 360] }, h: { real: [1, 3] } }, q: { t: { real: [0, 1] }, u: { real: [0, 1] } } },
  S14: { params: { deg: { real: [-180, 180] } }, q: { u: { real: [0, 1] }, v: { real: [0, 1] } } },
  S15: { params: { a: { real: [-2, 2] }, c: { real: [-2, 2] } }, q: { x: { real: [-2, 2] }, y: { real: [-2, 2] } } },
  S16: { params: { h: { real: [-2, 2] } }, q: { t: { real: [0, 1] } } },
  S17: { params: { axis: { oneOf: ['x', 'y'] }, a: { real: [-2, 2] } }, q: { x: { real: [-2, 2] }, y: { real: [-2, 2] } } },
  S18: { params: { deg: { real: [-180, 180] }, a: { real: [-2, 2] } }, q: { x: { real: [-2, 2] }, y: { real: [-2, 2] } } },
  S19: { params: { b: { real: [-2, 2] }, t: { real: [0.1, 1] } }, q: { x: { real: [-2, 2] }, y: { real: [-2, 2] } } },
  S20: { params: { n: { int: [1, 32] }, pick: { oneOf: ['left', 'mid'] } }, q: { x: { real: [0, 1] }, y: { real: [0, 1] } } },
  S21: { params: { axis: { oneOf: ['x', 'y'] }, a: { real: [0, 1] } }, q: { t: { real: [0, 1] } } },
  S22: { params: { r: { real: [0, 3] }, dr: { real: [0.01, 1] }, deg: { real: [1, 90] } }, q: { u: { real: [0, 1] }, v: { real: [0, 1] } } },
  S23: { params: { k: { int: [1, 4] }, reverse: { oneOf: [false, true] } }, q: { t: { real: [0, 1] } } },
  S24: { params: { r: { real: [0.1, 3] }, sign: { oneOf: [1, -1] } }, q: { t: { real: [0, 1] } } }
}

function validateObject(value, rules, label) {
  if (value === null || typeof value !== 'object' || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype) throw new TypeError(`${label} 必须是普通对象`)
  const expected = Object.keys(rules).sort()
  const actual = Reflect.ownKeys(value)
  if (actual.length !== expected.length || actual.some(key => typeof key !== 'string') || actual.slice().sort().some((key, i) => key !== expected[i])) throw new TypeError(`${label} 字段不完整或包含多余字段`)
  for (const key of expected) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key)
    if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) throw new TypeError(`${label}.${key} 必须是可枚举数据属性`)
    const v = descriptor.value
    const rule = rules[key]
    if (rule.oneOf) {
      if (!rule.oneOf.some(item => Object.is(item, v))) throw new RangeError(`${label}.${key} 不在允许值内`)
    } else {
      const [lo, hi] = rule.real || rule.int
      if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${label}.${key} 必须是有限数`)
      if (rule.int && !Number.isInteger(v)) throw new TypeError(`${label}.${key} 必须是整数`)
      if (v < lo || v > hi) throw new RangeError(`${label}.${key} 超出范围`)
    }
  }
}

function validate(id, q, params) {
  if (typeof id !== 'string' || !Object.hasOwn(schemas, id)) throw new TypeError('未知场景 id')
  validateObject(params, schemas[id].params, 'params')
  if (q !== undefined) validateObject(q, schemas[id].q, 'q')
}

function sample(id, params) {
  validate(id, undefined, params)
  switch (id) {
    case 'S13': {
      const theta = params.deg * Math.PI / 180
      const full = Math.PI * params.h ** 3 / 3
      return { readings: { volume: params.deg / 360 * full, radius: params.h, full } }
    }
    case 'S14': {
      const theta = params.deg * Math.PI / 180
      const bx = 3 * Math.cos(theta), by = 3 * Math.sin(theta)
      const crossZ = 2 * by
      return { readings: { dot: 2 * bx, crossZ, area: Math.abs(crossZ), bx, by } }
    }
    case 'S15': {
      const { a, c } = params
      return { readings: { height: a + c, distance: Math.abs(c) / Math.sqrt(a * a + 1), nx: -a, ny: 0, nz: 1 } }
    }
    case 'S16': {
      const radius = Math.sqrt(4 - params.h * params.h)
      return { readings: { radius, area: Math.PI * radius * radius } }
    }
    case 'S17': {
      const { axis, a } = params
      const value = a * a + 2 * a
      const dx = 2 * a + 2
      const dy = 2 * a
      return { readings: { value, dx, dy, slope: axis === 'x' ? dx : dy } }
    }
    case 'S18': {
      const theta = params.deg * Math.PI / 180
      const { a } = params
      return { readings: { height: 4 - a * a, gx: -2 * a, gy: 0, direction: -2 * a * Math.cos(theta), maxRate: 2 * Math.abs(a) } }
    }
    case 'S19': {
      const { b, t } = params
      return { readings: { alongX: t * t, alongY: b * t * t, det: 4 * b } }
    }
    case 'S20': {
      const { n, pick } = params
      const sum = pick === 'left' ? (n - 1) * (2 * n - 1) / (3 * n * n) : (4 * n * n - 1) / (6 * n * n)
      const exact = 2 / 3
      return { readings: { sum, exact, error: Math.abs(sum - exact), count: n * n } }
    }
    case 'S21': {
      const { axis, a } = params
      const lo = axis === 'x' ? a * a : a
      const hi = axis === 'x' ? a : Math.sqrt(a)
      return { readings: { lo, hi, width: hi - lo, area: 1 / 6 } }
    }
    case 'S22': {
      const theta = params.deg * Math.PI / 180
      const exact = ((params.r + params.dr) ** 2 - params.r ** 2) * theta / 2
      const approx = params.r * params.dr * theta
      return { readings: { exact, approx, error: exact - approx } }
    }
    case 'S23': {
      const { k, reverse } = params
      return { readings: { work: (reverse ? -1 : 1) * k / (k + 1), startX: reverse ? 1 : 0, endX: reverse ? 0 : 1 } }
    }
    case 'S24': {
      const { r, sign } = params
      const area = Math.PI * r * r
      const signedArea = sign * area
      return { readings: { line: 2 * signedArea, curl: 2, area, signedArea } }
    }
  }
}

function probe(id, q, params) {
  validate(id, q, params)
  switch (id) {
    case 'S13': {
      const theta = q.u * params.deg * Math.PI / 180
      const x = params.h * q.t
      return { x, y: x * Math.cos(theta), z: x * Math.sin(theta) }
    }
    case 'S14': {
      const theta = params.deg * Math.PI / 180
      return { x: 2 * q.u + 3 * q.v * Math.cos(theta), y: 3 * q.v * Math.sin(theta), z: 0 }
    }
    case 'S15': return { z: params.a * q.x + params.c }
    case 'S16': {
      const radius = Math.sqrt(4 - params.h * params.h)
      const theta = 2 * Math.PI * q.t
      return { x: radius * Math.cos(theta), y: radius * Math.sin(theta), z: params.h }
    }
    case 'S17': return { z: q.x * q.x + 2 * q.x * q.y }
    case 'S18': return { z: 4 - q.x * q.x - q.y * q.y }
    case 'S19': return { z: q.x * q.x + params.b * q.y * q.y }
    case 'S20': return { z: q.x * q.x + q.y * q.y }
    case 'S21': return params.axis === 'x' ? { lo: q.t * q.t, hi: q.t } : { lo: q.t, hi: Math.sqrt(q.t) }
    case 'S22': {
      const radius = params.r + q.u * params.dr
      const theta = q.v * params.deg * Math.PI / 180
      return { x: radius * Math.cos(theta), y: radius * Math.sin(theta) }
    }
    case 'S23': {
      const s = params.reverse ? 1 - q.t : q.t
      return { x: s, y: s ** params.k, fx: 0, fy: s }
    }
    case 'S24': {
      const theta = params.sign * 2 * Math.PI * q.t
      const x = params.r * Math.cos(theta), y = params.r * Math.sin(theta)
      return { x, y, fx: -y, fy: x }
    }
  }
}

export { sample, probe }
