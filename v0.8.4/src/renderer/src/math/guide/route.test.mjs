import test from 'node:test'
import assert from 'node:assert/strict'
import { recommend } from './route.mjs'

const M = '1.1:glm-v1-c01-func-domain-m'
const B = '1.1:glm-v1-c01-func-domain-b'
test('同题换错因不累计，连续出现才回退',()=>{
 const make=(n)=>recommend(base({currentId:B,history:{[B]:{outcome:'wrong',error:'root-endpoint',wrongCount:2,errorCount:2}},attempt:{outcome:'wrong',error:'denominator-zero',wrongCount:2+n,errorCount:n}}))
 assert.equal(make(1).action,'give-hint')
 assert.equal(make(2).targetId,'N04')
})
test('看过步骤的题保留为待巩固，不阻塞主线',()=>{
 const r=recommend(base({currentId:'N01',mainQueue:['N01','N02'],history:{N01:{outcome:'deferred'}}}))
 assert.equal(r.targetId,'N02')
 assert.equal(r.completion,'deferred')
})
const candidates = [
  { id: 'N01', kind: 'main', assessment: 'auto', topic: 'function', method: 'concept', equivalenceId: 'n01', stem: '辨认函数对应关系', priority: 1 },
  { id: 'N02', kind: 'main', assessment: 'auto', topic: 'domain', method: 'condition-list', equivalenceId: 'n02', stem: '分开列出定义域条件', priority: 2 },
  { id: 'N03', kind: 'extra', assessment: 'auto', topic: 'domain', method: 'root-nonnegative', equivalenceId: 'n03', stem: '判断根号内非负及端点', priority: 10 },
  { id: 'N04', kind: 'extra', assessment: 'auto', topic: 'domain', method: 'denominator-nonzero', equivalenceId: 'n04', stem: '排除分母为零的点', priority: 11 },
  { id: B, kind: 'main', assessment: 'auto', topic: 'domain', method: 'intersection', equivalenceId: 'b-main', stem: '求根式与分式的共同定义域', priority: 20 },
  { id: M, kind: 'main', assessment: 'auto', topic: 'domain', method: 'composition-domain', equivalenceId: 'm-main', stem: '由 f 的定义域反推 f(x²)', priority: 30 },
  { id: 'N05', kind: 'extra', assessment: 'auto', topic: 'domain', method: 'square-inequality', equivalenceId: 'n05', stem: '解 x² 小于等于完全平方数', priority: 12 },
  { id: 'N05-check', kind: 'extra', assessment: 'auto', topic: 'domain', method: 'square-inequality', equivalenceId: 'n05-check', stem: '检查平方不等式的对称解', priority: 13 },
  { id: 'same-stem', kind: 'extra', assessment: 'auto', topic: 'domain', method: 'square-inequality', equivalenceId: 'different', stem: '当前题面', priority: 0 },
  { id: 'assigned', kind: 'extra', assessment: 'auto', topic: 'domain', method: 'square-inequality', equivalenceId: 'assigned-eq', stem: '已分配巩固', priority: 0 },
  { id: 'rejected', kind: 'extra', assessment: 'auto', topic: 'domain', method: 'root-nonnegative', equivalenceId: 'rejected-eq', stem: '已拒绝建议', priority: 0 },
  { id: 'paper-main', kind: 'main', assessment: 'paper', topic: 'domain', method: 'paper-domain', equivalenceId: 'paper', stem: '纸笔定义域题', priority: 40 }
]

const zeroQueue = ['N01', 'N02', B, M]
const base = (extra = {}) => ({
  track: 'zero', currentId: null, candidates, seenIds: [], seenStems: [],
  seenEquivalenceIds: [], mainQueue: zeroQueue, assignedTargets: [], rejectedTargets: [],
  ...extra
})

function assertContract(out) {
  assert.equal(typeof out.action, 'string')
  assert.equal(typeof out.kind, 'string')
  assert.ok(out.targetId === null || typeof out.targetId === 'string')
  assert.equal(typeof out.reason, 'string')
  assert.equal(typeof out.status, 'string')
  assert.equal(typeof out.completion, 'string')
  assert.equal(typeof out.route, 'string')
  assert.equal(typeof out.recovery, 'boolean')
}

function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value
  Object.freeze(value)
  for (const child of Object.values(value)) deepFreeze(child)
  return value
}

test('B1：零基础、熟练、自由三路都只从有效主队列取题', () => {
  assert.equal(recommend(base()).targetId, 'N01')
  const familiar = base({ track: 'familiar', mainQueue: [B, M] })
  assert.equal(recommend(familiar).targetId, B)
  const free = base({ track: 'free', mainQueue: [B, M] })
  assert.equal(recommend(free).targetId, B)
  const missing = base({ mainQueue: ['ghost'] })
  assert.equal(recommend(missing).action, 'review-lesson')
  assert.equal(recommend(missing).status, 'unavailable')
})

