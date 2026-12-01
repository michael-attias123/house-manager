import {
  applyBalanceDeltas,
  expenseRemovalDelta,
  settlementRemovalDelta,
  simplifyDebts,
} from './balances'

describe('pending balance changes', () => {
  it('undoes an expense: the payer paid less, the sharers owe less', () => {
    const delta = expenseRemovalDelta({
      amount: '100.01',
      paid_by: 'a',
      expense_shares: [
        { user_id: 'a', amount: 50.01 },
        { user_id: 'b', amount: '50' },
      ],
    })
    expect(delta).toEqual({ a: -50, b: 50 })
    expect(applyBalanceDeltas({ a: 50, b: -50 }, [delta])).toEqual({ a: 0, b: 0 })
  })

  it('undoes a settlement and keeps agorot exact', () => {
    const delta = settlementRemovalDelta({ from_user: 'b', to_user: 'a', amount: 0.1 })
    expect(applyBalanceDeltas({ a: 0.2, b: -0.2 }, [delta, delta])).toEqual({ a: 0.4, b: -0.4 })
    expect(settlementRemovalDelta({ from_user: 'a', to_user: 'a', amount: 5 })).toEqual({})
  })

  it('adds members that only appear in a delta', () => {
    expect(applyBalanceDeltas({}, [{ c: 3 }])).toEqual({ c: 3 })
  })
})

describe('simplifyDebts', () => {
  it('creates one transfer for two people', () => {
    expect(simplifyDebts({ a: 40, b: -40 })).toEqual([{ from: 'b', to: 'a', amount: 40 }])
  })

  it('returns nothing when settled', () => {
    expect(simplifyDebts({ a: 0, b: 0 })).toEqual([])
    expect(simplifyDebts({ a: 0.001, b: -0.001 })).toEqual([])
  })

  it('settles several people with few transfers', () => {
    const transfers = simplifyDebts({ a: 100, b: -70, c: -30 })
    expect(transfers).toEqual([
      { from: 'b', to: 'a', amount: 70 },
      { from: 'c', to: 'a', amount: 30 },
    ])
  })
})
