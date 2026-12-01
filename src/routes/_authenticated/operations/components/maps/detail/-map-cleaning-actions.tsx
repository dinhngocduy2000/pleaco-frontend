import { ChevronDown, Play, ScanLine } from 'lucide-react'
import { useState } from 'react'
import AppDropdownMenu from '@/components/reusable/app-dropdown-menu/dropdown-menu'
import type { IMapDetailInfo } from '@/interface/maps'
import { getTranslations } from '@/lib/translation'
import { MapStartCleaningTaskDialog } from './-map-start-cleaning-task-dialog'

const t = getTranslations()

export function MapCleaningActions({
  map,
  canAdjustBoundary,
  canStart,
  onAdjust,
}: {
  map: IMapDetailInfo
  canAdjustBoundary: boolean
  canStart: boolean
  onAdjust: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <AppDropdownMenu
        trigger={
          <>
            {t.map_detail_actions()}
            <ChevronDown aria-hidden="true" strokeWidth={1} />
          </>
        }
        triggerAriaLabel={t.map_detail_actions()}
        items={[
          {
            value: 'adjust',
            label: (
              <>
                <ScanLine aria-hidden="true" />
                {t.map_boundary_adjust_title()}
              </>
            ),
            disabled: !canAdjustBoundary,
            onClick: onAdjust,
          },
          {
            value: 'clean',
            label: (
              <>
                <Play aria-hidden="true" />
                {t.map_cleaning_title()}
              </>
            ),
            disabled: !canStart,
            onClick: () => setOpen(true),
          },
        ]}
      />
      {open && (
        <MapStartCleaningTaskDialog map={map} canStart={canStart} open={open} setOpen={setOpen} />
      )}
    </>
  )
}
