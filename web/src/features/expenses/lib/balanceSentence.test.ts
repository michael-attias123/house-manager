import { balanceSummary, withPrefix } from './balanceSentence'

describe('balanceSummary', () => {
  it('says the viewer is owed money', () => {
    const s = balanceSummary([{ from: 'yahli', to: 'me', amount: 116.75 }], 'me')
    expect(s.kind).toBe('mine')
    expect(s.lines).toEqual([{ kind: 'owed', amount: 116.75, other: 'yahli' }])
    expect(s.suggestion).toEqual({ from: 'yahli', to: 'me', amount: 116.75 })
  })

  it('says the viewer owes money', () => {
    const s = balanceSummary([{ from: 'me', to: 'yahli', amount: 40 }], 'me')
    expect(s.lines).toEqual([{ kind: 'owe', amount: 40, other: 'yahli' }])
  })

  it('is even with no transfers', () => {
    expect(balanceSummary([], 'me')).toEqual({ kind: 'even', lines: [], suggestion: undefined })
  })

  it('is clear for the viewer when only others owe each other', () => {
    const t = { from: 'a', to: 'b', amount: 10 }
    expect(balanceSummary([t], 'me')).toEqual({ kind: 'clear', lines: [], suggestion: t })
  })

  it('puts the largest of the viewer’s transfers first', () => {
    const s = balanceSummary(
      [
        { from: 'a', to: 'me', amount: 5 },
        { from: 'b', to: 'me', amount: 50 },
        { from: 'a', to: 'b', amount: 7 },
      ],
      'me',
    )
    expect(s.lines.map((l) => l.other)).toEqual(['b', 'a'])
    expect(s.suggestion?.from).toBe('b')
  })
})

describe('withPrefix', () => {
  it('joins the letter to a Hebrew name', () => {
    expect(withPrefix('מ', 'יהלי')).toBe('מיהלי')
    expect(withPrefix('ל', ' יהלי ')).toBe('ליהלי')
  })

  it('uses a maqaf before a non-Hebrew name', () => {
    expect(withPrefix('מ', 'Dana')).toBe('מ־Dana')
  })
})
