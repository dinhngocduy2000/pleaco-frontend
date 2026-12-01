export enum USERS_ENDPOINTS {
  CHECK_EMAIL_EXISTS = '/users/check-existence',
}

export enum AUTH_ENDPOINTS {
  LOGIN = '/auth/login',
  REGISTER = '/auth/register',
  TRACK_SESSION = '/auth/track',
  PROFILE = '/auth/profile',
  REFRESH_TOKEN = '/auth/refresh',
  LOGOUT = '/auth/logout',
  SSO_LOGIN_URL = '/auth/sso',
  VALIDATE_OTP = '/auth/validate-otp',
}

export enum GROUPS_ENDPOINTS {
  CREATE = '/groups/create',
  LIST_KEY_VALUE = '/groups/key-value',
  LIST_GROUP = '/groups',
  LIST_MEMBERS = '/groups/members',
  CHANGE_ACTIVE_GROUP = '/groups/switch',
  GET_GROUP_INVITATION = '/groups/invitations',
  ACCEPT_GROUP_INVITATION = '/groups/validation',
}

export enum EVENTS_ENDPOINTS {
  /** `GET` — query: `IEventCalendarRequest`; resolves to `{baseURL}/v1/events` when `baseURL` ends with `/api`. */
  EVENT_CALENDAR = '/events',
}

export enum BOTS_ENDPOINTS {
  LIST = '/bots',
  LIST_KEY_VALUE = '/bots/key-value',
  // biome-ignore lint/suspicious/noDuplicateEnumValues: GET and POST share the same resource path.
  CREATE = '/bots',
  DELETE = '/bots',
}

export enum TAGS_ENDPOINTS {
  LIST = '/tags',
}

export enum MAPS_ENDPOINTS {
  LIST = '/maps',
  // biome-ignore lint/suspicious/noDuplicateEnumValues: GET and POST share the same resource path.
  CREATE = '/maps',
  DETAIL = '/maps',
  UPDATE_METADATA = '/maps',
  SAVE_LAYOUT = '/maps/layouts',
  ASSIGN_DOCKING_STATION_ROBOT = '/maps',
  START_CLEANING_TASK = '/maps/{map_id}/cleaning-tasks',
}