test('主课只按顺序找未见题；不生成幽灵题，也不把加练当主课', () => {
  const out = recommend(base({ currentId: 'N01', attempt: { outcome: 'independent-pass' }, seenIds: ['N01', 'N02', B] }))
  assert.equal(out.action, 'recommend-main')
  assert.equal(out.targetId, M)
  const exhausted = recommend(base({ currentId: M, attempt: { outcome: 'independent-pass' }, seenIds: [...zeroQueue], mainQueue: zeroQueue }))
  assert.equal(exhausted.action, 'defer')
  assert.equal(exhausted.targetId, null)
})

test('B2：第一次错误只给按错因写的提示，第二次按三类错因回 N05/N03/N04', () => {
  const first = recommend(base({ currentId: M, attempt: { outcome: 'wrong', error: 'negative-solution', errorCount: 1 } }))
  assert.equal(first.action, 'give-hint')
  assert.match(first.reason, /−1/)
  assert.doesNotMatch(first.reason, /N05/)
  const negative = recommend(base({ currentId: M, attempt: { outcome: 'wrong', error: 'negative-solution', errorCount: 2 } }))
  assert.equal(negative.targetId, 'N05')
  assert.equal(negative.status, 'fallback')
  const root = recommend(base({ currentId: B, attempt: { outcome: 'wrong', error: 'root-endpoint', errorCount: 2 } }))
  assert.equal(root.targetId, 'N03')
  const denominator = recommend(base({ currentId: B, attempt: { outcome: 'wrong', error: 'denominator-zero', errorCount: 2 } }))
  assert.equal(denominator.targetId, 'N04')
})

test('连续错误但错因不明确、纸笔错误、自由模式都不强行抽题', () => {
  const unclear = recommend(base({ currentId: B, attempt: { outcome: 'wrong', error: 'other', errorCount: 3 }, mainQueue: [] }))
  assert.equal(unclear.action, 'review-lesson')
  const paper = recommend(base({ currentId: B, attempt: { outcome: 'wrong', error: 'negative-solution', errorCount: 2, paper: true } }))
  assert.equal(paper.action, 'review-lesson')
  assert.equal(paper.status, 'self-assessed')
  const free = recommend(base({ track: 'free', currentId: M, attempt: { outcome: 'wrong', error: 'negative-solution', errorCount: 2 } }))
  assert.equal(free.action, 'recommend-main')
  assert.notEqual(free.targetId, 'N05')
})

test('提示后/重试后通过：只挑未见、未排队、同解法的自动新题', () => {
  const state = base({ currentId: 'N05', currentMethod: 'square-inequality', attempt: { outcome: 'hint-pass' }, seenIds: ['N01', 'N05'], mainQueue: ['N01', B, M], assignedTargets: ['assigned'], rejectedTargets: ['rejected'], currentStem: '当前题面' })
  const hinted = recommend(state)
  assert.equal(hinted.action, 'recommend-extra')
  assert.equal(hinted.targetId, 'N05-check')
  assert.match(hinted.reason, /提示后通过/)
  const retried = recommend({ ...state, attempt: { outcome: 'retry-pass' } })
  assert.equal(retried.targetId, 'N05-check')
  assert.match(retried.reason, /重试后通过/)
  const methodMismatch = recommend({ ...state, candidates: candidates.map(c => c.id === 'N05-check' ? { ...c, method: 'other-method' } : c) })
  assert.equal(methodMismatch.action, 'defer')
})

test('首次独立通过继续主课；纸笔通过带显式自评状态；拒绝不重复', () => {
  const independent = recommend(base({ currentId: B, attempt: { outcome: 'independent-pass' }, seenIds: ['N01', 'N02', B] }))
  assert.equal(independent.targetId, M)
  assert.match(independent.reason, /独立通过/)
  const paper = recommend(base({ currentId: 'paper-main', attempt: { outcome: 'paper-pass' }, seenIds: ['N01', 'N02', 'paper-main'] }))
  assert.equal(paper.action, 'recommend-main')
  assert.equal(paper.status, 'paper-self-assessed')
  assert.equal(paper.completion, 'paper-self-assessed')
  const refused = recommend(base({ currentId: M, attempt: { outcome: 'refused' }, seenIds: ['N01', M], rejectedTargets: ['N05'] }))
  assert.equal(refused.targetId, 'N02')
  assert.match(refused.reason, /不再追问/)
})

