import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, renderHook, screen, waitFor } from '@testing-library/react'
import type { Chore } from '@/lib/db-types'
import { ToastProvider } from '@/components/ui/Toast'
import * as api from './api'
import { choreKeys, useArchiveChoreWithUndo, useCompleteChoreWithUndo } from './hooks'

vi.mock('./api', () => ({
  fetchChores: vi.fn(),
  fetchCompletions: vi.fn(),
  saveChore: vi.fn(),
  archiveChore: vi.fn(async () => undefined),
  restoreChore: vi.fn(async () => undefined),
  completeChore: vi.fn(async () => 'completion-1'),
  undoCompletion: vi.fn(async () => undefined),
}))

vi.mock('@/features/household/HouseholdProvider', () => ({
  useHousehold: () => ({
    household: { id: 'h' },
    members: [{ user_id: 'a' }, { user_id: 'b' }],
    user: { id: 'a' },
  }),
}))

const chore: Chore = {
  id: 'c',
  household_id: 'h',
  title: 'זבל',
  emoji: '🗑️',
  recurrence: 'every_n_days',
  interval_days: 2,
  weekdays: null,
  assignment: 'rotate',
  assignee_id: 'a',
  next_due: '2020-01-01',
  active: true,
}

function setup() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  queryClient.setQueryData(choreKeys.list('h'), [chore])
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  )
  return { queryClient, wrapper }
}

describe('chore undo', () => {
  beforeEach(() => vi.clearAllMocks())

  it('undoes a completion: deletes it and writes the chore back as it was', async () => {
    const { wrapper } = setup()
    const { result } = renderHook(() => useCompleteChoreWithUndo(), { wrapper })
    act(() => result.current(chore))
    await waitFor(() => expect(api.completeChore).toHaveBeenCalledTimes(1))
    fireEvent.click(screen.getByRole('button', { name: 'בטל' }))
    await waitFor(() =>
      expect(api.undoCompletion).toHaveBeenCalledWith('c', 'completion-1', {
        next_due: '2020-01-01',
        active: true,
        assignee_id: 'a',
      }),
    )
  })

  it('undoes a delete by restoring the chore', async () => {
    const { queryClient, wrapper } = setup()
    const { result } = renderHook(() => useArchiveChoreWithUndo(), { wrapper })
    await act(() => result.current(chore))
    expect(api.archiveChore).toHaveBeenCalledWith('c')
    expect(queryClient.getQueryData<Chore[]>(choreKeys.list('h'))).toEqual([])
    fireEvent.click(await screen.findByRole('button', { name: 'בטל' }))
    await waitFor(() => expect(api.restoreChore).toHaveBeenCalledWith('c'))
  })
})
