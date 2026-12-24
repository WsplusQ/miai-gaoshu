import { describe, expect, it } from 'vitest'
import { isFollowupEligible, makeFollowup, supportsFollowup } from './followup'

const domainKey = '1.1:glm-v1-c01-func-domain-m'
const basicKey = '1.1:glm-v1-c01-func-domain-b'

function allSessions(key: string) {
  return Array.from({ length: 80 }, (_, sessionId) => makeFollowup(key, [], sessionId)!)
}

function intervalEndpoints(text: string): [number, number] | null {
  const match = text.match(/^\[−?(\d+),\s*(\d+)\]$/)
  if (!match) return null
  const left = text.includes('−') ? -Number(match[1]) : Number(match[1])
  return [left, Number(match[2])]
}

describe('§1.1 当场再练模板', () => {
  it('只为两道指定自动判分母题生成题目，排除无候选和原会话题', () => {
    expect(supportsFollowup(domainKey)).toBe(true)
    expect(supportsFollowup(basicKey)).toBe(true)
    expect(supportsFollowup('1.1:other')).toBe(false)
    expect(makeFollowup('1.1:other', [], 1)).toBeNull()
    const domain = makeFollowup(domainKey, [domainKey, basicKey], 1)
    const basic = makeFollowup(basicKey, [domainKey, basicKey], 1)
    expect(domain).not.toBeNull()
    expect(basic).not.toBeNull()
    expect(makeFollowup(domainKey, [domainKey, domain!.id], 1)).toBeNull()
    expect(makeFollowup(basicKey, [domainKey, basic!.id], 1)).toBeNull()
  })

  it('复合函数定义域三组参数均独立核算，负值范围正确且唯一答案同步乱序', () => {
    const questions = allSessions(domainKey)
    const signatures = new Set<string>()
    const orders = new Set<string>()
    for (const q of questions) {
      const match = q.prompt.match(/\[−(\d+), (\d+)²\]/)
      expect(match).not.toBeNull()
      const a = Number(match![1]), b = Number(match![2])
      expect(a).toBeGreaterThan(0)
      const expected = [-b, b]
      expect(intervalEndpoints(q.options[q.answer].text)).toEqual(expected)
      expect(q.options).toHaveLength(4)
      expect(new Set(q.options.map(o => o.text)).size).toBe(4)
      expect(q.options.filter(o => intervalEndpoints(o.text)?.[0] === -b && intervalEndpoints(o.text)?.[1] === b)).toHaveLength(1)
      expect(q.derivation).toContain(`−${a} ≤ x² ≤ ${b}²`)
      signatures.add(`${a}:${b}`)
      orders.add(q.options.map(o => o.text).join('|'))
    }
    expect(signatures.size).toBe(3)
    expect(orders.size).toBeGreaterThan(1)
  })

  it('根式与分母定义域三组参数均独立核算，端点闭合和挖点正确', () => {
    const questions = allSessions(basicKey)
    const signatures = new Set<string>()
    for (const q of questions) {
      const match = q.prompt.match(/√\(x−(\d+)\).*1\/\(x−(\d+)\)/)
      expect(match).not.toBeNull()
      const a = Number(match![1]), b = Number(match![2])
      expect(a).toBeLessThan(b)
      const answer = q.options[q.answer].text
      expect(answer).toBe(`[${a}, ${b}) ∪ (${b}, +∞)`)
      expect(q.derivation).toContain(`x−${a} ≥ 0`)
      expect(q.derivation).toContain(`x−${b} ≠ 0`)
      expect(q.options).toHaveLength(4)
      expect(new Set(q.options.map(o => o.text)).size).toBe(4)
      signatures.add(`${a}:${b}`)
    }
    expect(signatures.size).toBe(3)
  })

  it('相同会话重复选择稳定，不同会话不碰撞且结果对象互相独立', () => {
    const a = makeFollowup(domainKey, [], 42)!
    const repeated = makeFollowup(domainKey, [], 42)!
    expect(repeated).toEqual(a)
    expect(repeated).not.toBe(a)
    const b = makeFollowup(domainKey, [], 43)!
    expect(b.id).not.toBe(a.id)
    expect(b.options).not.toBe(a.options)
  })

  it('入口只在普通同步练习已提交且答错时可用', () => {
    const base = { mode: 'lesson', paper: false, checked: true, correct: false, key: domainKey }
    expect(isFollowupEligible(base)).toBe(true)
    for (const patch of [
      { mode: 'wrong' }, { mode: 'search' }, { mode: 'review' }, { paper: true },
      { checked: false }, { correct: true }, { correct: null }, { key: '1.1:other' }
    ]) expect(isFollowupEligible({ ...base, ...patch })).toBe(false)
  })
})
