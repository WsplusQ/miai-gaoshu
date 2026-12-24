export type FollowupOption = { text: string; why: string }
export type FollowupQuestion = {
  id: string
  sourceKey: string
  prompt: string
  options: FollowupOption[]
  answer: number
  derivation: string
  transfer: string
}

const DOMAIN_PARENT = '1.1:glm-v1-c01-func-domain-m'
const BASIC_PARENT = '1.1:glm-v1-c01-func-domain-b'
const domainSets = [
  { a: 3, b: 2 },
  { a: 2, b: 3 },
  { a: 5, b: 4 }
] as const
const basicSets = [
  { a: 1, b: 4 },
  { a: 3, b: 7 },
  { a: 4, b: 9 }
] as const

function stableIndex(key: string, count: number): number {
  let hash = 2166136261
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619)
  return (hash >>> 0) % count
}

export function supportsFollowup(key: string): boolean {
  return key === DOMAIN_PARENT || key === BASIC_PARENT
}

export function makeFollowup(key: string, sessionKeys: readonly string[], sessionId = 0): FollowupQuestion | null {
  if (!supportsFollowup(key)) return null
  const index = stableIndex(`${key}:${sessionId}`, 3)
  const id = `followup:${key}:${sessionId}:${index}`
  if (sessionKeys.includes(id)) return null
  if (key === DOMAIN_PARENT) {
    const { a, b } = domainSets[index]
    const options: FollowupOption[] = [
      { text: `[−${a}, ${b}²]`, why: '这是 f 的输入范围，还要把 x² 代入并解出 x 的范围。' },
      { text: `[0, ${b}]`, why: 'x² 非负不代表 x 非负；试试 x=−1，它的平方也在给定区间里。' },
      { text: `[−${b}, ${b}]`, why: '' },
      { text: `[−${b * b}, ${b * b}]`, why: '这里取的是平方根。先求 |x| 的上界，再回到 x。' }
    ]
    const order = [0, 1, 2, 3].sort((x, y) => stableIndex(`${key}:${sessionId}:${x}`, 97) - stableIndex(`${key}:${sessionId}:${y}`, 97))
    return {
      id: `followup:${key}:${sessionId}:${index}`,
      sourceKey: key,
      prompt: `已知函数 f(t) 的定义域为 [−${a}, ${b}²]，求复合函数 f(x²) 的定义域。`,
      options: order.map(i => options[i]),
      answer: order.indexOf(2),
      derivation: `要求 −${a} ≤ x² ≤ ${b}²。左边因 x² ≥ 0 恒成立，右边等价于 −${b} ≤ x ≤ ${b}。`,
      transfer: '和原题一样，先把 x² 整体送进 f。别漏掉满足条件的负数。'
    }
  }
  const { a, b } = basicSets[index]
  const options: FollowupOption[] = [
    { text: `[${a}, +∞)`, why: '还要排除使分母为零的 x 值。' },
    { text: `(${a}, ${b}) ∪ (${b}, +∞)`, why: `x=${a} 时根号内为 0，允许取到左端点。` },
    { text: `(−∞, ${b}) ∪ (${b}, +∞)`, why: '还要满足根号内非负，所以 x 不能小于左端点。' },
    { text: `[${a}, ${b}) ∪ (${b}, +∞)`, why: '' }
  ]
  const order = [0, 1, 2, 3].sort((x, y) => stableIndex(`${key}:${sessionId}:${x}`, 97) - stableIndex(`${key}:${sessionId}:${y}`, 97))
  return {
    id: `followup:${key}:${sessionId}:${index}`,
    sourceKey: key,
    prompt: `求函数 f(x)=√(x−${a}) + 1/(x−${b}) 的定义域。`,
    options: order.map(i => options[i]),
    answer: order.indexOf(3),
    derivation: `根号要求 x−${a} ≥ 0，即 x ≥ ${a}；分母要求 x−${b} ≠ 0，即 x ≠ ${b}。取交集得到 [${a}, ${b}) ∪ (${b}, +∞)。`,
    transfer: '和原题一样，先分别找出两项的限制，再取交集。'
  }
}

export function isFollowupEligible(input: {
  mode: string
  paper: boolean
  checked: boolean
  correct: boolean | null
  key: string
}): boolean {
  return input.mode === 'lesson' && !input.paper && input.checked && input.correct === false && supportsFollowup(input.key)
}
