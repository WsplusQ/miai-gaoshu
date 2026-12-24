const schemas={
 "S25": {
  "params": {
   "k": {
    "real": [
     1,
     10
    ]
   },
   "b": {
    "real": [
     0,
     2
    ]
   }
  },
  "q": {
   "x": {
    "real": [
     0,
     2
    ]
   }
  }
 },
 "S26": {
  "params": {
   "c": {
    "real": [
     -2,
     2
    ]
   },
   "x": {
    "real": [
     -1,
     1
    ]
   }
  },
  "q": {
   "x": {
    "real": [
     -1,
     1
    ]
   },
   "y": {
    "real": [
     -6,
     6
    ]
   }
  }
 },
 "S27": {
  "params": {
   "b": {
    "oneOf": [
     0,
     0.5,
     1,
     2
    ]
   },
   "t": {
    "real": [
     0,
     8
    ]
   }
  },
  "q": {
   "t": {
    "real": [
     0,
     8
    ]
   }
  }
 },
 "S28": {
  "params": {
   "r": {
    "real": [
     0.25,
     2
    ]
   },
   "a": {
    "real": [
     -2,
     2
    ]
   }
  },
  "q": {
   "u": {
    "real": [
     0,
     1
    ]
   },
   "v": {
    "real": [
     0,
     1
    ]
   }
  }
 },
 "S29": {
  "params": {
   "x": {
    "real": [
     -1.25,
     1.25
    ]
   },
   "n": {
    "int": [
     1,
     32
    ]
   }
  },
  "q": {
   "x": {
    "real": [
     -1.25,
     1.25
    ]
   }
  }
 },
 "S30": {
  "params": {
   "n": {
    "int": [
     1,
     32
    ]
   },
   "u": {
    "real": [
     -1,
     1
    ]
   }
  },
  "q": {
   "u": {
    "real": [
     -1,
     1
    ]
   }
  }
 }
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

function check(id,p){
  if(typeof id!=='string'||!Object.hasOwn(schemas,id)) throw new TypeError('未知场景')
  validateObject(p,schemas[id].params,'params')
}
function motion(b,t){
  if(b===1) return {position:(1+t)*Math.exp(-t),velocity:-t*Math.exp(-t)}
  const w=Math.sqrt(Math.abs(1-b*b))
  const c=b<1?Math.cos(w*t):Math.cosh(w*t)
  const s=(b<1?Math.sin(w*t):Math.sinh(w*t))/w
  const decay=Math.exp(-b*t)
  return {position:decay*(c+b*s),velocity:-decay*s}
}
function series(x,n){
  let term=1,sum=1
  for(let j=1;j<n;j++){term*=x;sum+=term}
  return {term,sum}
}
function wave(u,n){
  if(u===0||Math.abs(u)===1)return {sum:0,target:0}
  let sum=0
  for(let k=1;k<2*n;k+=2)sum+=Math.sin(Math.PI*k*u)/k
  return {sum:4*sum/Math.PI,target:Math.sign(u)}
}
const solution=(c,x)=>x+1+(c-1)*Math.exp(x)
const spring=(k,x)=>({force:k*x,work:k*x*x/2})
export function sample(id,p){
  check(id,p)
  const {k,b,c,x,t,a,r,n,u}=p
  switch(id){
    case 'S25':return {readings:{...spring(k,b),box:k*b*b}}
    case 'S26':{
      const value=solution(c,x)
      return {readings:{value,slope:value-x}}
    }
    case 'S27':{
      const m=motion(b,t)
      return {readings:{...m,energy:(m.position**2+m.velocity**2)/2}}
    }
    case 'S28':{
      const volume=4*Math.PI*r**3/3,divergence=3*a
      return {readings:{flux:volume*divergence,volume,divergence,normal:a*r}}
    }
    case 'S29':return {readings:{...series(x,n),radius:1,limit:Math.abs(x)<1?1/(1-x):null}}
    case 'S30':{
      const f=wave(u,n)
      return {readings:{...f,error:Math.abs(f.sum-f.target)}}
    }
  }
}
export function probe(id,q,p){
  check(id,p)
  validateObject(q,schemas[id].q,'q')
  switch(id){
    case 'S25':return spring(p.k,q.x)
    case 'S26':return {solution:solution(p.c,q.x),slope:q.y-q.x}
    case 'S27':return motion(p.b,q.t)
    case 'S28':{
      const rho=p.r*Math.sin(Math.PI*q.v),phi=2*Math.PI*q.u
      const x=rho*Math.cos(phi),y=rho*Math.sin(phi),z=p.r*Math.cos(Math.PI*q.v)
      return {x,y,z,fx:p.a*x,fy:p.a*y,fz:p.a*z}
    }
    case 'S29':return series(q.x,p.n)
    case 'S30':return wave(q.u,p.n)
  }
}

