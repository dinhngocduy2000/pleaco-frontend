import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { type ComponentType, type PropsWithChildren, type ReactNode, Suspense } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DockingStationHeading, GeometryType, MapStatus, MapZoneType } from '@/enum/maps'
import { ROBOT_CONNECTION_STATUS, ROBOT_OPERATION_STATUS, RobotModel } from '@/enum/robot'
import type { IMapDetailInfo } from '@/interface/maps'

const { useMapDetailQueryMock, useProfileQueryMock, useRouteParamsMock } = vi.hoisted(() => ({
  useMapDetailQueryMock: vi.fn(),
  useProfileQueryMock: vi.fn(),
  useRouteParamsMock: vi.fn(),
}))

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()

  return {
    ...actual,
    Link: ({ children }: { children: ReactNode }) => <a href="/operations/maps">{children}</a>,
    useParams: useRouteParamsMock,
    createFileRoute: () => (options: { component: () => ReactNode }) => ({
      options,
      useParams: useRouteParamsMock,
    }),
  }
})
vi.mock('@/queries/use-auth-query', () => ({ useProfileQuery: useProfileQueryMock }))
vi.mock('@/queries/use-maps-query', () => ({
  useMapDetailQuery: useMapDetailQueryMock,
  useStartCleaningTaskMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateMapMetadataMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))
vi.mock('@/queries/use-tags-query', () => ({ useTagsQuery: () => ({ data: { data: [] } }) }))
vi.mock('@/routes/_authenticated/operations/components/maps/detail/-map-detail-grid', () => ({
  MapDetailGrid: ({ map }: { map: IMapDetailInfo }) => (
    <section className="order-first" data-testid="map-detail-grid">
      {map.zones.length} zones
    </section>
  ),
}))
vi.mock(
  '@/routes/_authenticated/operations/components/maps/map-preview-editor/-map-boundary-step',
  () => ({
    MapBoundaryStep: ({
      map,
      zones,
      dockingStations,
    }: {
      map: { geometry?: unknown; id: string }
      zones?: { id: string }[]
      dockingStations?: { id: string }[]
    }) => (
      <div
        data-editor-map={JSON.stringify(map)}
        data-testid="map-boundary-step"
        data-zones={zones?.map((zone) => zone.id).join(',')}
        data-docking-stations={dockingStations?.map((station) => station.id).join(',')}
      />
    ),
  }),
)

import {
  getBoundaryEditorPoints,
  getZoneCounts,
} from '@/routes/_authenticated/operations/components/maps/detail/-map-detail-utils'
import { Route } from '@/routes/_authenticated/operations/maps/$map_id'

const MapDetailPage = (Route as unknown as { options: { component: ComponentType } }).options
  .component

const createQueryWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

const renderMapDetailPage = async () => {
  const preloadablePage = MapDetailPage as ComponentType & { preload?: () => Promise<void> }
  await preloadablePage.preload?.()

  return render(
    <Suspense fallback={null}>
      <MapDetailPage />
    </Suspense>,
    { wrapper: createQueryWrapper() },
  )
}

const map: IMapDetailInfo = {
  id: 'map-1',
  name: 'Warehouse — Floor 1',
  description: 'Main warehouse cleaning area',
  status: MapStatus.ASSIGNED,
  dimension_x: 24,
  dimension_y: 18,
  created_at: '2026-09-01T00:00:00.000Z',
  updated_at: '2026-09-10T00:00:00.000Z',
  tags: [{ id: 'tag-1', name: 'Warehouse' }],
  boundary: {
    type: GeometryType.POLYGON,
    coordinates: [
      [
        [0, 0],
        [24, 0],
        [24, 18],
        [0, 0],
      ],
    ],
  },
  zones: [
    {
      id: 'zone-1',
      type: MapZoneType.OBSTACLE,
      geometry: {
        type: GeometryType.POLYGON,
        coordinates: [
          [
            [2, 2],
            [4, 2],
            [2, 4],
            [2, 2],
          ],
        ],
      },
    },
    {
      id: 'zone-2',
      type: MapZoneType.NO_GO,
      geometry: {
        type: GeometryType.POLYGON,
        coordinates: [
          [
            [8, 2],
            [10, 2],
            [8, 4],
            [8, 2],
          ],
        ],
      },
    },
  ],
  docking_stations: [
    {
      id: 'station-1',
      robot_id: 'robot-1',
      heading: DockingStationHeading.SOUTH,
      geometry: {
        type: GeometryType.POLYGON,
        coordinates: [
          [
            [12, 2],
            [16, 2],
            [16, 6],
            [12, 6],
            [12, 2],
          ],
        ],
      },
    },
  ],
  robots: [
    {
      id: 'robot-1',
      name: 'Atlas 01',
      serial_num: 'PLC-PRO-00018',
      model: RobotModel.PRO,
      connection_status: ROBOT_CONNECTION_STATUS.ONLINE,
      operational_status: ROBOT_OPERATION_STATUS.EXECUTING,
    },
  ],
}

describe('MapDetailPage', () => {
  beforeEach(() => {
    useRouteParamsMock.mockReturnValue({ map_id: 'map-1' })
    useProfileQueryMock.mockReturnValue({ data: { data: { group_id: 'group-1' } } })
    useMapDetailQueryMock.mockReturnValue({
      data: { data: map },
      isError: false,
      isLoading: false,
    })
  })

  it('renders map metadata, compact robots, and a first-ordered map grid', async () => {
    await renderMapDetailPage()

    expect(useMapDetailQueryMock).toHaveBeenCalledWith('map-1', 'group-1')
    expect(screen.getAllByRole('heading', { name: map.name })).not.toHaveLength(0)
    expect(screen.getByText('Map Details')).toBeInTheDocument()
    expect(screen.getByText('24m × 18m')).toBeInTheDocument()
    expect(screen.getByText('1 Obstacles')).toBeInTheDocument()
    expect(screen.getByText('1 No-go zones')).toBeInTheDocument()
    expect(screen.getByText('Warehouse')).toBeInTheDocument()
    expect(screen.getByTestId('map-detail-grid')).toHaveClass('order-first')
    expect(screen.getByText('Atlas 01')).toBeInTheDocument()
    expect(screen.getByText('PLC-PRO-00018')).toBeInTheDocument()
    expect(screen.getByText('Executing')).toBeInTheDocument()
    expect(screen.getByRole('status', { name: 'Online' })).toHaveClass('bg-green-600')
    expect(screen.queryByRole('button', { name: 'Edit Metadata' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Manage Robot Assignment' })).toBeInTheDocument()
  })

  it.each(['admin', 'owner'])('allows %s to open the prefilled layout editor', async (role) => {
    const user = userEvent.setup()
    useProfileQueryMock.mockReturnValue({
      data: { data: { group: { role }, group_id: 'group-1' } },
    })

    await renderMapDetailPage()
    expect(screen.getByRole('button', { name: 'Edit Metadata' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Actions' }))
    await user.click(screen.getByRole('menuitem', { name: 'Adjust layout' }))

    expect(screen.getByTestId('map-boundary-step')).toHaveAttribute(
      'data-editor-map',
      JSON.stringify({
        id: map.id,
        name: map.name,
        dimension_x: map.dimension_x,
        dimension_y: map.dimension_y,
        geometry: map.boundary,
      }),
    )
    expect(screen.getByTestId('map-boundary-step')).toHaveAttribute('data-zones', 'zone-1,zone-2')
    expect(screen.getByTestId('map-boundary-step')).toHaveAttribute(
      'data-docking-stations',
      'station-1',
    )
  })

  it.each(['member', 'moderator', 'guest', undefined])(
    'does not show the adjustment control for %s',
    async (role) => {
      useProfileQueryMock.mockReturnValue({
        data: { data: { group: { role }, group_id: 'group-1' } },
      })

      await renderMapDetailPage()

      await userEvent.setup().click(screen.getByRole('button', { name: 'Actions' }))
      expect(screen.getByRole('menuitem', { name: 'Adjust layout' })).toHaveAttribute(
        'aria-disabled',
        'true',
      )
      expect(screen.queryByRole('button', { name: 'Edit Metadata' })).not.toBeInTheDocument()
    },
  )

  it.each(['group', 'map'])(
    'closes cleaning selection when the active %s changes',
    async (scope) => {
      const user = userEvent.setup()
      useProfileQueryMock.mockReturnValue({
        data: { data: { group_id: 'group-1', group: { role: 'owner' } } },
      })
      const view = await renderMapDetailPage()
      await user.click(screen.getByRole('button', { name: 'Actions' }))
      await user.click(screen.getByRole('menuitem', { name: 'Start a cleaning task' }))
      expect(screen.getByRole('dialog', { name: 'Start a cleaning task' })).toBeInTheDocument()
      useProfileQueryMock.mockReturnValue({
        data: {
          data: { group_id: scope === 'group' ? 'group-2' : 'group-1', group: { role: 'owner' } },
        },
      })
      useMapDetailQueryMock.mockReturnValue({
        data: { data: { ...map, id: scope === 'map' ? 'map-2' : map.id } },
        isError: false,
        isLoading: false,
      })
      view.rerender(
        <Suspense fallback={null}>
          <MapDetailPage />
        </Suspense>,
      )
      expect(
        screen.queryByRole('dialog', { name: 'Start a cleaning task' }),
      ).not.toBeInTheDocument()
    },
  )

  it('renders a dedicated failure state', async () => {
    useMapDetailQueryMock.mockReturnValue({ data: undefined, isError: true, isLoading: false })
    await renderMapDetailPage()

    expect(screen.getByText('Unable to load map details.')).toBeInTheDocument()
    expect(screen.getByText('Try returning to Maps and opening the map again.')).toBeInTheDocument()
  })

  it.each(['group', 'map'])(
    'discards metadata drafts when the active %s changes',
    async (scope) => {
      const user = userEvent.setup()
      useProfileQueryMock.mockReturnValue({
        data: { data: { group_id: 'group-1', group: { role: 'owner' } } },
      })
      const view = await renderMapDetailPage()
      await user.click(screen.getByRole('button', { name: 'Edit Metadata' }))
      await user.type(screen.getByRole('textbox', { name: 'Name' }), ' draft')
      useProfileQueryMock.mockReturnValue({
        data: {
          data: { group_id: scope === 'group' ? 'group-2' : 'group-1', group: { role: 'owner' } },
        },
      })
      useMapDetailQueryMock.mockReturnValue({
        data: { data: { ...map, id: scope === 'map' ? 'map-2' : map.id, name: 'New scope map' } },
        isError: false,
        isLoading: false,
      })
      view.rerender(
        <Suspense fallback={null}>
          <MapDetailPage />
        </Suspense>,
      )
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Edit Metadata' }))
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('New scope map')
    },
  )

  it('renders a loading state before map data is available', async () => {
    useMapDetailQueryMock.mockReturnValue({ data: undefined, isError: false, isLoading: true })
    await renderMapDetailPage()

    expect(screen.getByText('Loading map details…')).toBeInTheDocument()
  })
})

describe('map detail geometry helpers', () => {
  it('removes GeoJSON closing coordinates and counts every environment-zone type', () => {
    expect(getBoundaryEditorPoints(map.boundary)).toEqual([
      [0, 0],
      [24, 0],
      [24, 18],
    ])
    expect(getZoneCounts(map.zones)).toEqual({
      [MapZoneType.OBSTACLE]: 1,
      [MapZoneType.NO_GO]: 1,
      [MapZoneType.CLEANING_ZONE]: 0,
    })
  })
})
