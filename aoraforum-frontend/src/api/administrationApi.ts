import { apiClient } from './axios'
import type { AccountPageResponse } from '@/modules/administration/dto/AccountPageResponse'
import type { AccountRoleRequest } from '@/modules/administration/dto/AccountRoleRequest'
import type { AccountStatus, AssignableRole } from '@/types/administration'
import type { AccountResponse } from '@/modules/administration/dto/AccountResponse'

export const administrationApi = {
  async accounts(
    page: number,
    search: string,
    role: AssignableRole | '',
    status: AccountStatus | ''
  ) {
    return (
      await apiClient.get<AccountPageResponse>('/admin/accounts', {
        params: { page, search, role, status: status || undefined }
      })
    ).data
  },
  async account(id: string) {
    return (await apiClient.get<AccountResponse>('/admin/accounts/' + id)).data
  },
  async changeRoles(id: string, request: AccountRoleRequest) {
    return (
      await apiClient.put<AccountResponse>(
        '/admin/accounts/' + id + '/roles',
        request
      )
    ).data
  }
}
