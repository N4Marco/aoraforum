import { apiClient } from '@/shared/api/client'
import type { AccountPageResponse } from '@/features/administration/dto/AccountPageResponse'
import type { AccountRoleRequest } from '@/features/administration/dto/AccountRoleRequest'
import type { AssignableRole } from '@/features/administration/model/types'
import type { UserStatus } from '@/features/auth/enums/UserStatus'
import type { AccountResponse } from '@/features/administration/dto/AccountResponse'

export const administrationApi = {
  async accounts(
    page: number,
    search: string,
    role: AssignableRole | '',
    status: UserStatus | ''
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
