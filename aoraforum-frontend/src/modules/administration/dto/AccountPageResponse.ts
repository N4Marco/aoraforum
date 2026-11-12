import type { AccountResponse } from '@/modules/administration/dto/AccountResponse'

export interface AccountPageResponse {
  items: AccountResponse[]
  hasMore: boolean
}
