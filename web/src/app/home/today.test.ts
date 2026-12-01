import type { Bill, BillPayment, Chore } from '@/lib/db-types'
import { todayItems } from './today'

const TODAY = '2026-12-01'

function bill(over: Partial<Bill>): Bill {
  return {
    id: 'b',
    household_id: 'h',
    name: 'חשמל',
    provider: null,
    category: 'bills',
    icon: '💡',
    amount_type: 'fixed',
    amount: 300,
    frequency: 'monthly',
    next_due_date: TODAY,
    paid_by_default: null,
    auto_create: false,
    active: true,
    notes: null,
    ...over,
  }
}

function chore(over: Partial<Chore>): Chore {
  return {
    id: 'c',
    household_id: 'h',
    title: 'כביסה',
    emoji: '🧺',
    recurrence: 'daily',
    interval_days: null,
    weekdays: null,
    assignment: 'anyone',
    assignee_id: null,
    next_due: TODAY,
    active: true,
    ...over,
  }
}

describe('todayItems', () => {
  it('lists bills and chores due today or earlier, oldest first', () => {
    const items = todayItems(
      [bill({ id: 'b1' }), bill({ id: 'b2', name: 'מים', next_due_date: '2026-11-28' })],
      [],
      [chore({ id: 'c1' }), chore({ id: 'c2', next_due: '2026-12-02' })],
      TODAY,
    )
    expect(items.map((i) => i.key)).toEqual(['bill:b2', 'bill:b1', 'chore:c1'])
    expect(items[0].overdue).toBe(true)
    expect(items[1].overdue).toBe(false)
  })

  it('leaves out standing orders and future bills', () => {
    const items = todayItems(
      [bill({ id: 'auto', auto_create: true }), bill({ id: 'later', next_due_date: '2026-12-09' })],
      [],
      [],
      TODAY,
    )
    expect(items).toEqual([])
  })

  it('suggests the amount from the bill or its recent payments', () => {
    const payment = (amount: number): BillPayment => ({
      id: `p${amount}`,
      bill_id: 'v',
      household_id: 'h',
      due_date: '2026-10-01',
      amount,
      paid_on: '2026-10-01',
      paid_by: 'u',
      expense_id: null,
    })
    const [fixed, variable, unknown] = todayItems(
      [
        bill({ id: 'f', name: 'א' }),
        bill({ id: 'v', name: 'ב', amount_type: 'variable', amount: null }),
        bill({ id: 'n', name: 'ג', amount_type: 'variable', amount: null }),
      ],
      [payment(100), payment(200)],
      [],
      TODAY,
    )
    expect(fixed.kind === 'bill' && fixed.amount).toBe(300)
    expect(variable.kind === 'bill' && variable.amount).toBe(150)
    expect(unknown.kind === 'bill' && unknown.amount).toBeNull()
  })
})
