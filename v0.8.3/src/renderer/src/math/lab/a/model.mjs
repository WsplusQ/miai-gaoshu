const schemas = {
  S01: { params: { x: { oneOf: [-1, -0.5, -0.1, -0.01, 0, 0.01, 0.1, 0.5, 1] } }, q: { x: { real: [-1, 1] } } },
  S02: { params: { h: { real: [-1, 1] } }, q: { x: { real: [0, 2] } } },
  S03: { params: { n: { oneOf: [1, 3, 5, 7, 9, 11] }, x: { real: [-4, 4] } }, q: { x: { real: [-4, 4] } } },
  S04: { params: { seed: { oneOf: [0, 1, -2, 'flat'] }, k: { int: [0, 8] } }, q: { x: { real: [-3, 2] } } },
  S05: { params: { x: { real: [-2, 2] } }, q: { x: { real: [-2, 2] } } },
  S06: { params: { c: { real: [-3, 3] }, x: { real: [-2, 2] } }, q: { x: { real: [-2, 2] } } },
  S07: { params: { a: { int: [1, 5] }, x: { real: [-1, 1] } }, q: { x: { real: [-1, 1] } } },
  S08: { params: { x: { real: [0, 2] }, h: { real: [0, 1] } }, q: { x: { real: [0, 3] } } },
  S09: { params: { b: { real: [0, 3] } }, q: { x: { real: [0, 3] } } },
  S10: { params: { n: { int: [1, 128] } }, q: { t: { real: [0, 1] } } },
  S11: { params: { p: { int: [10, 150] }, t: { real: [0, 6] } }, q: { t: { real: [0, 6] } } },
  S12: { params: { r: { oneOf: [-1, -0.5, 0.5, 1, 1.25] }, n: { int: [1, 32] } }, q: { k: { int: [1, 32] } } }
}

const sceneIds = Object.keys(schemas)

function validateObject(value, rules, label) {
  if (value === null || typeof value !== 'object' || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype) {
    throw new TypeError(`${label} 必须是普通对象`)
  }
  const expected = Object.keys(rules).sort()
  const actual = Reflect.ownKeys(value)
  if (actual.length !== expected.length || actual.some(key => typeof key !== 'string') || actual.slice().sort().some((key, i) => key !== expected[i])) {
    throw new TypeError(`${label} 字段必须恰为 ${expected.join(',')}`)
  }
  for (const key of expected) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key)
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) {
      throw new TypeError(`${label}.${key} 必须是可枚举数据属性`)
    }
    const v = descriptor.value
    const rule = rules[key]
    if (rule.oneOf) {
      if (!rule.oneOf.some(allowed => Object.is(v, allowed))) throw new RangeError(`${label}.${key} 不在允许值内`)
    } else if (rule.real || rule.int) {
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
    case 'S01': {
      const x = params.x
      const square = x * x
      const value = square === 0 ? 0 : square * Math.sin(1 / x)
      return { readings: { band: 2 * square, value, lower: -square, upper: square } }
    }
    case 'S02': {
      const h = params.h
      const delta = (1 + h) ** 2 - 1
      const dy = 2 * h
      return { readings: { delta, dy, error: delta - dy } }
    }
    case 'S03': {
      const { n, x } = params
      let approx = 0
      let factorial = 1
      for (let degree = 1; degree <= n; degree += 2) {
        if (degree > 1) factorial *= degree * (degree - 1)
        const term = x ** degree / factorial
        approx += ((degree - 1) / 2) % 2 === 0 ? term : -term
      }
      const exact = Math.sin(x)
      return { readings: { approx, exact, error: Math.abs(approx - exact) } }
    }
    case 'S04': {
      const { seed, k } = params
      const f = x => x ** 3 - 2 * x + 2
      if (seed === 'flat') {
        if (k > 0) return { readings: { current: null, residual: null, slope: null, next: null } }
        const current = Math.sqrt(2 / 3)
        const slope = 0
        return { readings: { current, residual: Math.abs(f(current)), slope, next: null } }
      }
      let current = seed
      for (let i = 0; i < k; i++) {
        const slope = 3 * current ** 2 - 2
        if (slope === 0) return { readings: { current, residual: Math.abs(f(current)), slope, next: null } }
        current -= f(current) / slope
      }
      const slope = 3 * current ** 2 - 2
      const next = slope === 0 ? null : current - f(current) / slope
      return { readings: { current, residual: Math.abs(f(current)), slope, next } }
    }
    case 'S05': {
      const { x } = params
      return { readings: { value: x ** 3 - 3 * x, slope: 3 * x ** 2 - 3, bend: 6 * x } }
    }
    case 'S06': {
      const { c, x } = params
      return { readings: { value: x ** 2 + c, slope: 2 * x, shift: c } }
    }
    case 'S07': {
      const { a, x } = params
      const u = a * x
      return { readings: { u, factor: 1 / a, value: u ** 3 / (3 * a), slope: u ** 2 } }
    }
    case 'S08': {
      const { x, h } = params
      const du = h
      const dv = (x + h) ** 2 - x ** 2
      const stripU = x ** 2 * du
      const stripV = x * dv
      const corner = du * dv
      return { readings: { du, dv, stripU, stripV, corner, total: (x + h) ** 3 - x ** 3 } }
    }
    case 'S09': {
      const { b } = params
      return { readings: { sum: b ** 2 / 2 - b, rate: b - 1 } }
    }
    case 'S10': {
      const { n } = params
      const arc = Math.PI / 2
      const length = 2 * n * Math.sin(Math.PI / (4 * n))
      return { readings: { length, arc, error: arc - length } }
    }
    case 'S11': {
      const { p, t } = params
      const size = 100 / (1 + (100 / p - 1) * Math.exp(-t))
      return { readings: { size, speed: size * (1 - size / 100), capacity: 100 } }
    }
    case 'S12': {
      const { r, n } = params
      let sum = 0
      let term = 1
      for (let j = 0; j < n; j++) {
        sum += term
        if (j + 1 < n) term *= r
      }
      term = r ** (n - 1)
      return { readings: { sum, term, limit: Math.abs(r) < 1 ? 1 / (1 - r) : null } }
    }
  }
}

