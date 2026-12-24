const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')

const root = path.resolve(__dirname, '..')
const math = path.join(root, 'src/renderer/src/math')
const source = path.join(root, 'content/题库来源')
const bankFile = path.join(math, 'arena/bank.data')
const reportFile = path.join(root, 'content/题库导入报告.json')
const dryRun = process.argv.includes('--dry-run')
const revision = readJson(path.join(source, '二校候选.json'))
const itemRevisions = new Map(asArray(revision.items).map(x => [x.key, x.question]))
const petRevisions = new Map(asArray(revision.pets).map(x => [x.key, x]))
const crossFace = readJson(path.join(source, '交叉复核题面.json'))
const crossReview = readJson(path.join(source, '交叉复核解析.json'))
const crossFaces = asArray(crossFace.questions)
const crossReviews = asArray(crossReview.cases)

function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8')) }
function listJson(dir) {
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter(x => x.endsWith('.json')).sort().map(x => path.join(dir, x)) : []
}
function asArray(value) { return Array.isArray(value) ? value : [] }
function stable(value) { return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex') }
function slug(value) { return String(value).replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') }

function normalizeQuestion(raw, sectionId, batch, originalId, role) {
  const stem = String(raw.stem || raw.prompt || '').trim()
  const skill = String(raw.skill || raw.skillId || originalId || 'unclassified').trim()
  const rawType = raw.type || raw.answer?.type
  if (!sectionId || !stem || !['choice', 'number', 'numeric'].includes(rawType)) return { reason: '缺少章节、题干，或题型不受支持' }
  let options = []
  let answer
  let kind
  if (rawType === 'choice') {
    options = asArray(raw.options).map(o => typeof o === 'string' ? { text: o, why: '' } : ({ text: String(o?.text || ''), why: String(o?.why || '') }))
    const index = Number.isInteger(raw.answer?.index) ? raw.answer.index : Number.isInteger(raw.answer) ? raw.answer : -1
    if (options.length < 2 || options.some(o => !o.text) || index < 0 || index >= options.length) return { reason: '选择题选项或答案索引无效' }
    answer = { type: 'choice', index }
    kind = 'choice'
  } else {
    const value = raw.answer?.value ?? raw.answer
    if (typeof value !== 'string' && typeof value !== 'number') return { reason: '数值题答案缺失' }
    const text = String(value).trim()
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\s*\/\s*[+-]?\d+)?$/.test(text)) return { reason: '数值答案无法由现有精确判题器表示' }
    answer = { type: 'number', value: text.replace(/\s/g, '') }
    kind = 'numeric'
  }
  const batchKey = `${batch}/${originalId}`
  const id = `q84-${slug(batchKey)}`
  const errors = asArray(raw.commonErrors).map(e => typeof e === 'string' ? { wrong: '', why: e } : e)
  return {
    question: {
      id, key: `${sectionId}:${id}`, sectionId, skillId: `${sectionId}:${skill}`, kind,
      prompt: stem, ...(kind === 'choice' ? { options } : {}), answer, hints: asArray(raw.hints).map(String),
      solution: asArray(raw.solution).map(String), commonErrors: errors,
      level: String(raw.level || ''), requires: asArray(raw.requires).map(x => `${batch}/${x}`),
      selfCheck: String(raw.check || raw.selfCheck || ''), work: String(raw.work || ''),
      pet: String(raw.pet || ''),
      role: role || raw.category || (batch.startsWith('variant-') ? '变式题' : '基础题'),
      course: false, sourceBatch: batch, sourceId: String(originalId),
      sourceVerified: raw.source?.verified === true
    },
    meta: { label: String(raw.skill || raw.category || originalId), stem: '', method: String(raw.check || raw.selfCheck || '') }
  }
}

const base = readJson(bankFile)
const kept = base.questions.filter(q => !q.sourceBatch)
const meta = { ...base.meta }
for (const q of base.questions) if (q.sourceBatch) delete meta[q.id]
const imported = []
const isolated = []
const sourceCounts = {}
const seen = new Set(kept.map(q => q.id))
const sourceLookup = new Map()
const usedPetRevisions = new Set()
const accepted = []
const exactStems = new Set(kept.map(q => `${q.sectionId}\0${q.prompt.replace(/\s+/g, '').normalize('NFC')}`))

