import { useMemo, useSyncExternalStore } from 'react'
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query'
import { useRealtimeInvalidate } from '@/lib/realtime'
import { useToast } from '@/components/ui/Toast'
import { useHousehold } from '@/features/household/HouseholdProvider'
import {
  addSettlement,
  deleteExpense,
  deleteSettlement,
  fetchBalances,
  fetchExpenses,
  fetchSettlements,
  saveExpense,
  type ExpenseWithShares,
  type SaveExpenseInput,
} from './api'
import type { Settlement } from '@/lib/db-types'
import {
  applyBalanceDeltas,
  expenseRemovalDelta,
  settlementRemovalDelta,
  type BalanceDelta,
} from './lib/balances'
import { deferWithPending, PendingStore, UNDO_MS } from './lib/deferred'

export const expenseKeys = {
  all: (householdId: string) => ['expenses', householdId] as const,
  list: (householdId: string) => ['expenses', householdId, 'list'] as const,
  balances: (householdId: string) => ['expenses', householdId, 'balances'] as const,
  settlements: (householdId: string) => ['expenses', householdId, 'settlements'] as const,
}

/** Deletions waiting for their undo window: the row is hidden and the balance already moved. */
interface PendingRemoval {
  id: string
  delta: BalanceDelta
}

const pendingRemovals = new PendingStore<PendingRemoval>()

function usePendingRemovals() {
  return useSyncExternalStore(
    pendingRemovals.subscribe,
    pendingRemovals.getSnapshot,
    pendingRemovals.getSnapshot,
  )
}

/** The query with its data replaced (a pending change applied on top of the server's rows). */
function withData<T>(query: UseQueryResult<T>, data: T | undefined): UseQueryResult<T> {
  return data === query.data ? query : ({ ...query, data } as UseQueryResult<T>)
}

export function useExpenses() {
  const { household } = useHousehold()
  useRealtimeInvalidate('expenses', household.id, [expenseKeys.all(household.id)])
  const query = useQuery({
    queryKey: expenseKeys.list(household.id),
    queryFn: () => fetchExpenses(household.id),
  })
  const pending = usePendingRemovals()
  const data = useMemo(
    () =>
      pending.size && query.data
        ? query.data.filter((e) => !pending.has(`expense:${e.id}`))
        : query.data,
    [query.data, pending],
  )
  return withData(query, data)
}

/** Net balance per member (positive: is owed money), with pending undoable changes applied. */
export function useBalances() {
  const { household } = useHousehold()
  const query = useQuery({
    queryKey: expenseKeys.balances(household.id),
    queryFn: () => fetchBalances(household.id),
  })
  const pending = usePendingRemovals()
  const data = useMemo(
    () =>
      pending.size && query.data
        ? applyBalanceDeltas(
            query.data,
            [...pending.values()].map((p) => p.delta),
          )
        : query.data,
    [query.data, pending],
  )
  return withData(query, data)
}

export function useSettlements() {
  const { household } = useHousehold()
  const query = useQuery({
    queryKey: expenseKeys.settlements(household.id),
    queryFn: () => fetchSettlements(household.id),
  })
  const pending = usePendingRemovals()
  const data = useMemo(
    () =>
      pending.size && query.data
        ? query.data.filter((s) => !pending.has(`settlement:${s.id}`))
        : query.data,
    [query.data, pending],
  )
  return withData(query, data)
}

function useInvalidateExpenses() {
  const { household } = useHousehold()
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: expenseKeys.all(household.id) })
}

export function useSaveExpense() {
  const invalidate = useInvalidateExpenses()
  return useMutation({
    mutationFn: (input: SaveExpenseInput) => saveExpense(input),
    onSuccess: invalidate,
  })
}

export function useDeleteExpense() {
  const invalidate = useInvalidateExpenses()
  return useMutation({ mutationFn: deleteExpense, onSuccess: invalidate })
}

export function useAddSettlement() {
  const invalidate = useInvalidateExpenses()
  return useMutation({
    mutationFn: (input: Parameters<typeof addSettlement>[0]) => addSettlement(input),
    onSuccess: invalidate,
  })
}

export function useDeleteSettlement() {
  const invalidate = useInvalidateExpenses()
  return useMutation({
    mutationFn: (s: Settlement) => deleteSettlement(s.id),
    onSuccess: invalidate,
  })
}

/**
 * Removes a row with a few seconds to undo: it disappears and the balance
 * moves at once, the delete reaches the server when the toast ends.
 */
function useRemoveWithUndo() {
  const invalidate = useInvalidateExpenses()
  const { toast, dismiss } = useToast()
  return (key: string, removal: PendingRemoval, write: () => Promise<void>, message: string) => {
    let toastId = 0
    const handle = deferWithPending(
      pendingRemovals,
      key,
      removal,
      async () => {
        await write()
        await invalidate()
      },
      {
        onStart: () => dismiss(toastId),
        onError: () => {
          toast('המחיקה לא נשמרה. אפשר לנסות שוב.', { tone: 'negative' })
          void invalidate()
        },
      },
    )
    toastId = toast(message, {
      duration: UNDO_MS,
      action: { label: 'בטל', onClick: () => handle.cancel() },
    })
  }
}

/** Deletes an expense after the undo window; returns nothing, the toast carries "בטל". */
export function useDeleteExpenseWithUndo() {
  const remove = useRemoveWithUndo()
  return (expense: ExpenseWithShares) =>
    remove(
      `expense:${expense.id}`,
      { id: expense.id, delta: expenseRemovalDelta(expense) },
      () => deleteExpense(expense.id),
      'ההוצאה נמחקה',
    )
}

export function useDeleteSettlementWithUndo() {
  const remove = useRemoveWithUndo()
  return (settlement: Settlement) =>
    remove(
      `settlement:${settlement.id}`,
      { id: settlement.id, delta: settlementRemovalDelta(settlement) },
      () => deleteSettlement(settlement.id),
      'ההעברה נמחקה',
    )
}

/**
 * Records a transfer at once (the balance is shared truth) and offers "בטל",
 * which deletes the new row again.
 */
export function useAddSettlementWithUndo() {
  const add = useAddSettlement()
  const invalidate = useInvalidateExpenses()
  const { toast } = useToast()
  return {
    isPending: add.isPending,
    async record(input: Parameters<typeof addSettlement>[0]) {
      const id = await add.mutateAsync(input)
      toast('ההעברה נרשמה, החשבון עודכן', {
        tone: 'positive',
        duration: UNDO_MS,
        action: {
          label: 'בטל',
          onClick: () => {
            deleteSettlement(id)
              .then(() => toast('ההעברה בוטלה'))
              .catch(() => toast('הביטול לא נשמר. אפשר למחוק את ההעברה מהרשימה.', { tone: 'negative' }))
              .finally(() => void invalidate())
          },
        },
      })
    },
  }
}
