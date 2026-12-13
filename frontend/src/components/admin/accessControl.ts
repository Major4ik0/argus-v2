import axios from 'axios'
import type { AdminPermissions } from './types'
import { ACTION_PERMS, TAB_PERMS } from './userPermissionLabels'

export const accessApi = '/api/v1/admin/access-control'
export type PermissionKey = keyof AdminPermissions
export type PermissionFlags = Partial<AdminPermissions>
export type AccessEntry = {
  id: string
  name: string
  description: string
  permissions: PermissionFlags
  system: boolean
  assigned?: number
}
export type Catalogue = { roles: AccessEntry[]; templates: AccessEntry[]; protected: PermissionKey[] }
export const emptyCatalogue: Catalogue = { roles: [], templates: [], protected: ['tab_security'] }
export const permissionLabels = Object.fromEntries([...ACTION_PERMS, ...TAB_PERMS]) as Record<PermissionKey, string>
export const roleNames: Record<string, string> = { root: 'ROOT', admin: 'Администратор', laborant: 'Диспетчер', user: 'Пользователь' }
export const roleName = (id: string, roles: AccessEntry[]) => roles.find(role => role.id === id)?.name ?? roleNames[id] ?? id

export async function fetchCatalogue(signal: AbortSignal): Promise<Catalogue> {
  const { data } = await axios.get<Catalogue>(accessApi, { signal, timeout: 10_000 })
  return Array.isArray(data.roles) && Array.isArray(data.templates) ? data : emptyCatalogue
}
