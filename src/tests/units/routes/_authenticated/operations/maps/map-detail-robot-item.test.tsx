import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { IMapDetailRobotInfo } from '@/interface/maps'
import { MapDetailRobotItem } from '@/routes/_authenticated/operations/components/maps/detail/-map-detail-robot-item'

const robot: IMapDetailRobotInfo = {
  id: 'robot-1',
  name: 'Atlas',
  serial_num: 'SN-1',
  model: 'PRO',
  connection_status: 'ONLINE',
  operational_status: 'IDLE',
}

describe('MapDetailRobotItem', () => {
  it('renders passive rows without buttons or keyboard stops when no callback is supplied', () => {
    const { container } = render(
      <ul>
        <MapDetailRobotItem robot={robot} />
      </ul>,
    )
    expect(screen.getByText('Atlas')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(container.querySelector('[tabindex]')).toBeNull()
  })

  it('supports keyboard activation when a callback is supplied', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <ul>
        <MapDetailRobotItem robot={robot} onClick={onClick} />
      </ul>,
    )
    const button = screen.getByRole('button', { name: /Atlas/ })
    await user.tab()
    expect(button).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(onClick).toHaveBeenCalledExactlyOnceWith(robot.id)
  })

  it('preserves selected and disabled row behavior', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(
      <ul>
        <MapDetailRobotItem
          robot={robot}
          onClick={onClick}
          selection={{ selected: true, disabled: true }}
        />
      </ul>,
    )
    const button = screen.getByRole('button', { name: /Atlas/ })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(button).toBeDisabled()
    await user.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })
})
