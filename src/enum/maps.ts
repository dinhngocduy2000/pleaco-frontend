export const MapStatus = {
  ASSIGNED: 'ASSIGNED',
  UNASSIGNED: 'UNASSIGNED',
} as const

export type MapStatusType = (typeof MapStatus)[keyof typeof MapStatus]

export const CleaningTaskStatus = {
  QUEUED: 'QUEUED',
  WAITING_INTERVAL: 'WAITING_INTERVAL',
  WAITING_OCCUPANCY: 'WAITING_OCCUPANCY',
  AWAITING_ACK: 'AWAITING_ACK',
  SUCCEEDED: 'SUCCEEDED',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
  TIMED_OUT: 'TIMED_OUT',
} as const

export type CleaningTaskStatusType = (typeof CleaningTaskStatus)[keyof typeof CleaningTaskStatus]

export const MapOrderDirection = {
  ASC: 'asc',
  DESC: 'desc',
} as const

export type MapOrderDirectionType = (typeof MapOrderDirection)[keyof typeof MapOrderDirection]

export enum GeometryType {
  POLYGON = 'Polygon',
  POINT = 'Point',
  LINE_STRING = 'LineString',
}

export enum MapBoundarySource {
  DIMENSIONS = 'DIMENSIONS',
  CUSTOM = 'CUSTOM',
  TEACH_MODE = 'TEACH_MODE',
}

export enum MapZoneType {
  BOUNDARY = 'BOUNDARY',
  OBSTACLE = 'OBSTACLE',
  NO_GO = 'NO_GO',
  CLEANING_ZONE = 'CLEANING_ZONE',
}

export enum DockingStationHeading {
  NORTH = 'NORTH',
  SOUTH = 'SOUTH',
  EAST = 'EAST',
  WEST = 'WEST',
}
