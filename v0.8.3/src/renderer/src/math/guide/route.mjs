// §1.1 B1–B4 分层推荐原型。无 I/O、无时钟、无随机数、无状态写入。
const PREFIX = '1.1:glm-v1-c01-func-domain-'
const Q1 = `${PREFIX}m`, Q2 = `${PREFIX}b`, Q3 = `${PREFIX}t2`
const ROUTES = Object.freeze({
  zero: Object.freeze(['N01', 'N02', 'N03', 'N04', Q2, 'N05', Q1, 'N06', 'N07', 'N08', Q3]),
  familiar: Object.freeze([Q2, Q1, 'N06', 'N07', 'N08', Q3]),
  free: Object.freeze([])
})
const FALLBACKS = Object.freeze({ 'negative-solution': 'N05', 'root-endpoint': 'N03', 'denominator-zero': 'N04' })
const FALLBACK_METHODS = Object.freeze({ N03: 'root-nonnegative', N04: 'denominator-nonzero', N05: 'square-inequality' })
const HINTS = Object.freeze({
  'negative-solution': '把 −1 代入试试：它的平方是否满足题目的条件？',
  'root-endpoint': '根号内恰好为零时有意义吗？把端点代回检查。',
  'denominator-zero': '再检查分母：哪个数会让它变成零？',
  other: '先把每一项的条件分开写出，再检查是否同时满足。'
})
const OUTCOMES = ['unattempted', 'wrong', 'hint-pass', 'retry-pass', 'independent-pass', 'paper-pass', 'refused', 'deferred']
const ERRORS = ['negative-solution', 'root-endpoint', 'denominator-zero', 'other']
const PASS = new Set(['hint-pass', 'retry-pass', 'independent-pass', 'paper-pass'])
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k)
const plain = o => o !== null && typeof o === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(o))
const fail = message => { throw new TypeError(message) }
const str = (value, name, empty = false) => {
  if (typeof value !== 'string' || (!empty && !value.trim())) fail(`${name} 必须为${empty ? '' : '非空'}字符串`)
  return value
}
const list = (value, name) => {
  if (!Array.isArray(value)) fail(`${name} 必须为数组`)
  return Array.from(value, (s, i) => str(s, `${name}[${i}]`))
}
const enumeration = (value, allowed, name) => {
  if (!allowed.includes(value)) fail(`${name} 不在允许枚举中`)
  return value
}
const count = (value, name) => {
  if (!Number.isSafeInteger(value) || value < 0) fail(`${name} 必须为非负安全整数`)
  return value
}
const bool = (value, name) => {
  if (typeof value !== 'boolean') fail(`${name} 必须为 boolean`)
  return value
}
// 仅消除可见格式差异；保留 +、-、括号等数学符号，不能把不同数学题误视为相同。
const normalized = s => s.normalize('NFKC').replace(/[−–]/gu, '-').replace(/\s+/gu, '').toLowerCase()
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0

function attempt(raw = {}) {
  if (!plain(raw)) fail('attempt/历史记录必须为普通对象')
  const outcome = enumeration(raw.outcome ?? 'unattempted', OUTCOMES, 'outcome')
  const hintsUsed = count(raw.hintsUsed ?? 0, 'hintsUsed')
  const retries = count(raw.retries ?? 0, 'retries')
  const wrongCount = Math.max(count(raw.wrongCount ?? 0, 'wrongCount'), outcome === 'wrong' ? 1 : 0)
  // wrongCount 记录本题全部失误，errorCount 只记录当前错因的连续次数。
  const errorCount = Math.max(count(raw.errorCount ?? wrongCount, 'errorCount'), outcome === 'wrong' ? 1 : 0)
  const error = enumeration(raw.error ?? 'other', ERRORS, 'error')
  const paper = bool(raw.paper ?? false, 'paper')
  // 同题有提示/重试/错误的记录时，调用方即使称 independent-pass 也不得升级。
  const effective = PASS.has(outcome)
    ? paper || outcome === 'paper-pass' ? 'paper-pass'
      : hintsUsed > 0 || outcome === 'hint-pass' ? 'hint-pass'
        : retries > 0 || errorCount > 0 || outcome === 'retry-pass' ? 'retry-pass' : 'independent-pass'
    : outcome
  return { outcome: effective, hintsUsed, retries, wrongCount, errorCount, error, paper }
}

