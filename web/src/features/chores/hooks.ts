import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Chore } from '@/lib/db-types'
import { addDays, todayISO } from '@/lib/dates'
import { useRealtimeInvalidate } from '@/lib/realtime'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { useToast } from '@/components/ui/Toast'
import {
  archiveChore,
  completeChore,
  fetchChores,
  fetchCompletions,
  restoreChore,
  saveChore,
  undoCompletion,
  type ChoreInput,
} from './api'
import { completionUpdate, stateBeforeCompletion } from './lib/chores'

export const choreKeys = {
  all: (householdId: string) => ['chores', householdId] as const,
  list: (householdId: string) => ['chores', householdId, 'list'] as const,
  completions: (householdId: string) => ['chores', householdId, 'completions'] as const,
}

export function useChores() {
  const { household } = useHousehold()
  useRealtimeInvalidate('chores', household.id, [choreKeys.all(household.id)])
  return useQuery({ queryKey: choreKeys.list(household.id), queryFn: () => fetchChores(household.id) })
}

/** The last ~6 months, enough for monthly stats and insights. */
export function useChoreCompletions() {
  const { household } = useHousehold()
  return useQuery({
    queryKey: choreKeys.completions(household.id),
    queryFn: () => fetchCompletions(household.id, addDays(todayISO(), -186)),
  })
}

function useInvalidate() {
  const { household } = useHousehold()
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: choreKeys.all(household.id) })
}

export function useSaveChore() {
  const onSuccess = useInvalidate()
  return useMutation({ mutationFn: (input: ChoreInput) => saveChore(input), onSuccess })
}

/** Puts `chore` (or its changed fields) into the cached list, or takes it out when inactive. */
function useSetCachedChore() {
  const { household } = useHousehold()
  const queryClient = useQueryClient()
  const key = choreKeys.list(household.id)
  return async (chore: Chore) => {
    await queryClient.cancelQueries({ queryKey: key })
    const previous = queryClient.getQueryData<Chore[]>(key)
    queryClient.setQueryData<Chore[]>(key, (chores = []) =>
      [...chores.filter((c) => c.id !== chore.id), chore]
        .filter((c) => c.active)
        .sort((a, b) => a.next_due.localeCompare(b.next_due)),
    )
    return { previous }
  }
}

export function useArchiveChore() {
  const { household } = useHousehold()
  const queryClient = useQueryClient()
  const setCached = useSetCachedChore()
  const onSettled = useInvalidate()
  return useMutation({
    mutationFn: (chore: Chore) => archiveChore(chore.id),
    onMutate: (chore) => setCached({ ...chore, active: false }),
    onError: (_err, _chore, context) =>
      context?.previous && queryClient.setQueryData(choreKeys.list(household.id), context.previous),
    onSettled,
  })
}

export function useRestoreChore() {
  const setCached = useSetCachedChore()
  const onSettled = useInvalidate()
  return useMutation({
    mutationFn: (chore: Chore) => restoreChore(chore.id),
    onMutate: (chore) => setCached({ ...chore, active: true }),
    onSettled,
  })
}

/** Deletes (archives) a chore at once, with an undo toast that brings it back. */
export function useArchiveChoreWithUndo() {
  const archive = useArchiveChore()
  const restore = useRestoreChore()
  const { toast } = useToast()
  return (chore: Chore) => {
    const pending = archive.mutateAsync(chore)
    pending.then(
      () =>
        toast('המטלה נמחקה', {
          action: { label: 'בטל', onClick: () => restore.mutate(chore) },
        }),
      () => toast('המחיקה לא הצליחה. אפשר לנסות שוב.', { tone: 'negative' }),
    )
    return pending
  }
}

export function useUndoCompletion() {
  const setCached = useSetCachedChore()
  const onSettled = useInvalidate()
  return useMutation({
    mutationFn: ({ chore, completionId }: { chore: Chore; completionId: string }) =>
      undoCompletion(chore.id, completionId, stateBeforeCompletion(chore)),
    onMutate: ({ chore }) => setCached(chore),
    onSettled,
  })
}

export function useCompleteChore() {
  const { household, members, user } = useHousehold()
  const queryClient = useQueryClient()
  const key = choreKeys.list(household.id)
  return useMutation({
    mutationFn: ({ chore, doneBy = user.id }: { chore: Chore; doneBy?: string }) => {
      const today = todayISO()
      return completeChore(chore, completionUpdate(chore, members, doneBy, today), doneBy, today)
    },
    onMutate: async ({ chore, doneBy = user.id }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<Chore[]>(key)
      const update = completionUpdate(chore, members, doneBy, todayISO())
      queryClient.setQueryData<Chore[]>(key, (chores = []) =>
        chores
          .map((c) => (c.id === chore.id ? { ...c, ...update } : c))
          .filter((c) => c.active)
          .sort((a, b) => a.next_due.localeCompare(b.next_due)),
      )
      return { previous }
    },
    onError: (_err, _vars, context) => context?.previous && queryClient.setQueryData(key, context.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: choreKeys.all(household.id) }),
  })
}

/**
 * Marks a chore done at once and shows a toast whose "בטל" removes the
 * completion and puts the chore back as it was (due day, turn, active).
 */
export function useCompleteChoreWithUndo() {
  const complete = useCompleteChore()
  const undo = useUndoCompletion()
  const { toast } = useToast()
  return (chore: Chore) => {
    const pending = complete.mutateAsync({ chore })
    pending.catch(() => toast('הסימון לא נשמר. אפשר לנסות שוב.', { tone: 'negative' }))
    toast(`סומן כבוצע: ${chore.title}`, {
      tone: 'positive',
      action: {
        label: 'בטל',
        onClick: () => {
          pending.then(
            (completionId) =>
              undo.mutate({ chore, completionId }),
            () => undefined,
          )
        },
      },
    })
  }
}
