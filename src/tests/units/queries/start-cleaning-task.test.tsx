import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { describe, expect, it, vi } from 'vitest'

const post = vi.hoisted(() => vi.fn())
vi.mock('@/api/index', () => ({ default: { post } }))

import { useStartCleaningTaskMutation } from '@/queries/use-maps-query'

describe('start cleaning task', () => {
  it('sends only robot UUID, returns the envelope, and does not invalidate or refetch', async () => {
    const client = new QueryClient()
    const invalidate = vi.spyOn(client, 'invalidateQueries')
    const refetch = vi.spyOn(client, 'refetchQueries')
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    )
    const response = {
      data: { task_id: 'task-1', status: 'QUEUED' },
      message: 'Queued',
      statusCode: 202,
    }
    post.mockResolvedValue(response)
    const success = vi.fn()
    const { result } = renderHook(() => useStartCleaningTaskMutation({ onSuccess: success }), {
      wrapper,
    })
    await act(async () => {
      expect(await result.current.mutateAsync({ map_id: 'map-1', robot_id: 'robot-1' })).toEqual(
        response,
      )
    })
    expect(post).toHaveBeenCalledWith('/maps/map-1/cleaning-tasks', { robot_id: 'robot-1' })
    expect(success).toHaveBeenCalled()
    expect(invalidate).not.toHaveBeenCalled()
    expect(refetch).not.toHaveBeenCalled()
  })
  it('reports failure without retrying', async () => {
    post.mockReset()
    const client = new QueryClient({ defaultOptions: { mutations: { retry: 3 } } })
    const wrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    )
    const error = new Error('busy')
    post.mockRejectedValue(error)
    const onError = vi.fn()
    const { result } = renderHook(() => useStartCleaningTaskMutation({ onError }), { wrapper })
    await act(async () => {
      await expect(
        result.current.mutateAsync({ map_id: 'map-1', robot_id: 'robot-1' }),
      ).rejects.toThrow('busy')
    })
    expect(post).toHaveBeenCalledTimes(1)
    expect(onError).toHaveBeenCalled()
  })
})