function candidate(raw) {
  if (!plain(raw)) fail('candidate 必须为普通对象')
  const id = str(raw.id, 'candidate.id')
  const stem = str(raw.stem, `${id}.stem`)
  const method = str(raw.method, `${id}.method`)
  const topic = str(raw.topic, `${id}.topic`)
  const equivalenceId = str(raw.equivalenceId, `${id}.equivalenceId`)
  const kind = enumeration(raw.kind, ['main', 'extra'], `${id}.kind`)
  const assessment = enumeration(raw.assessment, ['auto', 'paper'], `${id}.assessment`)
  const priority = count(raw.priority ?? 0, `${id}.priority`)
  return { id, stem, method, topic, equivalenceId, kind, assessment, priority }
}

function parse(input) {
  if (!plain(input)) fail('state 必须为普通对象')
  const track = enumeration(input.track ?? 'zero', ['zero', 'familiar', 'free'], 'track')
  const currentId = input.currentId === undefined || input.currentId === null ? null : str(input.currentId, 'currentId')
  const currentMethod = str(input.currentMethod ?? '', 'currentMethod', true)
  const currentStem = str(input.currentStem ?? '', 'currentStem', true)
  const currentEquivalenceId = str(input.currentEquivalenceId ?? '', 'currentEquivalenceId', true)
  const recovering = bool(input.recovering ?? false, 'recovering')
  const closed = bool(input.closed ?? false, 'closed')
  if (input.candidates !== undefined && !Array.isArray(input.candidates)) fail('candidates 必须为数组')
  const candidates = (input.candidates ?? []).map(candidate)
  const ids = new Set()
  // 同键有多份元数据时整份状态拒绝，不能依赖输入顺序选中其中一份。
  for (const c of candidates) { if (ids.has(c.id)) fail(`重复候选键 ${c.id}`); ids.add(c.id) }
  const seenIds = new Set(list(input.seenIds ?? [], 'seenIds'))
  const seenStems = new Set(list(input.seenStems ?? [], 'seenStems').map(normalized))
  const seenEquivalenceIds = new Set(list(input.seenEquivalenceIds ?? [], 'seenEquivalenceIds'))
  const assignedTargets = new Set(list(input.assignedTargets ?? [], 'assignedTargets'))
  const rejectedTargets = new Set(list(input.rejectedTargets ?? [], 'rejectedTargets'))
  const mainQueue = list(input.mainQueue ?? ROUTES[track], 'mainQueue')
  if (new Set(mainQueue).size !== mainQueue.length) fail('mainQueue 不能含重复题键')
  if (!plain(input.history ?? {})) fail('history 必须为普通对象')
  const history = new Map()
  for (const [id, record] of Object.entries(input.history ?? {})) {
    str(id, 'history key')
    const a = attempt(record)
    history.set(id, a)
    if (a.outcome !== 'unattempted') seenIds.add(id)
  }
  const previous = currentId ? history.get(currentId) : null
  const latest = attempt(input.attempt ?? previous ?? {})
  // 恢复或重提时不能抹去同题本轮已经使用的提示、重试、错误及纸笔证据。
  const current = attempt({ ...latest,
    hintsUsed: Math.max(latest.hintsUsed, previous?.hintsUsed ?? 0, previous?.outcome === 'hint-pass' ? 1 : 0),
    retries: Math.max(latest.retries, previous?.retries ?? 0, previous?.outcome === 'retry-pass' ? 1 : 0),
    wrongCount: Math.max(latest.wrongCount, previous?.wrongCount ?? 0),
    errorCount: latest.outcome === 'wrong' && input.attempt != null
      ? latest.errorCount : Math.max(latest.errorCount, previous?.errorCount ?? 0),
    paper: latest.paper || previous?.paper === true || previous?.outcome === 'paper-pass'
  })
  if (!currentId && current.outcome !== 'unattempted') fail('存在作答结果时必须给 currentId')
  if (currentId && current.outcome !== 'unattempted') seenIds.add(currentId)
  const byId = new Map(candidates.map(c => [c.id, c]))
  const parent = byId.get(currentId)
  if (parent?.assessment === 'paper') {
    current.paper = true
    if (PASS.has(current.outcome)) current.outcome = 'paper-pass'
  }
  if (parent && currentMethod && parent.method && parent.method !== currentMethod) fail('当前题解法与元数据冲突')
  const parentMethod = currentMethod || parent?.method || ''
  const parentStem = currentStem || parent?.stem || ''
  const parentEquivalence = currentEquivalenceId || parent?.equivalenceId || ''
  if (parentStem) seenStems.add(normalized(parentStem))
  if (parentEquivalence) seenEquivalenceIds.add(parentEquivalence)
  // 去重对象包括已见题、整轮主队列、已分配巩固及被拒绝题的题面/等价类。
  const blockedIds = new Set([...seenIds, ...mainQueue, ...assignedTargets, ...rejectedTargets])
  if (currentId) blockedIds.add(currentId)
  const blockedStems = new Set(seenStems), blockedEquivalences = new Set(seenEquivalenceIds)
  for (const id of blockedIds) {
    const c = byId.get(id)
    if (c) {
      blockedStems.add(normalized(c.stem))
      if (c.equivalenceId) blockedEquivalences.add(c.equivalenceId)
    }
  }
  return { track, currentId, current, parentMethod, candidates, byId, seenIds, mainQueue,
    assignedTargets, rejectedTargets, blockedIds, blockedStems, blockedEquivalences, recovering, closed,
    parentPaper: parent?.assessment === 'paper' }
}