test('候选按键、题面、等价类、已分配、已拒绝和主队列过滤；当前母题不屏蔽所有新题', () => {
  const out = recommend(base({ currentId: M, currentMethod: 'composition-domain', attempt: { outcome: 'retry-pass' }, seenIds: ['N01', M], mainQueue: ['N01', B], assignedTargets: ['assigned'], rejectedTargets: ['rejected'], seenStems: ['当前题面'], seenEquivalenceIds: ['n05-check'] }))
  assert.equal(out.action, 'defer')
  assert.equal(out.targetId, null)
  const negative = recommend(base({ currentId: M, attempt: { outcome: 'wrong', error: 'negative-solution', errorCount: 2 }, seenIds: ['N01', M], mainQueue: ['N01', B] }))
  assert.equal(negative.targetId, 'N05')
})

test('历史恢复合并提示/重试证据；recovering 只标记输出，closed 立即停止', () => {
  const recovered = recommend(base({ recovering: true, currentId: 'N05', currentMethod: 'square-inequality', history: { N05: { outcome: 'hint-pass', hintsUsed: 1 } }, attempt: { outcome: 'independent-pass' }, seenIds: ['N01', 'N05'], mainQueue: ['N01', B, M] }))
  assert.equal(recovered.action, 'recommend-extra')
  assert.equal(recovered.recovery, true)
  const closed = recommend(base({ closed: true }))
  assert.equal(closed.action, 'stop')
  assert.equal(closed.status, 'complete')
})

test('无候选、候选不足或错误元数据时回课/停止，不虚构目标', () => {
  const empty = recommend({ track: 'zero', currentId: M, attempt: { outcome: 'retry-pass' }, candidates: [], mainQueue: [] })
  assert.equal(empty.action, 'defer')
  const badMethod = recommend(base({ currentId: M, attempt: { outcome: 'wrong', error: 'negative-solution', errorCount: 2 }, candidates: candidates.map(c => c.id === 'N05' ? { ...c, method: 'wrong-method' } : c) }))
  assert.equal(badMethod.action, 'review-lesson')
  const invalid = recommend({ track: 'zero', candidates: [{ id: 'x', stem: 'x', kind: 'extra', assessment: 'auto' }], mainQueue: ['x'] })
  assert.equal(invalid.status, 'invalid')
  assertContract(invalid)
})

test('输入冻结、重复调用和候选乱序保持纯函数、冻结输出与顺序稳定', () => {
  const input = base({ currentId: 'N05', currentMethod: 'square-inequality', currentStem: '当前题面', attempt: { outcome: 'hint-pass' }, seenIds: ['N01', 'N05'], assignedTargets: ['assigned'], rejectedTargets: ['rejected'], candidates: [...candidates].reverse() })
  const before = JSON.stringify(input)
  deepFreeze(input)
  const a = recommend(input)
  const b = recommend(input)
  assert.deepEqual(a, b)
  assert.deepEqual(a, recommend({ ...input, candidates: [...input.candidates].reverse() }))
  assert.equal(a.targetId, 'N05-check')
  assert.equal(JSON.stringify(input), before)
  assert.ok(Object.isFrozen(a))
  assertContract(a)
})

test('默认零基础路线完整覆盖 N01–N08 与三道原题，不跳过队列', () => {
  const routeIds = ['N01', 'N02', 'N03', 'N04', B, 'N05', M, 'N06', 'N07', 'N08', '1.1:glm-v1-c01-func-domain-t2']
  const routeCandidates = routeIds.map((id, priority) => ({ id, kind: 'main', assessment: 'auto', topic: 'domain', method: 'route-method', equivalenceId: `route-${id}`, stem: `路线题 ${id}`, priority }))
  let state = { track: 'zero', currentId: null, candidates: routeCandidates, seenIds: [] }
  for (const id of routeIds) {
    const out = recommend(state)
    assert.equal(out.action, 'recommend-main')
    assert.equal(out.targetId, id)
    state = { ...state, currentId: id, attempt: { outcome: 'independent-pass' }, seenIds: [...state.seenIds, id] }
  }
  assert.equal(recommend(state).action, 'defer')
})

test('回退题若已在主课队列中，按原计划推荐主课，不提前泄露为加练', () => {
  const state = base({
    currentId: M,
    attempt: { outcome: 'wrong', error: 'negative-solution', errorCount: 2 },
    seenIds: ['N01', M], mainQueue: ['N01', 'N05', M],
    candidates: candidates.map(c => c.id === 'N05' ? { ...c, kind: 'main' } : c)
  })
  const out = recommend(state)
  assert.equal(out.action, 'recommend-main')
  assert.equal(out.kind, 'main')
  assert.equal(out.targetId, 'N05')
  assert.match(out.reason, /不提前拿它作加练/)
})

