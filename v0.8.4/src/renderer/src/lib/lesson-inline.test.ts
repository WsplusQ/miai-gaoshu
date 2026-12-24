import { describe, expect, it } from 'vitest'
import { lessonParts, lessonTex } from '../math/inlineMath'
import units from '../math/textbook.json'

describe('双版课堂行内公式', () => {
  it('区分曲面、级数、向量和一般乘积', () => {
    expect(lessonTex('Σ')).toBe('\\Sigma')
    expect(lessonTex('∬_Σ')).toContain('_\\Sigma')
    expect(lessonTex('Σ_{n=1}^∞')).toContain('\\sum _{n=1}^\\infty')
    expect(lessonTex('axbx+ayby+azbz')).toBe('a_xb_x+a_yb_y+a_zb_z')
    expect(lessonTex('ax+b')).toBe('ax+b')
    expect(lessonTex('a_n')).toBe('a_n')
    expect(lessonTex('√(x²+y²)')).toBe('\\sqrt{x^{2}+y^{2}}')
    expect(lessonTex('f_xy')).toBe('f_{xy}')
    expect(lessonTex('x̄')).toContain('\\bar x')
    expect(lessonTex('lim_{x→0}')).toContain('\\lim _{x\\to 0}')
  })
  it('两版原文可以无损还原，公式没有降级为裸文本', () => {
    let count=0
    for (const u of units) for (const v of Object.values(u.versions)) {
      const prose=[v.intro,v.tip,v.walk.prompt,...v.concept.flatMap(c=>[c.heading,c.text]),...v.walk.steps.map(s=>s.note)]
      for (const text of prose) {
        const parts=lessonParts(text)
        expect(parts.map(p=>p.source).join(''),u.id).toBe(text)
        expect(text,u.id).not.toMatch(/[\u0000-\u0008]|<\|endoftext\|>/)
        for (const p of parts) {
          if (p.html) {
            expect(p.html,u.id).toContain('class="katex"')
            count++
          } else expect(p.source,u.id).not.toMatch(/[_^∫∑Σ√∬∭∮∯]/)
        }
      }
    }
    expect(count).toBeGreaterThan(5500)
  })
  it('保留未识别的文本，不直传 HTML', () => {
    const parts=lessonParts('先看 x<0。<img src=x> 试一下 _{')
    expect(parts.some(p=>p.html?.includes('<img'))).toBe(false)
    expect(parts.at(-1)?.source).toContain('_{')
  })
})