function decision(s, action, kind, targetId, reason, status, completion = s.current.outcome) {
  return Object.freeze({ action, kind, targetId, reason, status, completion, route: s.track, recovery: s.recovering })
}

function nextMain(s, reason) {
  // 队列是调用方的权威顺序。找下一道未尝试项，而不是越过缺失/分配/拒绝项偷跳后题。
  const id = s.mainQueue.find(id => id !== s.currentId && !s.seenIds.has(id))
  if (!id) return decision(s, 'defer', 'none', null, `${reason}；本段主课已无未做题，可回课堂小结或稍后巩固。`, 'deferred')
  if (s.assignedTargets.has(id) || s.rejectedTargets.has(id)) {
    return decision(s, 'review-lesson', 'lesson', null, `${reason}；下一道主课题已分配巩固或本轮已拒绝，不跳题也不重复追问。`, 'blocked')
  }
  const candidate = s.byId.get(id)
  if (!candidate || candidate.kind !== 'main') return decision(s, 'review-lesson', 'lesson', null, `${reason}；下一道主课题 ${id} 没有可用的主课题记录，不虚构题目。`, 'unavailable')
  return decision(s, 'recommend-main', 'main', id, `${reason}；按主课队列继续到 ${id}，不是额外加练。`, 'ready')
}

function extraSafe(s, c, expectedMethod = '') {
  return c && c.kind === 'extra' && c.assessment === 'auto' && c.method.trim() &&
    (!expectedMethod || c.method === expectedMethod) &&
    !s.blockedIds.has(c.id) && !s.blockedStems.has(normalized(c.stem)) &&
    !(c.equivalenceId && s.blockedEquivalences.has(c.equivalenceId))
}

/**
 * 输入为调用方组装的当前会话快照，返回一个单步建议，不执行该建议。
 * 完整契约和例子见同目录验收.md。非法输入返回 stop/invalid，不进行猜测。
 */
