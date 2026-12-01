import { formatILS } from '@/lib/money'
import { balanceSentence, balanceSentences, prefixName, transferSentence } from './balanceText'

const names: Record<string, string> = { me: 'מיכאל', dana: 'דנה', tom: 'Tom' }
const nameOf = (id: string) => names[id]

describe('prefixName', () => {
  it('attaches to a Hebrew name and uses a maqaf otherwise', () => {
    expect(prefixName('מ', 'דנה')).toBe('מדנה')
    expect(prefixName('ל', ' Tom ')).toBe('ל־Tom')
  })
})

describe('transferSentence', () => {
  it('says what is owed to the viewer', () => {
    const s = transferSentence({ from: 'dana', to: 'me', amount: 120.5 }, 'me', nameOf)
    expect(s.tone).toBe('positive')
    expect(s.before).toBe('מגיע לך')
    expect(s.amount).toBe(formatILS(120.5))
    expect(s.after).toBe('מדנה')
    expect(s.text).toBe(`מגיע לך ${formatILS(120.5)} מדנה`)
  })

  it('says what the viewer should transfer', () => {
    const s = transferSentence({ from: 'me', to: 'tom', amount: 40 }, 'me', nameOf)
    expect(s.tone).toBe('negative')
    expect(s.text).toBe(`עליך להעביר ${formatILS(40)} ל־Tom`)
  })

  it('names both sides of a transfer between others, without a gendered verb', () => {
    const s = transferSentence({ from: 'dana', to: 'tom', amount: 10 }, 'me', nameOf)
    expect(s.tone).toBe('neutral')
    expect(s.text).toBe(`העברה מדנה ל־Tom: ${formatILS(10)}`)
  })

  it('falls back to a neutral word for an unknown member', () => {
    expect(transferSentence({ from: 'x', to: 'me', amount: 5 }, 'me', nameOf).after).toBe('מחבר הבית')
  })
})

describe('balanceSentence(s)', () => {
  it('is even without transfers', () => {
    const s = balanceSentence([], 'me', nameOf)
    expect(s).toMatchObject({ tone: 'neutral', text: 'אתם מאוזנים', amount: '' })
    expect(s.transfer).toBeUndefined()
  })

  it("puts the viewer's own transfers first, larger first", () => {
    const list = balanceSentences(
      [
        { from: 'dana', to: 'tom', amount: 500 },
        { from: 'me', to: 'tom', amount: 20 },
        { from: 'dana', to: 'me', amount: 80 },
      ],
      'me',
      nameOf,
    )
    expect(list.map((s) => s.tone)).toEqual(['positive', 'negative', 'neutral'])
    expect(balanceSentence([{ from: 'me', to: 'dana', amount: 1 }], 'me', nameOf).tone).toBe('negative')
  })
})
