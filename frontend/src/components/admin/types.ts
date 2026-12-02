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

export interface AdminPermissions {
  can_view_admin: boolean
  can_edit_schedule: boolean
  can_manage_kiosk: boolean
  can_manage_theming: boolean
  can_view_kafedra: boolean
  can_view_journal: boolean
}

export interface AdminUserItem {
  id?: number
  username: string
  full_name?: string
  role?: 'owner' | 'admin' | 'editor' | 'viewer' | string
  is_active?: boolean
  has_password?: boolean
  added_by: string
  created_at: string
  updated_at?: string
  is_superadmin: boolean
  permissions: AdminPermissions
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