function probe(id, q, params) {
  validate(id, q, params)
  switch (id) {
    case 'S01': {
      const x = q.x
      const square = x * x
      return { value: square === 0 ? 0 : square * Math.sin(1 / x), lower: -square, upper: square }
    }
    case 'S02': return { curve: q.x ** 2, tangent: 2 * q.x - 1 }
    case 'S03': {
      const x = q.x
      const n = params.n
      let approx = 0
      let factorial = 1
      for (let degree = 1; degree <= n; degree += 2) {
        if (degree > 1) factorial *= degree * (degree - 1)
        const term = x ** degree / factorial
        approx += ((degree - 1) / 2) % 2 === 0 ? term : -term
      }
      return { exact: Math.sin(x), approx }
    }
    case 'S04': return { curve: q.x ** 3 - 2 * q.x + 2 }
    case 'S05': return { curve: q.x ** 3 - 3 * q.x, first: 3 * q.x ** 2 - 3, second: 6 * q.x }
    case 'S06': return { primitive: q.x ** 2 + params.c, integrand: 2 * q.x, baseline: q.x ** 2 }
    case 'S07': {
      const u = params.a * q.x
      return { primitive: u ** 3 / (3 * params.a), integrand: u ** 2, wrong: u ** 3 / 3 }
    }
    case 'S08': return { u: q.x, v: q.x ** 2, product: q.x ** 3 }
    case 'S09': return { integrand: q.x - 1, accumulation: q.x ** 2 / 2 - q.x }
    case 'S10': return { x: Math.cos(Math.PI * q.t / 2), y: Math.sin(Math.PI * q.t / 2) }
    case 'S11': {
      const size = 100 / (1 + (100 / params.p - 1) * Math.exp(-q.t))
      return { size, speed: size * (1 - size / 100) }
    }
    case 'S12': {
      let sum = 0
      let term = 1
      for (let j = 0; j < q.k; j++) {
        sum += term
        if (j + 1 < q.k) term *= params.r
      }
      return { sum, term: params.r ** (q.k - 1) }
    }
  }
}

export { sample, probe }
