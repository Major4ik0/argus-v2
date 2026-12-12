import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import axios from 'axios'
import { usersApi } from '../../api'
import { X } from 'lucide-react'
import { AdminUserForm, type AddAdminUser } from './AdminUserForm'
import { UserDirectory } from './UserDirectory'
import { UserDetails } from './UserDetails'
import type { AdminUserItem } from './types'

function UserDrawer({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  return (
    <dialog ref={dialog} aria-labelledby="admin-user-drawer-title" onCancel={event => {
      event.preventDefault()
      close()
    }} className="admin-user-drawer">
      <div className="h-full overflow-y-auto">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
          <h2 className="text-base font-semibold" id="admin-user-drawer-title">{title}</h2>
          <button type="button" className="admin-button" aria-label="Закрыть карточку" onClick={close}><X size={17} /></button>
        </header>
        <div className="p-4">{children}</div>
      </div>
    </dialog>
  )
}

export default function AdminUserManager({ isRoot, canAudit }: { isRoot: boolean; canAudit: boolean }) {
  const [selection, setSelection] = useState<{ username: string } | 'add' | null>(null)
  const [revision, setRevision] = useState(0)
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
    <UserDirectory revision={revision} onOpen={open} onCreate={openCreate} />
    {selection === 'add' && <UserDrawer title="Добавление пользователя" close={close}>
      <AdminUserForm isActorRoot={isRoot} handleAddAdmin={addUser} />
    </UserDrawer>}
    {selection && selection !== 'add' && <UserDrawer key={selection.username} title="Карточка пользователя" close={close}>
      <UserDetails username={selection.username} isRoot={isRoot} canAudit={canAudit}
        onProfileSaved={refresh} onDeleted={() => onDelete(selection.username)} />
    </UserDrawer>}
  </>
}
