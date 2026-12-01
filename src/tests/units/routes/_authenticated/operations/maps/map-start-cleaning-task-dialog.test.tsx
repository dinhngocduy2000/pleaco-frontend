import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { IMapDetailInfo } from '@/interface/maps'

const state = vi.hoisted(() => ({ mutate: vi.fn(), isPending: false }))
vi.mock('@tanstack/react-router', () => ({ useParams: () => ({ map_id: 'map-1' }) }))
vi.mock('@/queries/use-auth-query', () => ({
  useProfileQuery: () => ({ data: { data: { group_id: 'group-1' } } }),
}))
vi.mock('@/queries/use-maps-query', () => ({
  useStartCleaningTaskMutation: () => state,
  useMapDetailQuery: () => ({ data: { data: map } }),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import { MapStartCleaningTaskDialog } from '@/routes/_authenticated/operations/components/maps/detail/-map-start-cleaning-task-dialog'

const map = {
  id: 'map-1',
  robots: [
    {
      id: 'robot-1',
      name: 'Atlas',
      model: 'PRO',
      serial_num: 'SN-1',
      connection_status: 'ONLINE',
      operational_status: 'IDLE',
    },
  ],
} as IMapDetailInfo

describe('cleaning dialog', () => {
  beforeEach(() => {
    state.mutate.mockReset()
    state.isPending = false
  })
  it('requires selection, prevents duplicate submission, and closes on success', async () => {
    const user = userEvent.setup()
    const setOpen = vi.fn()
    render(<MapStartCleaningTaskDialog map={map} canStart open setOpen={setOpen} />)
    const start = screen.getByRole('button', { name: 'Start' })
    expect(start).toBeDisabled()
    await user.click(screen.getByRole('button', { name: /Atlas/ }))
    await user.click(start)
    await user.click(start)
    expect(state.mutate).toHaveBeenCalledTimes(1)
    expect(state.mutate.mock.calls[0][0]).toEqual({ map_id: 'map-1', robot_id: 'robot-1' })
    act(() => state.mutate.mock.calls[0][1].onSuccess())
    expect(setOpen).toHaveBeenCalledWith(false)
  })
  it('drops a removed selection and disables submission after permission loss', async () => {
    const user = userEvent.setup()
    const setOpen = vi.fn()
    const view = render(<MapStartCleaningTaskDialog map={map} canStart open setOpen={setOpen} />)
    await user.click(screen.getByRole('button', { name: /Atlas/ }))
    view.rerender(<MapStartCleaningTaskDialog map={map} canStart={false} open setOpen={setOpen} />)
    expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled()
    view.rerender(
      <MapStartCleaningTaskDialog map={{ ...map, robots: [] }} canStart open setOpen={setOpen} />,
    )
    view.rerender(<MapStartCleaningTaskDialog map={map} canStart open setOpen={setOpen} />)
    expect(screen.getByRole('button', { name: /Atlas/ })).toHaveAttribute('aria-pressed', 'false')
  })
  it('keeps the dialog open on error and allows retry', async () => {
    const user = userEvent.setup()
    const setOpen = vi.fn()
    render(<MapStartCleaningTaskDialog map={map} canStart open setOpen={setOpen} />)
    await user.click(screen.getByRole('button', { name: /Atlas/ }))
    await user.click(screen.getByRole('button', { name: 'Start' }))
    act(() => {
      state.mutate.mock.calls[0][1].onError(new Error('busy'))
      state.mutate.mock.calls[0][1].onSettled()
    })
    expect(setOpen).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /Atlas/ })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(state.mutate).toHaveBeenCalledTimes(2)
  })
})
