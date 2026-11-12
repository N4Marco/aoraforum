import { apiClient } from './axios'
import type {
  AccountPage,
  AccountRoleRequest,
  AccountStatus,
  AssignableRole,
  AdminAccount
} from '@/types/administration'

export const administrationApi = {
  async accounts(
    page: number,
    search: string,
    role: AssignableRole | '',
    status: AccountStatus | ''
  ) {
    return (
      await apiClient.get<AccountPage>('/admin/accounts', {
        params: { page, search, role, status: status || undefined }
      })
    ).data
  },
  async account(id: string) {
    return (await apiClient.get<AdminAccount>('/admin/accounts/' + id)).data
  },
  async changeRoles(id: string, request: AccountRoleRequest) {
    return (
      await apiClient.put<AdminAccount>(
        '/admin/accounts/' + id + '/roles',
        request
      )
    ).data
  }
}