export function recommend(state) {
  let s
  try { s = parse(state) } catch (error) {
    return Object.freeze({ action: 'stop', kind: 'none', targetId: null, reason: `状态无效：${error.message}`, status: 'invalid', completion: 'unknown', route: 'unknown', recovery: false })
  }
  if (s.closed) return decision(s, 'stop', 'none', null, '本轮已结束，不追加题目；恢复时请传入明确重新开启的会话快照。', 'complete')
  if (!s.currentId || s.current.outcome === 'unattempted') {
    if (s.currentId && !s.seenIds.has(s.currentId) && s.byId.has(s.currentId) && !s.assignedTargets.has(s.currentId) && !s.rejectedTargets.has(s.currentId)) {
      return decision(s, 'resume-current', 'main', s.currentId, '当前主课题尚未提交，先完成它，不跳到后续题。', 'ready')
    }
    return nextMain(s, s.track === 'zero' ? '从基础路线逐步建立定义域判断' : s.track === 'familiar' ? '先诊断原第 2、1 题，再补具体缺口' : '自由模式只按学生选择的主队列继续')
  }
  // 自由模式不主动强迫回退、加练或重复提示。
  if (s.track === 'free') return nextMain(s, '自由练习保留学生题序，不自动安排补题')
  const a = s.current
  if (a.outcome === 'deferred') return nextMain(s, '本题留待巩固')
  if (a.outcome === 'refused') return nextMain(s, '尊重本轮拒绝回退，不再追问同一建议')
  if (a.outcome === 'wrong') {
    if (a.paper || s.parentPaper) return decision(s, 'review-lesson', 'lesson', null, '纸笔自评不作自动诊断，先回课堂核对过程。', 'self-assessed', 'paper-self-assessed')
    const target = FALLBACKS[a.error]
    if (target && s.rejectedTargets.has(target)) return nextMain(s, `已拒绝 ${target} 的回退建议，本轮不重复追问`)
    if (a.errorCount < 2) return decision(s, 'give-hint', 'hint', null, HINTS[a.error], 'hint')
    if (!target) return decision(s, 'review-lesson', 'lesson', null, '连续错误但错因尚不明确，先换角度讲条件，不盲目抽题。', 'deferred')
    if (s.seenIds.has(target)) return decision(s, 'review-lesson', 'lesson', null, '这一小步已经练过，回看讲解再试。', 'deferred')
    if (s.mainQueue.includes(target)) return nextMain(s, `${target} 已在主课队列中，不提前拿它作加练或展示其答案`)
    if (s.seenIds.has(target) || s.assignedTargets.has(target)) return decision(s, 'review-lesson', 'lesson', null, `${target} 已尝试或已分配巩固，回课堂短讲，不重复抽取。`, 'deferred')
    const c = s.byId.get(target)
    if (extraSafe(s, c, FALLBACK_METHODS[target])) return decision(s, 'recommend-extra', 'extra', target, `同类错误再次出现，建议用 ${target} 的前置动作补缺口；可拒绝，不计主课进度。`, 'fallback')
    return decision(s, 'review-lesson', 'lesson', null, `${target} 暂无安全可用的新题，回课堂短讲或稍后巩固。`, 'unavailable')
  }
  if (a.outcome === 'hint-pass' || a.outcome === 'retry-pass') {
    // 只凭同节/同 skill 不足以证明解法相同；双方 method 必须非空且精确相同。
    const extra = s.parentMethod ? s.candidates.filter(c => extraSafe(s, c) && c.method === s.parentMethod)
      .sort((a, b) => a.priority - b.priority || compare(a.id, b.id))[0] : null
    const label = a.outcome === 'hint-pass' ? '提示后通过' : '重试后通过'
    if (extra) return decision(s, 'recommend-extra', 'extra', extra.id, `${label}，用未见且同解法的新题验证独立完成；不销原错题、不发奖励。`, 'verify')
    return decision(s, 'defer', 'none', null, `${label}，但没有安全的同解法新题；可回课堂或稍后巩固，不假造独立掌握。`, 'deferred')
  }
  if (a.outcome === 'paper-pass' || s.parentPaper) {
    const next = nextMain(s, '仅为纸笔自评通过，不作为自动判定的独立掌握')
    return Object.freeze({ ...next, status: 'paper-self-assessed', completion: 'paper-self-assessed' })
  }
  return nextMain(s, '首次独立通过，可以继续主课')
}
