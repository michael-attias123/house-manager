import type { BillPayment } from '@/lib/db-types'
import {
  advanceDueDate,
  billStatus,
  canQuickPay,
  monthlyCost,
  recentlyPaid,
  suggestedAmount,
} from './bills'

describe('bills', () => {
  it('advances due dates like the database does', () => {
    expect(advanceDueDate('2026-01-15', 'bimonthly')).toBe('2026-03-15')
    expect(advanceDueDate('2026-11-30', 'quarterly')).toBe('2027-02-28')
    expect(advanceDueDate('2026-10-01', 'yearly')).toBe('2027-10-01')
  })

  it('normalises to a monthly cost', () => {
    expect(monthlyCost({ amount: 600, frequency: 'bimonthly' })).toBe(300)
    expect(monthlyCost({ amount: null, frequency: 'monthly' })).toBe(0)
  })

  it('knows overdue and due soon', () => {
    expect(billStatus({ next_due_date: '2026-10-16' }, '2026-10-17')).toBe('overdue')
    expect(billStatus({ next_due_date: '2026-10-20' }, '2026-10-17')).toBe('due_soon')
    expect(billStatus({ next_due_date: '2026-11-20' }, '2026-10-17')).toBe('upcoming')
  })

  it('suggests the recent average for variable bills', () => {
    const payments = [300, 330, 360].map((amount) => ({ amount }) as BillPayment)
    expect(suggestedAmount({ amount: null, amount_type: 'variable' }, payments)).toBe(330)
    expect(suggestedAmount({ amount: 4500, amount_type: 'fixed' }, payments)).toBe(4500)
    expect(suggestedAmount({ amount: 250, amount_type: 'variable' }, [])).toBe(250)
  })

  it('shows a bill as paid for a week after its payment, while nothing is due', () => {
    const bill = { id: 'b', next_due_date: '2026-11-20' }
    const paid = [{ bill_id: 'b', paid_on: '2026-10-15' }]
    expect(recentlyPaid(bill, paid, '2026-10-17')).toBe(true)
    expect(recentlyPaid(bill, paid, '2026-10-23')).toBe(false)
    expect(recentlyPaid(bill, [{ bill_id: 'x', paid_on: '2026-10-15' }], '2026-10-17')).toBe(false)
    expect(recentlyPaid({ ...bill, next_due_date: '2026-10-18' }, paid, '2026-10-17')).toBe(false)
  })

  it('pays fixed bills with an amount in one tap', () => {
    expect(canQuickPay({ amount_type: 'fixed', amount: 120 })).toBe(true)
    expect(canQuickPay({ amount_type: 'fixed', amount: null })).toBe(false)
    expect(canQuickPay({ amount_type: 'variable', amount: 300 })).toBe(false)
  })
})
