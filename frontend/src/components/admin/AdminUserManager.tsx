import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { usersApi } from '../../api'
import AdminDrawer from './AdminDrawer'
import { AdminUserForm, type AddAdminUser } from './AdminUserForm'
import { UserDirectory } from './UserDirectory'
import { emptyCatalogue, fetchCatalogue } from './accessControl'
import { BulkAccess } from './BulkAccess'
import { UserDetails } from './UserDetails'
import type { AdminUserItem } from './types'

export default function AdminUserManager({ isRoot, canAudit }: { isRoot: boolean; canAudit: boolean }) {
  const [selection, setSelection] = useState<{ username: string } | 'add' | null>(() => {
    const username = new URLSearchParams(location.search).get('user')
    return username ? { username } : null
  })
  const [revision, setRevision] = useState(0)
  const [catalogue, setCatalogue] = useState(emptyCatalogue)
  const [selected, setSelected] = useState<string[]>([])
  useEffect(() => {
    const request = new AbortController()
    fetchCatalogue(request.signal).then(result => {
      if (!request.signal.aborted) setCatalogue(result)
    }).catch(() => {})
    return () => request.abort()
  }, [])
  const toggle = useCallback((username: string) => {
    setSelected(current => current.includes(username) ? current.filter(name => name !== username)
      : current.length < 100 ? [...current, username].sort() : current)
  }, [])
  const close = useCallback(() => setSelection(null), [])
  const open = useCallback((username: string) => setSelection({ username }), [])
  const openCreate = useCallback(() => setSelection('add'), [])
  const refresh = useCallback(() => setRevision(value => value + 1), [])
  const onDelete = useCallback((username: string) => {
    refresh()
    setSelection(current => current && current !== 'add' && current.username === username ? null : current)
  }, [refresh])
  const addUser: AddAdminUser = async ({ username, fullName, role, permissions }, rootCode) => {
    await axios.post<{ user: AdminUserItem }>(usersApi + '/add', {
      username, full_name: fullName, role, custom_permissions: permissions, root_code: rootCode, create_only: true,
    }, { timeout: 15_000 })
    refresh()
    setSelection(current => current === 'add' ? null : current)
    return true
  }

  return <>
    <div className="space-y-4">
      {selected.length > 0 && <BulkAccess key={JSON.stringify(selected)} catalogue={catalogue} names={selected} isRoot={isRoot}
        onClear={() => setSelected([])} onApply={refresh} />}
      <UserDirectory revision={revision} onOpen={open} onCreate={openCreate}
        selected={selected} onToggle={toggle} roles={catalogue.roles} />
    </div>
    {selection === 'add' && <AdminDrawer title="Добавление пользователя" close={close}>
      <AdminUserForm isActorRoot={isRoot} handleAddAdmin={addUser} roles={catalogue.roles} />
    </AdminDrawer>}
    {selection && selection !== 'add' && <AdminDrawer key={selection.username} title="Карточка пользователя" close={close}>
      <UserDetails username={selection.username} isRoot={isRoot} canAudit={canAudit} roles={catalogue.roles}
        onProfileSaved={refresh} onDeleted={() => onDelete(selection.username)} />
    </AdminDrawer>}
  </>
}
