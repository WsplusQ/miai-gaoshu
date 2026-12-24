import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(__dirname)
const quiz = readFileSync(resolve(root, 'Quiz.vue'), 'utf8')
const followup = readFileSync(resolve(root, 'Followup.vue'), 'utf8')

function section(source: string, start: string, end: string): string {
  const a = source.indexOf(start)
  expect(a, `missing start anchor: ${start}`).toBeGreaterThanOrEqual(0)
  const b = source.indexOf(end, a + start.length)
  expect(b, `missing end anchor: ${end}`).toBeGreaterThan(a)
  return source.slice(a, b)
}

describe('当场再练 UI 接线静态闸门', () => {
  it('只在已提交错答的指定自动题解析下显示入口，说明不计分且错题保留', () => {
    expect(quiz).toContain("isFollowupEligible({mode:run.mode,paper:paper.value,checked:!!checked.value,correct:quiz.isCurrentCorrect,key:run.keys[run.index]})")
    expect(quiz).toContain('v-if="followupQuestion"')
    expect(followup).toContain('不计分，原题仍在错题本')
    expect(followup).toContain('v-if="!checked"')
    expect(followup).toContain('v-else-if="!correct"')
    expect(followup).toContain('再试一次')
    expect(followup).toContain('v-if="correct"')
  })

  it('加练仅用局部作答状态，不调用主会话或学习写入接口', () => {
    for (const local of ['const pick = ref(-1)', 'const checked = ref(false)', 'const correct = ref(false)']) {
      expect(followup).toContain(local)
    }
    for (const forbidden of ['answerCurrent(', 'quiz.submit(', 'quiz.finish(', 'quiz.startQuiz(', 'study.result(', 'study.data.tasks']) {
      expect(followup).not.toContain(forbidden)
    }
    expect(quiz).not.toContain('followupOpen.value =')
    expect(quiz).toContain('followupOpen.value=false')
    expect(quiz).toContain('followupCache=new Map<string,FollowupQuestion>()')
  })

  it('加练 Escape 优先返回解析，换题重置局部状态，原题下一题仍由原流程推进', () => {
    const cancel = section(quiz, 'function cancel()', 'function leave()')
    expect(cancel).toContain('if(followupOpen.value){followupOpen.value=false;return}')
    const watcher = section(quiz, 'watch(()=>[s.value?.sessionId,s.value?.index]', 'function submit(')
    expect(watcher).toContain('followupOpen.value=false')
    expect(watcher).toContain('answer.value=')
    expect(watcher).toContain('pick.value=')
    expect(quiz).toContain('@click="s.finishedAt?leave():quiz.next()"')
  })

  it('保留原选择和解析并且只挂载一个独立加练题，不替换原题数组', () => {
    expect(quiz).toContain('v-for="(v,i) in q.options"')
    expect(quiz).toContain('q.raw.solution')
    expect(quiz).toContain('<Followup v-if="followupQuestion&&followupOpen"')
    expect(quiz).not.toContain('s.questions.push')
    expect(quiz).not.toContain('s.questions.splice')
    expect(followup).toContain('@click="emit(\'back\')"')
  })
})
