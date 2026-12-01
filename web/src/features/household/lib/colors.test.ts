import { MEMBER_COLORS } from './colors'

describe('member colours', () => {
  it('names every colour once, in Hebrew', () => {
    const values = MEMBER_COLORS.map((c) => c.value)
    const labels = MEMBER_COLORS.map((c) => c.label)
    expect(new Set(values).size).toBe(values.length)
    expect(new Set(labels).size).toBe(labels.length)
    for (const label of labels) expect(label).toMatch(/^[\u0590-\u05FF]+$/)
  })
})
