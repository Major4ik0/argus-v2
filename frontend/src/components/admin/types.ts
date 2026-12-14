export type AdminTabKey =
  | 'screen'
  | 'camera'
  | 'schedule'
  | 'tables'
  | 'sync'
  | 'logs'
  | 'audit'
  | 'monitoring'
  | 'security'
  | 'roles'
  | 'settings'
  | 'gameRestrictions'

export type UserRoleType = 'root' | 'admin' | 'laborant' | 'user'

export interface AdminPermissions {
  can_view_admin: boolean
  can_edit_schedule: boolean
  can_manage_kiosk: boolean
  can_manage_theming: boolean
  can_view_kafedra: boolean
  can_view_journal: boolean
  tab_screen: boolean
  tab_camera: boolean
  tab_schedule: boolean
  tab_tables: boolean
  tab_sync: boolean
  tab_monitoring: boolean
  tab_logs: boolean
  tab_audit: boolean
  tab_security: boolean
  tab_network?: boolean
  can_manage_network?: boolean
  tab_sessions?: boolean
  can_manage_sessions?: boolean
}

export interface AdminUserItem {
  id?: number
  username: string
  full_name?: string
  role?: UserRoleType | string
  is_active?: boolean
  added_by: string
  created_at: string
  updated_at?: string
  is_superadmin: boolean
  permissions: AdminPermissions
  custom_permissions?: AdminPermissions
  permission_overrides?: Partial<AdminPermissions>
  role_permissions?: AdminPermissions
  role_name?: string
  tavern_access?: boolean
}

export interface LogEntry {
  timestamp: string
  level: string
  logger?: string
  message: string
}

export const getPhotoUrl = (url?: string | null): string => {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return url.startsWith('/') ? url : `/${url}`
}
