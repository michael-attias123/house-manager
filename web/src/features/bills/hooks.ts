import { useMemo, useSyncExternalStore } from 'react'
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query'
import type { Bill } from '@/lib/db-types'
import type { ISODate } from '@/lib/dates'
import { useToast } from '@/components/ui/Toast'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { expenseKeys } from '@/features/expenses/hooks'
import { deferWithPending, PendingStore, UNDO_MS } from '@/features/expenses/lib/deferred'
import {
  archiveBill,
  fetchBillPayments,
  fetchBills,
  payBill,
  restoreBill,
  saveBill,
  skipBill,
  type BillInput,
} from './api'
import { advanceDueDate } from './lib/bills'

export const billKeys = {
  all: (householdId: string) => ['bills', householdId] as const,
  list: (householdId: string) => ['bills', householdId, 'list'] as const,
  payments: (householdId: string) => ['bills', householdId, 'payments'] as const,
}

/** A payment or skip waiting for its undo window: the bill already shows its next date. */
export interface PendingBillChange {
  kind: 'paid' | 'skipped'
  nextDueDate: ISODate
}

const pendingBills = new PendingStore<PendingBillChange>()

function usePendingBills() {
  return useSyncExternalStore(pendingBills.subscribe, pendingBills.getSnapshot, pendingBills.getSnapshot)
}

/** The pending payment or skip of one bill, if any (e.g. to show "שולם" before it is saved). */
export function usePendingBill(billId: string): PendingBillChange | undefined {
  return usePendingBills().get(billId)
}

export function useBills() {
  const { household } = useHousehold()
  const query = useQuery({
    queryKey: billKeys.list(household.id),
    queryFn: () => fetchBills(household.id),
  })
  const pending = usePendingBills()
  const data = useMemo(() => {
    if (!pending.size || !query.data) return query.data
    return query.data
      .map((b) => {
        const change = pending.get(b.id)
        return change ? { ...b, next_due_date: change.nextDueDate } : b
      })
      .sort((a, b) => a.next_due_date.localeCompare(b.next_due_date))
  }, [query.data, pending])
  return data === query.data ? query : ({ ...query, data } as UseQueryResult<Bill[]>)
}

export function useBillPayments() {
  const { household } = useHousehold()
  return useQuery({
    queryKey: billKeys.payments(household.id),
    queryFn: () => fetchBillPayments(household.id),
  })
}

function useInvalidate(includeExpenses = false) {
  const { household } = useHousehold()
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: billKeys.all(household.id) }),
      includeExpenses && queryClient.invalidateQueries({ queryKey: expenseKeys.all(household.id) }),
    ])
}

export function useSaveBill() {
  const onSuccess = useInvalidate()
  return useMutation({ mutationFn: (input: BillInput) => saveBill(input), onSuccess })
}

export function useArchiveBill() {
  const onSuccess = useInvalidate()
  return useMutation({ mutationFn: archiveBill, onSuccess })
}

export function usePayBill() {
  const onSuccess = useInvalidate(true)
  return useMutation({ mutationFn: payBill, onSuccess })
}

export function useSkipBill() {
  const onSuccess = useInvalidate()
  return useMutation({ mutationFn: skipBill, onSuccess })
}

export interface PayInput {
  amount: number
  paidBy: string
  paidOn: ISODate
}

/**
 * "שולם" and "דילוג" with a few seconds to undo: the bill moves to its next
 * date at once, and pay_bill / skip_bill run when the toast ends.
 */
export function useBillActionsWithUndo() {
  const invalidateAll = useInvalidate(true)
  const { toast, dismiss } = useToast()

  function schedule(bill: Bill, kind: PendingBillChange['kind'], write: () => Promise<unknown>) {
    let toastId = 0
    const handle = deferWithPending(
      pendingBills,
      bill.id,
      { kind, nextDueDate: advanceDueDate(bill.next_due_date, bill.frequency) },
      async () => {
        await write()
        await invalidateAll()
      },
      {
        onStart: () => dismiss(toastId),
        onError: () => {
          toast(kind === 'paid' ? 'התשלום לא נרשם. אפשר לנסות שוב.' : 'הדילוג לא נשמר.', {
            tone: 'negative',
          })
          void invalidateAll()
        },
      },
    )
    toastId = toast(kind === 'paid' ? `${bill.name}: שולם` : `${bill.name}: דילוג על הפעם`, {
      tone: kind === 'paid' ? 'positive' : 'neutral',
      duration: UNDO_MS,
      action: { label: 'בטל', onClick: () => handle.cancel() },
    })
  }

  return {
    pay: (bill: Bill, input: PayInput) =>
      schedule(bill, 'paid', () => payBill({ billId: bill.id, ...input })),
    skip: (bill: Bill) => schedule(bill, 'skipped', () => skipBill(bill.id)),
  }
}

/** Archives a bill at once and offers "בטל", which makes it active again. */
export function useArchiveBillWithUndo() {
  const archive = useArchiveBill()
  const invalidate = useInvalidate()
  const { toast } = useToast()
  return {
    isPending: archive.isPending,
    async archive(bill: Bill) {
      await archive.mutateAsync(bill.id)
      toast(`החשבון ${bill.name} הועבר לארכיון`, {
        duration: UNDO_MS,
        action: {
          label: 'בטל',
          onClick: () => {
            restoreBill(bill)
              .catch(() => toast('השחזור לא נשמר.', { tone: 'negative' }))
              .finally(() => void invalidate())
          },
        },
      })
    },
  }
}
