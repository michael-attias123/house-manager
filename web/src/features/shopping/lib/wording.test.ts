import { describe, expect, it } from 'vitest'
import { deletedMessage, itemCount, tripMessage, uncheckedMessage } from './wording'

describe('wording', () => {
  it('counts items', () => {
    expect(itemCount(1)).toBe('פריט אחד')
    expect(itemCount(4)).toBe('4 פריטים')
  })

  it('names a single deleted item and counts several', () => {
    expect(deletedMessage(['חלב'])).toBe('נמחק מהרשימה: חלב')
    expect(deletedMessage(['חלב', 'לחם', 'ביצים'])).toBe('נמחקו 3 פריטים')
  })

  it('says what unchecking and a trip did', () => {
    expect(uncheckedMessage(1)).toBe('פריט אחד חזר לרשימה')
    expect(uncheckedMessage(5)).toBe('5 פריטים חזרו לרשימה')
    expect(tripMessage(2, false)).toBe('הקנייה נשמרה. 2 פריטים עברו להיסטוריה')
    expect(tripMessage(1, true)).toBe('הקנייה נשמרה והוספה להתחשבנות. פריט אחד עבר להיסטוריה')
  })

  it('uses no exclamation marks or slash forms', () => {
    const texts = [deletedMessage(['א']), deletedMessage(['א', 'ב']), uncheckedMessage(2), tripMessage(3, true)]
    for (const text of texts) expect(text).not.toMatch(/[!/]/)
  })
})
