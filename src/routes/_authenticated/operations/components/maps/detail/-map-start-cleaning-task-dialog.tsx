import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import AppDialogComponent from '@/components/reusable/app-dialog/app-dialog-component'
import type { IMapDetailInfo } from '@/interface/maps'
import type { IAxiosError } from '@/interface/utils'
import { getTranslations } from '@/lib/translation'
import { getErrorMessage } from '@/lib/utils'
import { useStartCleaningTaskMutation } from '@/queries/use-maps-query'
import { MapDetailRobotsCard } from './-map-detail-robots-card'

const t = getTranslations()
export function MapStartCleaningTaskDialog({
  map,
  canStart,
  open,
  setOpen,
}: {
  map: IMapDetailInfo
  canStart: boolean
  open: boolean
  setOpen: React.Dispatch<React.SetStateAction<boolean>>
}) {
  const [selectedRobotId, setSelectedRobotId] = useState<string>()
  const submitting = useRef(false)
  const { mutate, isPending } = useStartCleaningTaskMutation()
  useEffect(() => {
    if (selectedRobotId && !map.robots.some((robot) => robot.id === selectedRobotId))
      setSelectedRobotId(undefined)
  }, [map.robots, selectedRobotId])
  const valid = canStart && map.robots.some((robot) => robot.id === selectedRobotId)
  const changeOpen: React.Dispatch<React.SetStateAction<boolean>> = (next) => {
    if (submitting.current) return
    const value = typeof next === 'function' ? next(open) : next
    setSelectedRobotId(undefined)
    setOpen(value)
  }
  return (
    <AppDialogComponent
      open={open}
      setOpen={changeOpen}
      dialogTrigger={null}
      title={t.map_cleaning_title()}
      disableClickOverlay={isPending}
      dialogProps={{ className: 'max-h-[calc(100vh-2rem)] sm:max-w-xl' }}
      confirmButtonText={isPending ? t.map_cleaning_pending() : t.map_cleaning_start()}
      cancelButtonText={t.map_create_cancel()}
      cancelButtonProps={{ disabled: isPending }}
      confirmButtonProps={{ disabled: !valid || isPending }}
      onConfirm={() => {
        if (!valid || !selectedRobotId || submitting.current) return
        submitting.current = true
        mutate(
          { map_id: map.id, robot_id: selectedRobotId },
          {
            onSuccess: () => {
              toast.success(t.map_cleaning_success())
              setOpen(false)
              setSelectedRobotId(undefined)
            },
            onError: (error) => toast.error(getErrorMessage(error as IAxiosError)),
            onSettled: () => {
              submitting.current = false
            },
          },
        )
      }}
    >
      <p>{t.map_cleaning_description()}</p>
      <MapDetailRobotsCard
        selection={{ selectedRobotId, onSelect: setSelectedRobotId, disabled: isPending }}
      />
    </AppDialogComponent>
  )
}