function addFile(file, kind) {
  const data = readJson(file)
  const name = path.basename(file, '.json')
  const section = String(data.sectionId || '')
  if (kind === 'variant') {
    const batch = `variant-${name}`
    for (const row of asArray(data.variants)) {
      const revisionKey = `${name}/${row.id}`
      const revised = itemRevisions.get(revisionKey)
      const sourceRow = revised || row
      const out = normalizeQuestion(sourceRow, section, batch, row.id, '变式题')
      if (!out.reason && revised) out.question.sourceRevision = '二校指定替换'
      if (out.reason) isolated.push({ batch, id: row.id, reason: out.reason })
      else {
        sourceLookup.set(revisionKey, out.question)
        const pet = petRevisions.get(revisionKey)
        if (pet && pet.stem === out.question.prompt) { out.question.pet = pet.pet; usedPetRevisions.add(revisionKey) }
        else if (pet) isolated.push({ batch, id: row.id, reason: '二校台词题干与修订题不一致' })
        imported.push(out)
      }
    }
  } else {
    for (const row of asArray(data.questions)) {
      const batch = `${kind}-${name}`
      const revisionKey = `${name}/${row.id}`
      const revised = itemRevisions.get(revisionKey)
      const out = normalizeQuestion(revised || row, section, batch, row.id, row.category)
      if (!out.reason && revised) out.question.sourceRevision = '二校指定替换'
      if (out.reason) isolated.push({ batch, id: row.id, reason: out.reason })
      else {
        sourceLookup.set(revisionKey, out.question)
        const pet = petRevisions.get(revisionKey)
        if (pet && pet.stem === out.question.prompt) { out.question.pet = pet.pet; usedPetRevisions.add(revisionKey) }
        else if (pet) isolated.push({ batch, id: row.id, reason: '二校台词题干与修订题不一致' })
        imported.push(out)
      }
    }
  }
}

for (const file of listJson(path.join(source, '旧稿'))) addFile(file, 'legacy')
for (const file of listJson(path.join(source, '教学已交'))) addFile(file, 'teaching')
for (const file of listJson(path.join(source, '变式已交'))) addFile(file, 'variant')

const crossReviewByKey = new Map(crossReviews.map(x => [x.key, x.review]))
const crossCheck = crossFaces.map(face => {
  const slash = face.key.indexOf('/')
  const batch = face.key.slice(0, slash)
  const id = face.key.slice(slash + 1)
  const actual = sourceLookup.get(`${batch}/${id}`)
  const review = crossReviewByKey.get(face.key)
  const options = (actual?.options || []).map(x => x.text)
  const reviewedAnswer = actual?.kind === 'choice' ? Number(review?.answer) : String(review?.answer).replace(/\s/g, '')
  const correctAnswer = actual?.kind === 'choice' ? actual.answer.index : String(actual?.answer?.value || '')
  const ok = !!actual && !!review && actual.prompt === face.stem &&
    JSON.stringify(options) === JSON.stringify(face.options) &&
    reviewedAnswer === correctAnswer &&
    (review.verdict === 'ok' || review.verdict === 'correct')
  if (!ok) isolated.push({ batch: '交叉复核', id: face.key, reason: '题面、选项或复核记录未能和导入版本对齐' })
  return { key: face.key, aligned: ok }
})

const usedRevisions = new Set(imported.filter(x => x.question.sourceRevision).map(x => `${x.question.sourceBatch.replace(/^(?:legacy|teaching|variant)-/, '')}/${x.question.sourceId}`))
for (const row of asArray(revision.items)) if (!usedRevisions.has(row.key)) isolated.push({ batch: '二校候选', id: row.key, reason: '未能唯一映射到导入题' })

for (const out of imported) {
  const q = out.question
  if (seen.has(q.id)) {
    isolated.push({ batch: q.sourceBatch, id: q.sourceId, reason: '导入键重复' })
    continue
  }
  const stemKey = `${q.sectionId}\0${q.prompt.replace(/\s+/g, '').normalize('NFC')}`
  if (exactStems.has(stemKey)) {
    isolated.push({ batch: q.sourceBatch, id: q.sourceId, reason: '与本节已有题干完全重复，待核题目身份' })
    continue
  }
  exactStems.add(stemKey)
  seen.add(q.id)
  accepted.push(q)
  meta[q.id] = out.meta
  sourceCounts[q.sourceBatch] = (sourceCounts[q.sourceBatch] || 0) + 1
}
const merged = { ...base, meta, questions: [...kept, ...accepted] }
const digest = stable(accepted)
const report = {
  version: '0.8.4-import-v1', dryRun, baseCount: kept.length,
  acceptedCount: accepted.length, isolatedCount: isolated.length,
  sourceCounts, isolated, importedSha256: digest,
  appliedSecondReview: imported.filter(x => x.question.sourceRevision).length,
  appliedPetRevision: usedPetRevisions.size,
  matchedPetLines: usedPetRevisions.size,
  crossReviewAligned: crossCheck.filter(x => x.aligned).length,
  note: '结构核对不等于逐题人工验算；源文件盲审范围见协作交接记录。'
}
console.log(JSON.stringify({ baseCount: kept.length, acceptedCount: accepted.length, isolatedCount: isolated.length, sampleIsolated: isolated.slice(0, 5), importedSha256: digest }, null, 2))
if (!dryRun) {
  fs.writeFileSync(bankFile, JSON.stringify(merged))
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2) + '\n')
}