test('候选过滤每个维度单独生效：键、题面、等价类、主队列、已分配、已拒绝', () => {
  const make = block => ({
    track: 'zero', currentId: 'N05', currentMethod: 'square-inequality', candidates: candidates.filter(c => ['N05', 'N05-check'].includes(c.id)),
    mainQueue: ['N01', B, M, ...(block === 'queue' ? ['N05-check'] : [])], seenIds: ['N05', ...(block === 'id' ? ['N05-check'] : [])],
    seenStems: block === 'stem' ? ['检查平方不等式的对称解'] : [], seenEquivalenceIds: block === 'equivalence' ? ['n05-check'] : [],
    assignedTargets: block === 'assigned' ? ['N05-check'] : [], rejectedTargets: block === 'rejected' ? ['N05-check'] : [],
    attempt: { outcome: 'hint-pass' }
  })
  for (const block of ['id', 'stem', 'equivalence', 'queue', 'assigned', 'rejected']) {
    const out = recommend(make(block))
    assert.equal(out.action, 'defer', block)
    assert.equal(out.targetId, null, block)
  }
  const open = recommend(make('none'))
  assert.equal(open.targetId, 'N05-check')
})

test('恢复历史只有错答没有次数时仍保留错误证据，不提升为首次独立通过', () => {
  const out = recommend(base({ currentId: M, history: { [M]: { outcome: 'wrong', error: 'negative-solution' } }, attempt: { outcome: 'independent-pass' }, seenIds: ['N01', M] }))
  assert.notEqual(out.completion, 'independent-pass')
  assert.notEqual(out.action, 'recommend-main')
})

test('完整轨迹 A：首次错 → 提示 → 再错回 N05 → 拒绝 → 恢复不追问 → 主课 → 结束', () => {
  let state = base({ track: 'familiar', currentId: M, mainQueue: [M, B],
    attempt: { outcome: 'wrong', error: 'negative-solution', errorCount: 1 } })
  assert.equal(recommend(state).action, 'give-hint')
  state = { ...state, attempt: { outcome: 'wrong', error: 'negative-solution', errorCount: 2, hintsUsed: 1 } }
  assert.equal(recommend(state).targetId, 'N05')
  state = { ...state, attempt: { outcome: 'refused' }, rejectedTargets: ['N05'] }
  const afterRefusal = recommend(state)
  assert.equal(afterRefusal.targetId, B)
  assert.equal(afterRefusal.action, 'recommend-main')
  const resumed = recommend({ ...state, recovering: true,
    attempt: { outcome: 'wrong', error: 'negative-solution', errorCount: 2 } })
  assert.equal(resumed.targetId, B)
  assert.match(resumed.reason, /不重复追问/)
  state = { ...state, currentId: B, seenIds: [M], attempt: { outcome: 'independent-pass' } }
  assert.equal(recommend(state).action, 'defer')
  assert.equal(recommend({ ...state, closed: true }).status, 'complete')
})

test('完整轨迹 B：N05 提示通过 → 新题独立验证 → 返回原主队列 → 结束', () => {
  const pool = candidates.filter(c => ['N05', 'N05-check', B, M].includes(c.id))
  let state = base({ candidates: pool, currentId: 'N05', mainQueue: [B, M],
    attempt: { outcome: 'hint-pass', hintsUsed: 1 }, history: { N05: { outcome: 'hint-pass', hintsUsed: 1 } } })
  const verify = recommend(state)
  assert.equal(verify.targetId, 'N05-check')
  assert.equal(verify.completion, 'hint-pass')
  state = { ...state, currentId: 'N05-check', attempt: { outcome: 'independent-pass' } }
  assert.equal(recommend(state).targetId, B)
  state = { ...state, currentId: B, seenIds: ['N05', 'N05-check'], attempt: { outcome: 'independent-pass' } }
  assert.equal(recommend(state).targetId, M)
  state = { ...state, currentId: M, seenIds: ['N05', 'N05-check', B], attempt: { outcome: 'independent-pass' } }
  assert.equal(recommend(state).action, 'defer')
})

test('异常输入不抛出；合法输出契约完整', () => {
  for (const state of [null, 3, { track: '???' }, { candidates: [null] }, { candidates: [{ id: 'x', stem: 'x' }], mainQueue: ['x'] }]) {
    assert.doesNotThrow(() => recommend(state))
    assert.equal(recommend(state).status, 'invalid')
    assertContract(recommend(state))
  }
})
